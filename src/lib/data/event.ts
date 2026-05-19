// Data helpers for /event/[id]: loading a full event bundle, the
// invite actions (accept/decline/cancel/accept-a-request), and the
// review submission. Keep the SQL shape here so the page can stay
// declarative.

import type { SupabaseClient } from "@supabase/supabase-js";
import type { Invite, PlusOneEvent, Profile, Review } from "@/lib/types";

export interface EventBundle {
  event: PlusOneEvent;
  host: Profile;
  // The "primary" invite — the accepted one if it exists, else the
  // first offered/requested, else null. Used to render the main
  // action area without scanning the full list.
  primaryInvite: Invite | null;
  // Everyone who's been involved: their invite + their profile.
  invites: { invite: Invite; counterpart: Profile }[];
  review: Review | null;
}

export async function loadEventBundle(
  supabase: SupabaseClient,
  eventId: string
): Promise<EventBundle | null> {
  const { data: event, error: evtErr } = await supabase
    .from("events")
    .select("*, host:profiles!host_id(*)")
    .eq("id", eventId)
    .maybeSingle<PlusOneEvent & { host: Profile }>();

  if (evtErr) throw evtErr;
  if (!event) return null;

  const host = event.host;

  // All invites for this event — joining the OTHER party (inviter
  // sees invitees, invitee sees inviter).
  const { data: inviteRows, error: invErr } = await supabase
    .from("invites")
    .select(
      `
        *,
        invitee:profiles!invitee_id(*),
        inviter:profiles!inviter_id(*)
      `
    )
    .eq("event_id", eventId)
    .order("created_at", { ascending: false });

  if (invErr) throw invErr;

  type Raw = Invite & { invitee: Profile | null; inviter: Profile | null };
  const raws = (inviteRows ?? []) as Raw[];

  const invites = raws.map((r) => {
    // The counterpart we render depends on the viewer — for the host
    // view we want the invitee, for everyone else we want the inviter.
    // Default to the invitee here; callers can swap as needed.
    const counterpart = (r.invitee ?? r.inviter) as Profile;
    const invite: Invite = {
      id: r.id,
      event_id: r.event_id,
      inviter_id: r.inviter_id,
      invitee_id: r.invitee_id,
      status: r.status,
      message: r.message,
      created_at: r.created_at,
      updated_at: r.updated_at,
    };
    return { invite, counterpart };
  });

  const primaryInvite =
    invites.find((r) => r.invite.status === "accepted")?.invite ??
    invites.find((r) => r.invite.status === "offered")?.invite ??
    invites.find((r) => r.invite.status === "requested")?.invite ??
    invites.find((r) => r.invite.status === "reviewed")?.invite ??
    null;

  // Review (only one per invite). Pull it for the most-progressed invite.
  let review: Review | null = null;
  if (primaryInvite) {
    const { data: rev } = await supabase
      .from("reviews")
      .select("*")
      .eq("invite_id", primaryInvite.id)
      .maybeSingle<Review>();
    review = rev ?? null;
  }

  return {
    event: { ...event, host },
    host,
    primaryInvite,
    invites,
    review,
  };
}

export async function setInviteStatus(
  supabase: SupabaseClient,
  inviteId: string,
  status: "accepted" | "declined" | "cancelled"
) {
  const { error } = await supabase
    .from("invites")
    .update({ status })
    .eq("id", inviteId);
  if (error) throw error;
}

// Host accepts one request — that invite goes 'accepted' and all
// OTHER pending requests for the same event get 'declined' in one
// round-trip pair.
export async function acceptRequest(
  supabase: SupabaseClient,
  args: { inviteId: string; eventId: string }
) {
  const { error: a } = await supabase
    .from("invites")
    .update({ status: "accepted" })
    .eq("id", args.inviteId);
  if (a) throw a;

  const { error: b } = await supabase
    .from("invites")
    .update({ status: "declined" })
    .eq("event_id", args.eventId)
    .eq("status", "requested")
    .neq("id", args.inviteId);
  if (b) throw b;
}

export interface ReviewSubmission {
  inviteId: string;
  reviewerId: string;
  revieweeId: string;
  sparksAwarded: number;        // 0..100
  gaveGraces: boolean;
  gaveAura: boolean;
  gaveEchoes: boolean;
  note: string | null;
}

export async function submitReview(
  supabase: SupabaseClient,
  s: ReviewSubmission
) {
  const { error } = await supabase.from("reviews").insert({
    invite_id: s.inviteId,
    reviewer_id: s.reviewerId,
    reviewee_id: s.revieweeId,
    sparks_awarded: Math.max(0, Math.min(100, Math.round(s.sparksAwarded))),
    gave_graces: s.gaveGraces,
    gave_aura: s.gaveAura,
    gave_echoes: s.gaveEchoes,
    note: s.note,
  });
  if (error) throw error;
  // Trigger handle_review_award fans out the ledger entries and flips
  // the invite to status='reviewed' automatically.
}
