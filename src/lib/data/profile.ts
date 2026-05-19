// Profile data fetchers — keep all the Supabase shape-and-join logic
// in one place so the page component stays declarative.

import type { SupabaseClient } from "@supabase/supabase-js";
import type { Invite, PlusOneEvent, Profile, Review } from "@/lib/types";

export interface ProfileBundle {
  profile: Profile;
  stats: { hosted: number; attended: number };
  recentInvites: {
    invite: Invite;
    event: PlusOneEvent;
    inviter: Profile;
    review: Review | null;
  }[];
}

export async function loadProfileBundle(
  supabase: SupabaseClient,
  userIdOrHandle: { id: string } | { handle: string }
): Promise<ProfileBundle | null> {
  // Profile row — supports lookup by either auth user id (production)
  // or by handle (used by the preview-handle override so we can render
  // a specific real profile without a session).
  const profileQuery =
    "id" in userIdOrHandle
      ? supabase.from("profiles").select("*").eq("id", userIdOrHandle.id)
      : supabase.from("profiles").select("*").eq("handle", userIdOrHandle.handle);

  const { data: profile, error: profileErr } = await profileQuery
    .maybeSingle<Profile>();

  if (profileErr) throw profileErr;
  if (!profile) return null;

  const userId = profile.id;

  // Stats — cheap count(*) queries.
  const [{ count: hosted }, { count: attended }] = await Promise.all([
    supabase
      .from("events")
      .select("id", { count: "exact", head: true })
      .eq("host_id", userId),
    supabase
      .from("invites")
      .select("id", { count: "exact", head: true })
      .eq("invitee_id", userId)
      .in("status", ["attended", "reviewed"]),
  ]);

  // Recent +1s the user attended, plus the inviter and any review.
  const { data: inviteRows, error: inviteErr } = await supabase
    .from("invites")
    .select(
      `
        *,
        event:events(*),
        inviter:profiles!inviter_id(*),
        review:reviews(*)
      `
    )
    .eq("invitee_id", userId)
    .in("status", ["attended", "reviewed"])
    .order("created_at", { ascending: false })
    .limit(5);

  if (inviteErr) throw inviteErr;

  type Raw = Invite & {
    event: PlusOneEvent | null;
    inviter: Profile | null;
    review: Review[] | Review | null;
  };

  const recentInvites = ((inviteRows ?? []) as Raw[])
    .filter((r): r is Raw & { event: PlusOneEvent; inviter: Profile } =>
      Boolean(r.event && r.inviter)
    )
    .map((r) => ({
      invite: {
        id: r.id,
        event_id: r.event_id,
        inviter_id: r.inviter_id,
        invitee_id: r.invitee_id,
        status: r.status,
        message: r.message,
        created_at: r.created_at,
        updated_at: r.updated_at,
      },
      event: r.event,
      inviter: r.inviter,
      review: Array.isArray(r.review) ? (r.review[0] ?? null) : (r.review ?? null),
    }));

  return {
    profile,
    stats: {
      hosted: hosted ?? 0,
      attended: attended ?? 0,
    },
    recentInvites,
  };
}

// Mock "Amanda" bundle used as a design-preview fallback when
// NEXT_PUBLIC_PREVIEW_BYPASS=1 and there's no real session. Lets
// the brand visual be evaluated without spinning up Supabase data.
export function demoProfileBundle(): ProfileBundle {
  const now = new Date().toISOString();
  const profile: Profile = {
    id: "demo-amanda",
    handle: "amanda",
    display_name: "Amanda Lee",
    avatar_url: null,
    bio: "Lives for chef's tables, rooftop conversations, and the kind of rooms where someone always learns somebody's name. Looking for the next +1 that turns into a chapter.",
    city: "Atlanta",
    sparks_total: 312,
    graces_count: 11,
    aura_count: 9,
    echoes_count: 7,
    boost_until: null,
    is_looking: false,
    looking_event_id: null,
    referral_code: "amanda_demo1",
    referred_by: null,
    created_at: now,
    updated_at: now,
  };
  const mockEvent = (
    id: string,
    title: string,
    inviterName: string
  ): { event: PlusOneEvent; inviter: Profile } => ({
    event: {
      id,
      host_id: `demo-${inviterName}`,
      event_type: "plus_one",
      title,
      description: null,
      plus_one_note: null,
      category: "networking",
      event_date: now,
      event_time: null,
      location_name: null,
      location_address: null,
      dress_code: null,
      vibes: [],
      gradient_index: 1,
      attendees_estimate: 0,
      is_paid: false,
      payment_id: null,
      status: "completed",
      created_at: now,
      updated_at: now,
    },
    inviter: {
      id: `demo-${inviterName}`,
      handle: inviterName.toLowerCase().replace(/\s+/g, ""),
      display_name: inviterName,
      avatar_url: null,
      bio: null,
      city: null,
      sparks_total: 0,
      graces_count: 0,
      aura_count: 0,
      echoes_count: 0,
      boost_until: null,
      is_looking: false,
      looking_event_id: null,
      referral_code: `${inviterName.toLowerCase().replace(/\s+/g, "")}_demo`,
      referred_by: null,
      created_at: now,
      updated_at: now,
    },
  });

  const mkInvite = (event_id: string): Invite => ({
    id: `demo-invite-${event_id}`,
    event_id,
    inviter_id: `demo-${event_id}`,
    invitee_id: "demo-amanda",
    status: "reviewed",
    message: null,
    created_at: now,
    updated_at: now,
  });
  const mkReview = (id: string, graces = false, aura = false, echoes = false): Review => ({
    id: `demo-review-${id}`,
    invite_id: `demo-invite-${id}`,
    reviewer_id: `demo-${id}`,
    reviewee_id: "demo-amanda",
    sparks_awarded: 30,
    gave_graces: graces,
    gave_aura: aura,
    gave_echoes: echoes,
    note: null,
    created_at: now,
  });

  const rows = [
    {
      ...mockEvent("gala", "Atlanta Tech Gala 2026", "Lawrence N"),
      invite: mkInvite("gala"),
      review: mkReview("gala", false, true, false),
    },
    {
      ...mockEvent("bacch", "Chef's Table at Bacchanalia", "Maya K"),
      invite: mkInvite("bacch"),
      review: mkReview("bacch", true, false, false),
    },
    {
      ...mockEvent("ai", "Women in AI VIP After Party", "Devon R"),
      invite: mkInvite("ai"),
      review: mkReview("ai", false, false, true),
    },
  ];

  return {
    profile,
    stats: { hosted: 11, attended: 28 },
    recentInvites: rows,
  };
}
