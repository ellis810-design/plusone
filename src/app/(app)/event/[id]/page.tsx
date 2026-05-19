"use client";

// Day 6: event detail page. Renders the event hero + role-aware
// action area:
//
//   • Host  — see incoming requests (open-looking path), accept one,
//             after the date the "Reflect on +1" button opens the
//             ReviewModal.
//   • Invitee (status='offered')   — Accept / Decline buttons.
//   • Invitee (status='accepted')  — "You're going" + see host.
//   • Requester (status='requested') — pending + cancel.
//   • Anon / other — view-only; "Request to be +1" button if host
//                    is looking and you don't have an invite yet.

import { use, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { CATEGORIES, GRADIENT_THEMES } from "@/lib/constants";
import { BADGE_COLORS, BADGE_GLYPHS } from "@/components/sparks/physics";
import {
  acceptRequest,
  loadEventBundle,
  setInviteStatus,
  submitReview,
  type EventBundle,
} from "@/lib/data/event";
import { requestToBePlusOne } from "@/lib/data/post";
import type { Invite, Profile } from "@/lib/types";
import ReviewModal, { type ReviewDraft } from "@/components/event/ReviewModal";

const PREVIEW_BYPASS = process.env.NEXT_PUBLIC_PREVIEW_BYPASS === "1";
const PREVIEW_HANDLE = process.env.NEXT_PUBLIC_PREVIEW_HANDLE ?? "";

type ViewerRole =
  | "host"
  | "invitee_offered"
  | "invitee_accepted"
  | "invitee_reviewed"
  | "requester"
  | "anon";

export default function EventDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id: eventId } = use(params);
  const router = useRouter();
  const searchParams = useSearchParams();
  const justPosted = searchParams.get("just_posted") === "1";

  const [bundle, setBundle] = useState<EventBundle | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [me, setMe] = useState<Profile | null>(null);
  const [acting, setActing] = useState(false);
  const [reviewing, setReviewing] = useState(false);
  const [reviewError, setReviewError] = useState<string | null>(null);
  const [showConfetti, setShowConfetti] = useState(justPosted);
  const [showReviewModal, setShowReviewModal] = useState(false);

  const reload = async () => {
    const supabase = createClient();
    const b = await loadEventBundle(supabase, eventId);
    setBundle(b);
  };

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const supabase = createClient();
        const {
          data: { user },
        } = await supabase.auth.getUser();
        let mine: Profile | null = null;
        if (user) {
          const { data } = await supabase
            .from("profiles")
            .select("*")
            .eq("id", user.id)
            .maybeSingle<Profile>();
          mine = data ?? null;
        } else if (PREVIEW_BYPASS && PREVIEW_HANDLE) {
          const { data } = await supabase
            .from("profiles")
            .select("*")
            .eq("handle", PREVIEW_HANDLE)
            .maybeSingle<Profile>();
          mine = data ?? null;
        }
        if (cancelled) return;
        setMe(mine);
        const b = await loadEventBundle(supabase, eventId);
        if (cancelled) return;
        if (!b) {
          setError("Event not found.");
        } else {
          setBundle(b);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Failed to load.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [eventId]);

  useEffect(() => {
    if (!showConfetti) return;
    const t = window.setTimeout(() => setShowConfetti(false), 2800);
    return () => window.clearTimeout(t);
  }, [showConfetti]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div
          className="text-5xl animate-pulse-slow"
          style={{ filter: "drop-shadow(0 0 18px rgba(245,194,66,0.45))" }}
        >
          ✦
        </div>
      </div>
    );
  }

  if (error || !bundle) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center px-6 text-center">
        <div className="text-4xl mb-3">⚠️</div>
        <h2
          className="text-xl font-bold mb-2"
          style={{ fontFamily: "var(--font-display)" }}
        >
          {error ?? "Event not found"}
        </h2>
        <button
          onClick={() => router.push("/")}
          className="mt-4 px-5 py-2.5 rounded-xl text-sm font-semibold cursor-pointer"
          style={{
            background: "linear-gradient(135deg, #A855F7, #EC4899)",
            border: "none",
            color: "#fff",
          }}
        >
          Back to Feed
        </button>
      </div>
    );
  }

  const { event, host, primaryInvite, invites, review } = bundle;
  const role = computeRole(me, host, invites, primaryInvite);
  const myInvite = invites.find(
    (r) => r.invite.invitee_id === me?.id || r.invite.inviter_id === me?.id
  )?.invite;
  // Find the invitee from the host's perspective — used in the review modal.
  const acceptedRow = invites.find((r) => r.invite.status === "accepted");
  const acceptedInvitee = acceptedRow?.counterpart ?? null;
  const pendingRequests = invites.filter((r) => r.invite.status === "requested");
  const gradient = GRADIENT_THEMES[event.gradient_index] ?? GRADIENT_THEMES[1];
  const cat = CATEGORIES.find((c) => c.id === event.category);
  const eventDate = new Date(event.event_date);
  const eventPast = eventDate.getTime() < Date.now();

  const doAccept = async (inviteId: string) => {
    if (acting) return;
    setActing(true);
    try {
      const supabase = createClient();
      await setInviteStatus(supabase, inviteId, "accepted");
      await reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Action failed.");
    } finally {
      setActing(false);
    }
  };
  const doDecline = async (inviteId: string) => {
    if (acting) return;
    setActing(true);
    try {
      const supabase = createClient();
      await setInviteStatus(supabase, inviteId, "declined");
      await reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Action failed.");
    } finally {
      setActing(false);
    }
  };
  const doCancel = async (inviteId: string) => {
    if (acting) return;
    setActing(true);
    try {
      const supabase = createClient();
      await setInviteStatus(supabase, inviteId, "cancelled");
      await reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Action failed.");
    } finally {
      setActing(false);
    }
  };
  const doAcceptRequest = async (inviteId: string) => {
    if (acting) return;
    setActing(true);
    try {
      const supabase = createClient();
      await acceptRequest(supabase, { inviteId, eventId: event.id });
      await reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Action failed.");
    } finally {
      setActing(false);
    }
  };
  const doRequest = async () => {
    if (acting || !me) return;
    setActing(true);
    try {
      const supabase = createClient();
      await requestToBePlusOne(supabase, {
        eventId: event.id,
        lookingUserId: host.id,
        requesterId: me.id,
        message: null,
      });
      await reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Action failed.");
    } finally {
      setActing(false);
    }
  };
  const handleReviewSubmit = async (draft: ReviewDraft) => {
    if (!me || !acceptedInvitee || !acceptedRow) return;
    setReviewError(null);
    setReviewing(true);
    try {
      const supabase = createClient();
      await submitReview(supabase, {
        inviteId: acceptedRow.invite.id,
        reviewerId: me.id,
        revieweeId: acceptedInvitee.id,
        sparksAwarded: draft.sparks,
        gaveGraces: draft.graces,
        gaveAura: draft.aura,
        gaveEchoes: draft.echoes,
        note: draft.note ?? null,
      });
      await reload();
      setShowReviewModal(false);
    } catch (err) {
      setReviewError(err instanceof Error ? err.message : "Review failed.");
    } finally {
      setReviewing(false);
    }
  };

  return (
    <div className="min-h-screen pb-24 relative">
      {showConfetti && <PostedBanner />}

      {/* Hero */}
      <div
        className="relative overflow-hidden"
        style={{ background: gradient, padding: "56px 20px 28px" }}
      >
        <div
          className="absolute"
          style={{
            top: -40,
            right: -40,
            width: 160,
            height: 160,
            borderRadius: "50%",
            background: "rgba(255,255,255,0.12)",
          }}
        />
        <button
          onClick={() => router.back()}
          className="relative z-[1] flex items-center justify-center cursor-pointer"
          style={{
            background: "rgba(0,0,0,0.3)",
            border: "none",
            color: "#fff",
            width: 38,
            height: 38,
            borderRadius: "50%",
            fontSize: 16,
            backdropFilter: "blur(10px)",
          }}
        >
          ←
        </button>

        <div className="relative z-[1] mt-4">
          <span
            className="text-[10px] uppercase tracking-[2px] px-2.5 py-1 rounded-full"
            style={{ background: "rgba(0,0,0,0.3)" }}
          >
            {cat?.emoji} {cat?.label}
          </span>
          <h1
            className="mt-3 text-[26px] leading-tight"
            style={{
              fontFamily: "var(--font-display)",
              fontWeight: 800,
              textShadow: "0 2px 18px rgba(0,0,0,0.3)",
            }}
          >
            {event.title}
          </h1>
          <div className="text-[13px] mt-2 opacity-90 space-y-0.5">
            <div>
              📅 {eventDate.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
              {event.event_time ? ` · 🕐 ${event.event_time}` : ""}
            </div>
            {event.location_name && <div>📍 {event.location_name}</div>}
            {event.dress_code && <div>👔 {event.dress_code}</div>}
          </div>
        </div>
      </div>

      <div className="px-5 py-5">
        {/* Host card */}
        <SectionLabel>{role === "host" ? "You're hosting" : "Hosted by"}</SectionLabel>
        <ProfileChip profile={host} />

        {/* Description + note */}
        {event.description && (
          <Section title="About this event">
            <p className="text-[14px] leading-relaxed" style={{ color: "#CCC" }}>
              {event.description}
            </p>
          </Section>
        )}
        {event.plus_one_note && (
          <Section title="Note from the host">
            <p
              className="text-[14px] italic px-4 py-3 rounded-xl"
              style={{
                background: "rgba(168,85,247,0.08)",
                border: "1px solid rgba(168,85,247,0.15)",
                color: "#DDD",
              }}
            >
              &ldquo;{event.plus_one_note}&rdquo;
            </p>
          </Section>
        )}

        {event.vibes && event.vibes.length > 0 && (
          <Section title="The vibe">
            <div className="flex flex-wrap gap-2">
              {event.vibes.map((v, i) => (
                <span
                  key={i}
                  className="text-[12px]"
                  style={{
                    background: "rgba(255,255,255,0.06)",
                    padding: "6px 12px",
                    borderRadius: 12,
                    color: "#DDD",
                    border: "1px solid rgba(255,255,255,0.08)",
                  }}
                >
                  {v}
                </span>
              ))}
            </div>
          </Section>
        )}

        {/* Status-aware action area */}
        <ActionArea
          role={role}
          eventPast={eventPast}
          myInvite={myInvite}
          host={host}
          acceptedInvitee={acceptedInvitee}
          review={review}
          pendingRequests={pendingRequests}
          acting={acting}
          onAccept={doAccept}
          onDecline={doDecline}
          onCancel={doCancel}
          onAcceptRequest={doAcceptRequest}
          onRequestToBePlusOne={doRequest}
          onOpenReview={() => setShowReviewModal(true)}
        />
      </div>

      {showReviewModal && acceptedInvitee && (
        <ReviewModal
          invitee={acceptedInvitee}
          submitting={reviewing}
          error={reviewError}
          onCancel={() => {
            setShowReviewModal(false);
            setReviewError(null);
          }}
          onSubmit={handleReviewSubmit}
        />
      )}
    </div>
  );
}

function computeRole(
  me: Profile | null,
  host: Profile,
  invites: { invite: Invite; counterpart: Profile }[],
  primary: Invite | null
): ViewerRole {
  if (!me) return "anon";
  if (me.id === host.id) return "host";
  const mine = invites.find((r) => r.invite.invitee_id === me.id)?.invite;
  if (mine) {
    if (mine.status === "offered") return "invitee_offered";
    if (mine.status === "accepted") return "invitee_accepted";
    if (mine.status === "reviewed" || mine.status === "attended") return "invitee_reviewed";
    if (mine.status === "requested") return "requester";
  }
  // No invite yet — anon-ish but they have a session, still treated as visitor.
  return "anon";
  void primary;
}

function ActionArea({
  role,
  eventPast,
  myInvite,
  host,
  acceptedInvitee,
  review,
  pendingRequests,
  acting,
  onAccept,
  onDecline,
  onCancel,
  onAcceptRequest,
  onRequestToBePlusOne,
  onOpenReview,
}: {
  role: ViewerRole;
  eventPast: boolean;
  myInvite: Invite | undefined;
  host: Profile;
  acceptedInvitee: Profile | null;
  review: import("@/lib/types").Review | null;
  pendingRequests: { invite: Invite; counterpart: Profile }[];
  acting: boolean;
  onAccept: (id: string) => void;
  onDecline: (id: string) => void;
  onCancel: (id: string) => void;
  onAcceptRequest: (id: string) => void;
  onRequestToBePlusOne: () => void;
  onOpenReview: () => void;
}) {
  return (
    <div className="mt-8">
      {role === "host" && (
        <HostActions
          acceptedInvitee={acceptedInvitee}
          pendingRequests={pendingRequests}
          eventPast={eventPast}
          review={review}
          acting={acting}
          onAcceptRequest={onAcceptRequest}
          onOpenReview={onOpenReview}
        />
      )}

      {role === "invitee_offered" && myInvite && (
        <div>
          <SectionLabel>You&apos;ve been offered a +1</SectionLabel>
          <div className="flex gap-3 mt-3">
            <button
              onClick={() => onDecline(myInvite.id)}
              disabled={acting}
              className="flex-1 py-3.5 rounded-xl text-sm font-semibold cursor-pointer disabled:opacity-50"
              style={{
                background: "rgba(255,255,255,0.06)",
                border: "1px solid rgba(255,255,255,0.08)",
                color: "#CCC",
              }}
            >
              Decline
            </button>
            <button
              onClick={() => onAccept(myInvite.id)}
              disabled={acting}
              className="flex-[2] py-3.5 rounded-xl text-base font-bold cursor-pointer disabled:opacity-50"
              style={{
                background: "linear-gradient(135deg, #A855F7, #EC4899)",
                border: "none",
                color: "#fff",
                boxShadow: "0 6px 22px rgba(168,85,247,0.4)",
              }}
            >
              ✦ Accept the +1
            </button>
          </div>
        </div>
      )}

      {role === "invitee_accepted" && (
        <StatusTile
          title="You're going."
          subtitle={`Be ready for ${host.display_name}'s event.`}
          tone="green"
        />
      )}

      {role === "invitee_reviewed" && (
        <StatusTile
          title="You attended ✨"
          subtitle={
            review
              ? `${host.display_name} awarded +${reviewTotalSparks(review)} sparks.`
              : `${host.display_name} marked you attended.`
          }
          tone="gold"
          endorsements={review ? endorsementsFromReview(review) : []}
          note={review?.note}
        />
      )}

      {role === "requester" && myInvite && (
        <div>
          <SectionLabel>Request pending</SectionLabel>
          <p className="text-[13px] mt-2" style={{ color: "#AAA" }}>
            {host.display_name} will pick their +1 soon. You&apos;ll be
            notified.
          </p>
          <button
            onClick={() => onCancel(myInvite.id)}
            disabled={acting}
            className="mt-3 px-4 py-2.5 rounded-xl text-sm cursor-pointer"
            style={{
              background: "rgba(239,68,68,0.08)",
              border: "1px solid rgba(239,68,68,0.2)",
              color: "#EF4444",
            }}
          >
            Cancel my request
          </button>
        </div>
      )}

      {role === "anon" && host.is_looking && (
        <div>
          <SectionLabel>
            {host.display_name} is looking for a +1
          </SectionLabel>
          <button
            onClick={onRequestToBePlusOne}
            disabled={acting}
            className="w-full mt-3 py-3.5 rounded-xl text-base font-bold cursor-pointer disabled:opacity-50"
            style={{
              background: "linear-gradient(135deg, #A855F7, #EC4899)",
              border: "none",
              color: "#fff",
              boxShadow: "0 6px 22px rgba(168,85,247,0.4)",
            }}
          >
            ✦ Request to be their +1
          </button>
        </div>
      )}
    </div>
  );
}

function HostActions({
  acceptedInvitee,
  pendingRequests,
  eventPast,
  review,
  acting,
  onAcceptRequest,
  onOpenReview,
}: {
  acceptedInvitee: Profile | null;
  pendingRequests: { invite: Invite; counterpart: Profile }[];
  eventPast: boolean;
  review: import("@/lib/types").Review | null;
  acting: boolean;
  onAcceptRequest: (id: string) => void;
  onOpenReview: () => void;
}) {
  if (review) {
    return (
      <StatusTile
        title="You reflected on this +1"
        subtitle={`+${reviewTotalSparks(review)} sparks awarded.`}
        tone="gold"
        endorsements={endorsementsFromReview(review)}
        note={review.note}
      />
    );
  }

  return (
    <>
      {acceptedInvitee && (
        <div className="mb-6">
          <SectionLabel>Your +1</SectionLabel>
          <ProfileChip profile={acceptedInvitee} />
          {eventPast && (
            <button
              onClick={onOpenReview}
              disabled={acting}
              className="w-full mt-4 py-3.5 rounded-xl text-base font-bold cursor-pointer disabled:opacity-50"
              style={{
                background: "linear-gradient(135deg, #F5C242, #EC4899)",
                border: "none",
                color: "#fff",
                boxShadow: "0 6px 22px rgba(245,194,66,0.35)",
              }}
            >
              ✦ Reflect on +1
            </button>
          )}
        </div>
      )}

      {!acceptedInvitee && pendingRequests.length > 0 && (
        <div>
          <SectionLabel>
            {pendingRequests.length} request{pendingRequests.length === 1 ? "" : "s"}
          </SectionLabel>
          <p className="text-[12px] mt-1.5 mb-3" style={{ color: "#888" }}>
            Pick one. Others get auto-declined.
          </p>
          <ul className="space-y-2">
            {pendingRequests.map((r) => (
              <li key={r.invite.id}>
                <div
                  className="flex items-center gap-3 px-3 py-2.5 rounded-xl"
                  style={{
                    background: "rgba(255,255,255,0.04)",
                    border: "1px solid rgba(255,255,255,0.06)",
                  }}
                >
                  <ProfileChipMini profile={r.counterpart} />
                  <button
                    onClick={() => onAcceptRequest(r.invite.id)}
                    disabled={acting}
                    className="text-[11px] uppercase tracking-wider px-3 py-2 rounded-lg cursor-pointer flex-shrink-0 disabled:opacity-50"
                    style={{
                      background: "linear-gradient(135deg, #A855F7, #EC4899)",
                      border: "none",
                      color: "#fff",
                      fontFamily: "var(--font-mono)",
                    }}
                  >
                    Pick
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      {!acceptedInvitee && pendingRequests.length === 0 && (
        <StatusTile
          title="Waiting for a +1"
          subtitle="No one has been invited yet. Share this event on your profile and the Feed will surface it on Day 7."
          tone="neutral"
        />
      )}
    </>
  );
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <div
      className="text-[11px] uppercase tracking-[2px] mb-3"
      style={{ color: "#888", fontFamily: "var(--font-mono)" }}
    >
      {children}
    </div>
  );
}

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="mt-6">
      <SectionLabel>{title}</SectionLabel>
      {children}
    </div>
  );
}

function ProfileChip({ profile }: { profile: Profile }) {
  const initials = profile.display_name
    .split(/\s+/)
    .map((s) => s[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
  return (
    <div
      className="flex items-center gap-3 p-3 rounded-2xl"
      style={{
        background: "rgba(255,255,255,0.04)",
        border: "1px solid rgba(255,255,255,0.06)",
      }}
    >
      <div
        className="flex items-center justify-center text-base font-bold flex-shrink-0"
        style={{
          width: 48,
          height: 48,
          borderRadius: "50%",
          background: profile.avatar_url
            ? `center/cover no-repeat url(${profile.avatar_url})`
            : "linear-gradient(135deg, #A855F7, #EC4899)",
          border: "1.5px solid rgba(255,255,255,0.18)",
        }}
      >
        {!profile.avatar_url && initials}
      </div>
      <div className="flex-1 min-w-0">
        <div className="text-[15px] font-semibold truncate">
          {profile.display_name}
        </div>
        <div
          className="text-[12px] mt-0.5 truncate"
          style={{ color: "#888", fontFamily: "var(--font-mono)" }}
        >
          @{profile.handle} · {profile.sparks_total.toLocaleString()} sparks
        </div>
      </div>
    </div>
  );
}

function ProfileChipMini({ profile }: { profile: Profile }) {
  const initials = profile.display_name
    .split(/\s+/)
    .map((s) => s[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
  return (
    <>
      <div
        className="flex items-center justify-center text-xs font-bold flex-shrink-0"
        style={{
          width: 36,
          height: 36,
          borderRadius: "50%",
          background: profile.avatar_url
            ? `center/cover no-repeat url(${profile.avatar_url})`
            : "linear-gradient(135deg, #A855F7, #EC4899)",
        }}
      >
        {!profile.avatar_url && initials}
      </div>
      <div className="flex-1 min-w-0">
        <div className="text-[13px] font-semibold truncate">
          {profile.display_name}
        </div>
        <div
          className="text-[11px] truncate"
          style={{ color: "#888", fontFamily: "var(--font-mono)" }}
        >
          @{profile.handle}
        </div>
      </div>
    </>
  );
}

function StatusTile({
  title,
  subtitle,
  tone,
  endorsements,
  note,
}: {
  title: string;
  subtitle: string;
  tone: "green" | "gold" | "neutral";
  endorsements?: (keyof typeof BADGE_COLORS)[];
  note?: string | null;
}) {
  const palette =
    tone === "green"
      ? { bg: "rgba(16,185,129,0.1)", border: "rgba(16,185,129,0.3)", text: "#34D399" }
      : tone === "gold"
      ? { bg: "rgba(245,194,66,0.1)", border: "rgba(245,194,66,0.3)", text: "#F5C242" }
      : { bg: "rgba(255,255,255,0.04)", border: "rgba(255,255,255,0.06)", text: "#CCC" };
  return (
    <div
      className="rounded-2xl p-5"
      style={{
        background: palette.bg,
        border: `1px solid ${palette.border}`,
      }}
    >
      <div
        className="text-[18px] font-bold"
        style={{ color: palette.text, fontFamily: "var(--font-display)" }}
      >
        {title}
      </div>
      <div className="text-[13px] mt-1.5" style={{ color: "#CCC" }}>
        {subtitle}
      </div>
      {endorsements && endorsements.length > 0 && (
        <div className="flex gap-2 mt-3">
          {endorsements.map((id) => (
            <span
              key={id}
              className="text-[11px] uppercase tracking-wider px-2.5 py-1 rounded-full"
              style={{
                color: BADGE_COLORS[id],
                background: `${BADGE_COLORS[id]}10`,
                border: `1px solid ${BADGE_COLORS[id]}55`,
                fontFamily: "var(--font-mono)",
              }}
            >
              {BADGE_GLYPHS[id]} {id}
            </span>
          ))}
        </div>
      )}
      {note && (
        <p
          className="text-[12px] italic mt-3 px-3 py-2 rounded-lg"
          style={{
            background: "rgba(0,0,0,0.2)",
            border: "1px solid rgba(255,255,255,0.05)",
            color: "#CCC",
          }}
        >
          &ldquo;{note}&rdquo;
        </p>
      )}
    </div>
  );
}

function PostedBanner() {
  return (
    <div
      className="fixed top-0 left-1/2 -translate-x-1/2 mt-3 px-5 py-3 rounded-full z-[100]"
      style={{
        background: "linear-gradient(135deg, rgba(245,194,66,0.18), rgba(236,72,153,0.18))",
        border: "1px solid rgba(245,194,66,0.5)",
        backdropFilter: "blur(20px)",
        animation: "slideUp 0.5s ease-out",
      }}
    >
      <div
        className="text-[13px] font-bold"
        style={{ color: "#F5C242", fontFamily: "var(--font-display)" }}
      >
        ✦ Your +1 is live
      </div>
    </div>
  );
}

function reviewTotalSparks(review: import("@/lib/types").Review): number {
  const bonus =
    (review.gave_graces ? 25 : 0) +
    (review.gave_aura ? 25 : 0) +
    (review.gave_echoes ? 25 : 0);
  return review.sparks_awarded + bonus;
}

function endorsementsFromReview(
  review: import("@/lib/types").Review
): (keyof typeof BADGE_COLORS)[] {
  const out: (keyof typeof BADGE_COLORS)[] = [];
  if (review.gave_graces) out.push("graces");
  if (review.gave_aura) out.push("aura");
  if (review.gave_echoes) out.push("echoes");
  return out;
}
