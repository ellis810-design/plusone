// Data fetcher for /my-plus-ones — every invite where I'm the
// INVITEE side, joined with the host + event. Day 6 list view.

import type { SupabaseClient } from "@supabase/supabase-js";
import type { Invite, InviteStatus, PlusOneEvent, Profile, Review } from "@/lib/types";

export interface PlusOneListItem {
  invite: Invite;
  event: PlusOneEvent;
  host: Profile;
  review: Review | null;
}

export async function loadMyPlusOnes(
  supabase: SupabaseClient,
  userId: string
): Promise<PlusOneListItem[]> {
  const { data, error } = await supabase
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
    .order("created_at", { ascending: false });

  if (error) throw error;

  type Raw = Invite & {
    event: PlusOneEvent | null;
    inviter: Profile | null;
    review: Review[] | Review | null;
  };

  return ((data ?? []) as Raw[])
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
      host: r.inviter,
      review: Array.isArray(r.review) ? (r.review[0] ?? null) : (r.review ?? null),
    }));
}

export type PlusOneTab = "pending" | "confirmed" | "past";

export function bucketize(items: PlusOneListItem[]): Record<PlusOneTab, PlusOneListItem[]> {
  const pending: PlusOneListItem[] = [];
  const confirmed: PlusOneListItem[] = [];
  const past: PlusOneListItem[] = [];
  for (const it of items) {
    const s = it.invite.status as InviteStatus;
    if (s === "offered" || s === "requested") pending.push(it);
    else if (s === "accepted") confirmed.push(it);
    else if (s === "attended" || s === "reviewed") past.push(it);
  }
  return { pending, confirmed, past };
}
