// Day 7 — discoverable feed data layer. Surfaces every profile that
// is currently looking for a +1, joined with the event they're looking
// for. Boosted profiles bubble to the top (Day 11 will tune the
// boost weighting further), then highest-sparks profiles.

import type { SupabaseClient } from "@supabase/supabase-js";
import type { PlusOneEvent, Profile } from "@/lib/types";

export interface FeedRow {
  profile: Profile;
  event: PlusOneEvent;
}

export async function loadLookingFeed(
  supabase: SupabaseClient
): Promise<FeedRow[]> {
  // Two-query pattern: pull the profiles + a denormalised event ref,
  // then fetch the events. Avoids fighting Supabase's foreign-key
  // disambiguator on the `looking_event_id` column.
  const { data: profiles, error: pErr } = await supabase
    .from("profiles")
    .select("*")
    .eq("is_looking", true)
    .not("looking_event_id", "is", null)
    .order("boost_until", { ascending: false, nullsFirst: false })
    .order("sparks_total", { ascending: false })
    .limit(50);
  if (pErr) throw pErr;

  const profileRows = (profiles ?? []) as Profile[];
  if (profileRows.length === 0) return [];

  const eventIds = profileRows
    .map((p) => p.looking_event_id)
    .filter((id): id is string => id !== null);

  const { data: events, error: eErr } = await supabase
    .from("events")
    .select("*")
    .in("id", eventIds);
  if (eErr) throw eErr;

  const eventMap = new Map<string, PlusOneEvent>();
  for (const e of (events ?? []) as PlusOneEvent[]) eventMap.set(e.id, e);

  return profileRows
    .map((p) => {
      const ev = p.looking_event_id ? eventMap.get(p.looking_event_id) : null;
      if (!ev) return null;
      return { profile: p, event: ev };
    })
    .filter((r): r is FeedRow => r !== null);
}

export async function searchProfiles(
  supabase: SupabaseClient,
  query: string
): Promise<Profile[]> {
  const trimmed = query.trim();
  if (trimmed.length < 1) return [];
  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .or(`handle.ilike.%${trimmed}%,display_name.ilike.%${trimmed}%`)
    .order("sparks_total", { ascending: false })
    .limit(12);
  if (error) throw error;
  return (data ?? []) as Profile[];
}
