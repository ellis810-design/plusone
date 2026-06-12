"use client";

// Day 5: event creation flow. Two paths:
//   - Direct: pick a specific user as your +1 (search by handle).
//   - Open:   post you're looking, let others request via Day 7 feed.
// Both produce a single `events` row. Direct also creates an `invites`
// row (status='offered'). Open flips profile.is_looking=true.
//
// The "Hosting an event" paid flavor is intentionally hidden until Day 10.

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import InviteePicker from "@/components/post/InviteePicker";
import { CATEGORIES, GRADIENT_THEMES, VIBE_OPTIONS } from "@/lib/constants";
import type { Profile } from "@/lib/types";
import {
  createPlusOneEvent,
  createHostPaidEvent,
  offerInvite,
  setLookingForPlusOne,
} from "@/lib/data/post";
import { PRICING } from "@/lib/constants";

const PREVIEW_BYPASS = process.env.NEXT_PUBLIC_PREVIEW_BYPASS === "1";
const PREVIEW_HANDLE = process.env.NEXT_PUBLIC_PREVIEW_HANDLE ?? "";

type Step = "mode" | "details" | "invitee" | "review";
type Mode = "direct" | "open" | "host_paid";

interface DraftEvent {
  title: string;
  date: string;
  time: string;
  category: string;
  location: string;
  dressCode: string;
  description: string;
  note: string;
  vibes: string[];
  gradientIndex: number;
}

const emptyDraft: DraftEvent = {
  title: "",
  date: "",
  time: "",
  category: "",
  location: "",
  dressCode: "",
  description: "",
  note: "",
  vibes: [],
  gradientIndex: 1,
};

export default function PostPage() {
  const router = useRouter();
  const [step, setStep] = useState<Step>("mode");
  const [mode, setMode] = useState<Mode>("direct");
  const [draft, setDraft] = useState<DraftEvent>(emptyDraft);
  const [invitee, setInvitee] = useState<Profile | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hostId, setHostId] = useState<string>("");

  // Resolve who the host is at page load (real session or preview handle).
  useEffect(() => {
    const supabase = createClient();
    (async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (user) {
        setHostId(user.id);
        return;
      }
      if (PREVIEW_BYPASS && PREVIEW_HANDLE) {
        const { data: prof } = await supabase
          .from("profiles")
          .select("id")
          .eq("handle", PREVIEW_HANDLE)
          .maybeSingle<{ id: string }>();
        if (prof?.id) setHostId(prof.id);
      }
    })();
  }, []);

  const goNext = () => {
    if (step === "mode") setStep("details");
    else if (step === "details") setStep(mode === "direct" ? "invitee" : "review");
    else if (step === "invitee") setStep("review");
  };
  const goBack = () => {
    if (step === "details") setStep("mode");
    else if (step === "invitee") setStep("details");
    else if (step === "review") setStep(mode === "direct" ? "invitee" : "details");
  };

  const detailsValid =
    draft.title.trim().length > 0 &&
    draft.date.length > 0 &&
    draft.category.length > 0;

  const inviteeValid = mode === "open" || invitee !== null;
  const canSubmit = detailsValid && inviteeValid;

  const handleSubmit = async () => {
    if (submitting || !canSubmit) return;
    if (!hostId) {
      setError("You need to be signed in to post.");
      return;
    }
    setSubmitting(true);
    setError(null);

    try {
      const supabase = createClient();

      const eventInput = {
        hostId,
        title: draft.title.trim(),
        description: draft.description.trim() || null,
        plusOneNote: draft.note.trim() || null,
        category: draft.category,
        eventDate: draft.date,
        eventTime: draft.time.trim() || null,
        locationName: draft.location.trim() || null,
        locationAddress: null,
        dressCode: draft.dressCode.trim() || null,
        vibes: draft.vibes,
        gradientIndex: draft.gradientIndex,
        attendeesEstimate: 0,
      };

      if (mode === "host_paid") {
        const event = await createHostPaidEvent(supabase, eventInput);
        const res = await fetch("/api/stripe/checkout", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ kind: "event_post", event_id: event.id }),
        });
        const { url, error } = await res.json();
        if (error) throw new Error(error);
        window.location.href = url;
        return;
      }

      const event = await createPlusOneEvent(supabase, eventInput);

      if (mode === "direct" && invitee) {
        await offerInvite(supabase, {
          eventId: event.id,
          inviterId: hostId,
          inviteeId: invitee.id,
          message: draft.note.trim() || null,
        });
        await setLookingForPlusOne(supabase, { profileId: hostId, eventId: null });
      } else {
        await setLookingForPlusOne(supabase, { profileId: hostId, eventId: event.id });
      }

      router.push(`/event/${event.id}?just_posted=1`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not post event.");
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen px-5 pt-12 pb-24 relative">
      {/* Vignette so the inputs read clean over the sparks layer */}
      <div
        aria-hidden
        className="fixed inset-0 pointer-events-none"
        style={{
          background:
            "radial-gradient(ellipse at top, rgba(10,10,15,0.55), rgba(10,10,15,0.85) 70%)",
          zIndex: 0,
        }}
      />
      <div className="relative" style={{ zIndex: 1 }}>
        <Header step={step} onBack={step === "mode" ? () => router.push("/") : goBack} />
        <ProgressBar step={step} mode={mode} />

        {step === "mode" && (
          <ModeStep
            mode={mode}
            onMode={setMode}
            onNext={goNext}
          />
        )}
        {step === "details" && (
          <DetailsStep
            draft={draft}
            onChange={setDraft}
            onNext={detailsValid ? goNext : undefined}
          />
        )}
        {step === "invitee" && (
          <InviteeStep
            invitee={invitee}
            onPick={setInvitee}
            hostId={hostId}
            onNext={invitee ? goNext : undefined}
          />
        )}
        {step === "review" && (
          <ReviewStep
            mode={mode}
            draft={draft}
            invitee={invitee}
            submitting={submitting}
            error={error}
            onSubmit={handleSubmit}
          />
        )}
      </div>
    </div>
  );
}

function Header({ step, onBack }: { step: Step; onBack: () => void }) {
  const title =
    step === "mode" ? "Share a +1"
    : step === "details" ? "Event Details"
    : step === "invitee" ? "Pick Your +1"
    : "Review & Post";
  return (
    <div className="flex items-center gap-3 mb-6">
      <button
        onClick={onBack}
        aria-label="Back"
        className="glass-subtle press flex items-center justify-center cursor-pointer"
        style={{
          color: "#fff",
          width: 40,
          height: 40,
          borderRadius: "50%",
          fontSize: 18,
        }}
      >
        ←
      </button>
      <h1
        className="text-2xl font-extrabold"
        style={{ fontFamily: "var(--font-display)" }}
      >
        {title}
      </h1>
    </div>
  );
}

function ProgressBar({ step, mode }: { step: Step; mode: Mode }) {
  const order: Step[] = mode === "direct"
    ? ["mode", "details", "invitee", "review"]
    : ["mode", "details", "review"];
  const idx = order.indexOf(step);
  return (
    <div className="flex gap-2 mb-7">
      {order.map((_, i) => (
        <div
          key={i}
          className="flex-1 h-1 rounded-sm transition-all duration-300"
          style={{
            background:
              i <= idx
                ? "linear-gradient(135deg, #A855F7, #EC4899)"
                : "rgba(255,255,255,0.08)",
          }}
        />
      ))}
    </div>
  );
}

function ModeStep({
  mode,
  onMode,
  onNext,
}: {
  mode: Mode;
  onMode: (m: Mode) => void;
  onNext: () => void;
}) {
  return (
    <div style={{ animation: "slideUp 0.4s ease-out" }}>
      <p className="text-[14px] mb-5" style={{ color: "#AAA" }}>
        How do you want to find your +1?
      </p>

      <ModeCard
        active={mode === "direct"}
        title="Pick someone specific"
        blurb="Search by handle and send the invite directly. They get notified."
        glyph="✦"
        onClick={() => onMode("direct")}
      />
      <ModeCard
        active={mode === "open"}
        title="Let people request"
        blurb="Post you're looking. Anyone browsing the feed can request to be your +1. You pick later."
        glyph="◎"
        onClick={() => onMode("open")}
      />
      <ModeCard
        active={mode === "host_paid"}
        title="Host a paid event"
        blurb={`List your event and attract the perfect +1. One-time listing fee of $${(PRICING.event_post_cents / 100).toFixed(2)}.`}
        glyph="✦"
        onClick={() => onMode("host_paid")}
        badge="$29"
      />

      <PrimaryButton onClick={onNext}>Continue →</PrimaryButton>
    </div>
  );
}

function ModeCard({
  active,
  title,
  blurb,
  glyph,
  onClick,
  badge,
}: {
  active: boolean;
  title: string;
  blurb: string;
  glyph: string;
  onClick: () => void;
  badge?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="press w-full text-left rounded-2xl p-4 mb-3 cursor-pointer transition-all duration-300"
      style={{
        background: active
          ? "linear-gradient(135deg, rgba(168,85,247,0.14), rgba(236,72,153,0.12))"
          : "rgba(255,255,255,0.04)",
        backdropFilter: "blur(16px) saturate(150%)",
        WebkitBackdropFilter: "blur(16px) saturate(150%)",
        border: active
          ? "1px solid rgba(168,85,247,0.45)"
          : "1px solid rgba(255,255,255,0.07)",
        boxShadow: active
          ? "inset 0 1px 0 rgba(255,255,255,0.12), 0 0 24px rgba(168,85,247,0.18)"
          : "inset 0 1px 0 rgba(255,255,255,0.06)",
      }}
    >
      <div className="flex items-start gap-3">
        <span
          className="text-2xl flex-shrink-0"
          style={{
            color: active ? "#F5C242" : "#888",
            textShadow: active ? "0 0 12px rgba(245,194,66,0.55)" : "none",
          }}
        >
          {glyph}
        </span>
        <div className="flex-1">
          <div className="flex items-center gap-2">
            <span className="text-[15px] font-semibold">{title}</span>
            {badge && (
              <span
                className="text-[10px] px-2 py-0.5 rounded-full font-bold"
                style={{
                  background: active ? "rgba(245,194,66,0.2)" : "rgba(255,255,255,0.08)",
                  color: active ? "#F5C242" : "#888",
                }}
              >
                {badge}
              </span>
            )}
          </div>
          <div className="text-[13px] mt-0.5" style={{ color: "#999" }}>
            {blurb}
          </div>
        </div>
      </div>
    </button>
  );
}

function DetailsStep({
  draft,
  onChange,
  onNext,
}: {
  draft: DraftEvent;
  onChange: (d: DraftEvent) => void;
  onNext: (() => void) | undefined;
}) {
  const set = <K extends keyof DraftEvent>(key: K, value: DraftEvent[K]) =>
    onChange({ ...draft, [key]: value });

  const toggleVibe = (vibe: string) => {
    set(
      "vibes",
      draft.vibes.includes(vibe)
        ? draft.vibes.filter((v) => v !== vibe)
        : [...draft.vibes, vibe]
    );
  };

  return (
    <div style={{ animation: "slideUp 0.4s ease-out" }}>
      <Field label="Event Name" icon="🎪">
        <input
          type="text"
          value={draft.title}
          onChange={(e) => set("title", e.target.value)}
          placeholder="Atlanta Tech Gala 2026"
          className="glass-input w-full px-4 py-3.5 rounded-xl text-sm outline-none"
          style={{ fontFamily: "var(--font-body)" }}
        />
      </Field>

      <div className="grid grid-cols-2 gap-3">
        <Field label="Date" icon="📅">
          <input
            type="date"
            value={draft.date}
            onChange={(e) => set("date", e.target.value)}
            className="glass-input w-full px-3 py-3.5 rounded-xl text-sm outline-none"
            style={{ fontFamily: "var(--font-body)" }}
          />
        </Field>
        <Field label="Time" icon="🕐">
          <input
            type="text"
            value={draft.time}
            onChange={(e) => set("time", e.target.value)}
            placeholder="7:00 PM"
            className="glass-input w-full px-3 py-3.5 rounded-xl text-sm outline-none"
            style={{ fontFamily: "var(--font-body)" }}
          />
        </Field>
      </div>

      <Field label="Location" icon="📍">
        <input
          type="text"
          value={draft.location}
          onChange={(e) => set("location", e.target.value)}
          placeholder="The Gathering Spot, Atlanta"
          className="glass-input w-full px-4 py-3.5 rounded-xl text-sm outline-none"
          style={{ fontFamily: "var(--font-body)" }}
        />
      </Field>

      <Field label="Category" icon="🏷️">
        <div className="flex flex-wrap gap-2">
          {CATEGORIES.filter((c) => c.id !== "all").map((cat) => {
            const active = draft.category === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => {
                  // Update category + matching gradient in a single
                  // onChange so the second update doesn't clobber the
                  // first (both would use the same stale `draft`).
                  onChange({
                    ...draft,
                    category: cat.id,
                    gradientIndex:
                      CATEGORIES.findIndex((c) => c.id === cat.id) %
                      GRADIENT_THEMES.length,
                  });
                }}
                className="press text-[13px] cursor-pointer"
                style={{
                  background: active
                    ? "linear-gradient(135deg, #A855F7, #EC4899)"
                    : "rgba(255,255,255,0.06)",
                  border: "none",
                  boxShadow: active
                    ? "inset 0 1px 0 rgba(255,255,255,0.2), 0 3px 12px rgba(168,85,247,0.3)"
                    : "none",
                  padding: "8px 14px",
                  borderRadius: 14,
                  color: active ? "#fff" : "#999",
                  fontFamily: "var(--font-body)",
                }}
              >
                {cat.emoji} {cat.label}
              </button>
            );
          })}
        </div>
      </Field>

      <Field label="Vibes (optional)" icon="✨">
        <div className="flex flex-wrap gap-2">
          {VIBE_OPTIONS.map((v) => {
            const active = draft.vibes.includes(v);
            return (
              <button
                key={v}
                type="button"
                onClick={() => toggleVibe(v)}
                className="press text-[13px] cursor-pointer transition-all duration-200"
                style={{
                  background: active
                    ? "rgba(168,85,247,0.2)"
                    : "rgba(255,255,255,0.04)",
                  border: active
                    ? "1px solid rgba(168,85,247,0.4)"
                    : "1px solid rgba(255,255,255,0.08)",
                  padding: "7px 12px",
                  borderRadius: 14,
                  color: active ? "#D8B4FE" : "#999",
                  fontFamily: "var(--font-body)",
                }}
              >
                {v}
              </button>
            );
          })}
        </div>
      </Field>

      <Field label="About this event" icon="📝">
        <textarea
          value={draft.description}
          onChange={(e) => set("description", e.target.value)}
          placeholder="Tell people what makes this special…"
          rows={3}
          className="glass-input w-full p-3.5 rounded-xl text-sm outline-none resize-none"
          style={{ fontFamily: "var(--font-body)" }}
        />
      </Field>

      <Field label="Why are you sharing this +1?" icon="✍️">
        <textarea
          value={draft.note}
          onChange={(e) => set("note", e.target.value)}
          placeholder="My partner can't make it…"
          rows={3}
          className="glass-input w-full p-3.5 rounded-xl text-sm outline-none resize-none"
          style={{ fontFamily: "var(--font-body)" }}
        />
      </Field>

      <Field label="Dress Code (optional)" icon="👔">
        <input
          type="text"
          value={draft.dressCode}
          onChange={(e) => set("dressCode", e.target.value)}
          placeholder="Smart Casual"
          className="glass-input w-full px-4 py-3.5 rounded-xl text-sm outline-none"
          style={{ fontFamily: "var(--font-body)" }}
        />
      </Field>

      <PrimaryButton onClick={onNext} disabled={!onNext}>
        Continue →
      </PrimaryButton>
    </div>
  );
}

function InviteeStep({
  invitee,
  onPick,
  hostId,
  onNext,
}: {
  invitee: Profile | null;
  onPick: (p: Profile | null) => void;
  hostId: string;
  onNext: (() => void) | undefined;
}) {
  return (
    <div style={{ animation: "slideUp 0.4s ease-out" }}>
      <p className="text-[14px] mb-5" style={{ color: "#AAA" }}>
        Search by handle or display name. They&apos;ll get an invite to
        accept or decline.
      </p>
      <InviteePicker
        excludeUserId={hostId}
        selected={invitee}
        onSelect={onPick}
      />
      <div className="mt-6">
        <PrimaryButton onClick={onNext} disabled={!onNext}>
          Continue →
        </PrimaryButton>
      </div>
    </div>
  );
}

function ReviewStep({
  mode,
  draft,
  invitee,
  submitting,
  error,
  onSubmit,
}: {
  mode: Mode;
  draft: DraftEvent;
  invitee: Profile | null;
  submitting: boolean;
  error: string | null;
  onSubmit: () => void;
}) {
  const gradient = GRADIENT_THEMES[draft.gradientIndex] ?? GRADIENT_THEMES[1];
  const cat = CATEGORIES.find((c) => c.id === draft.category);
  return (
    <div style={{ animation: "slideUp 0.4s ease-out" }}>
      <div
        className="rounded-2xl overflow-hidden mb-6"
        style={{ border: "1px solid rgba(255,255,255,0.08)" }}
      >
        <div className="relative overflow-hidden p-5" style={{ background: gradient }}>
          <div
            className="absolute"
            style={{
              top: -20,
              right: -20,
              width: 100,
              height: 100,
              borderRadius: "50%",
              background: "rgba(255,255,255,0.12)",
            }}
          />
          <span
            className="text-[10px] uppercase tracking-wider px-2.5 py-1 rounded-full"
            style={{ background: "rgba(0,0,0,0.3)" }}
          >
            {cat?.emoji} {cat?.label}
          </span>
          <h3
            className="text-[20px] mt-2"
            style={{ fontFamily: "var(--font-display)", fontWeight: 700 }}
          >
            {draft.title || "Untitled event"}
          </h3>
          <div className="text-[12px] mt-1 opacity-90">
            📅 {draft.date || "—"} {draft.time ? `· 🕐 ${draft.time}` : ""}
          </div>
          {draft.location && (
            <div className="text-[12px] mt-0.5 opacity-90">📍 {draft.location}</div>
          )}
        </div>
        <div
          className="p-4"
          style={{
            background: "rgba(18,18,28,0.7)",
            backdropFilter: "blur(24px) saturate(160%)",
            WebkitBackdropFilter: "blur(24px) saturate(160%)",
            borderTop: "1px solid rgba(255,255,255,0.07)",
          }}
        >
          {draft.note && (
            <p className="text-[13px] italic" style={{ color: "#CCC" }}>
              &ldquo;{draft.note}&rdquo;
            </p>
          )}
          {draft.vibes.length > 0 && (
            <div className="flex flex-wrap gap-1.5 mt-3">
              {draft.vibes.slice(0, 4).map((v, i) => (
                <span
                  key={i}
                  className="text-[11px]"
                  style={{
                    background: "rgba(255,255,255,0.06)",
                    padding: "4px 10px",
                    borderRadius: 12,
                    color: "#CCC",
                  }}
                >
                  {v}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="glass rounded-2xl p-4 mb-6">
        <div
          className="text-[11px] uppercase tracking-[2px] mb-2"
          style={{ color: "#888", fontFamily: "var(--font-mono)" }}
        >
          Posting as
        </div>
        {mode === "direct" && invitee ? (
          <div>
            <div className="text-[14px] font-semibold">Direct invite</div>
            <div className="text-[12px] mt-1" style={{ color: "#AAA" }}>
              Sending to <span style={{ color: "#F5C242" }}>@{invitee.handle}</span>
            </div>
          </div>
        ) : mode === "host_paid" ? (
          <div>
            <div className="text-[14px] font-semibold">Host event post</div>
            <div className="text-[12px] mt-1" style={{ color: "#AAA" }}>
              You&apos;ll be taken to checkout. Your event goes live once payment clears.
            </div>
          </div>
        ) : (
          <div>
            <div className="text-[14px] font-semibold">Open looking</div>
            <div className="text-[12px] mt-1" style={{ color: "#AAA" }}>
              Anyone on the Feed can request to be your +1.
            </div>
          </div>
        )}
      </div>

      {error && (
        <p className="text-sm text-red-400 mb-3">{error}</p>
      )}

      <button
        type="button"
        onClick={onSubmit}
        disabled={submitting}
        className="btn-gradient press w-full py-[18px] rounded-2xl text-base font-bold cursor-pointer disabled:opacity-50 disabled:cursor-wait"
        style={{ fontFamily: "var(--font-body)" }}
      >
        {submitting
          ? (mode === "host_paid" ? "Opening checkout…" : "✨ Posting…")
          : (mode === "host_paid" ? "💳 Pay & publish · $29" : "🎟️ Light it up")}
      </button>
    </div>
  );
}

function Field({
  label,
  icon,
  children,
}: {
  label: string;
  icon: string;
  children: React.ReactNode;
}) {
  return (
    <div className="mb-4">
      <label
        className="block text-xs uppercase tracking-wider mb-2"
        style={{ color: "#888" }}
      >
        {icon} {label}
      </label>
      {children}
    </div>
  );
}

function PrimaryButton({
  children,
  onClick,
  disabled,
}: {
  children: React.ReactNode;
  onClick: (() => void) | undefined;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled || !onClick}
      className="btn-gradient press w-full py-4 rounded-2xl mt-4 font-semibold text-base cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
      style={{ fontFamily: "var(--font-body)" }}
    >
      {children}
    </button>
  );
}
