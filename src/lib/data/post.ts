// Data helpers for the /post flow: searching candidate invitees,
// creating events, and the two posting paths (direct invite vs open
// looking). Keep the SQL shape here so the page component stays
// declarative.

import type { SupabaseClient } from "@supabase/supabase-js";
import type { PlusOneEvent, Profile } from "@/lib/types";

export interface CreateEventInput {
  hostId: string;
  title: string;
  description: string | null;
  plusOneNote: string | null;
  category: string;
  eventDate: string;           // YYYY-MM-DD
  eventTime: string | null;
  locationName: string | null;
  locationAddress: string | null;
  dressCode: string | null;
  vibes: string[];
  gradientIndex: number;
  attendeesEstimate: number;
}

export async function searchInviteeCandidates(
  supabase: SupabaseClient,
  query: string,
  excludeUserId: string
): Promise<Profile[]> {
  const trimmed = query.trim();
  if (trimmed.length < 1) return [];
  // citext ilike is case-insensitive; match either handle or display name.
  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .or(`handle.ilike.%${trimmed}%,display_name.ilike.%${trimmed}%`)
    .neq("id", excludeUserId)
    .order("sparks_total", { ascending: false })
    .limit(8);
  if (error) throw error;
  return (data ?? []) as Profile[];
}

export async function createPlusOneEvent(
  supabase: SupabaseClient,
  input: CreateEventInput
): Promise<PlusOneEvent> {
  const { data, error } = await supabase
    .from("events")
    .insert({
      host_id: input.hostId,
      event_type: "plus_one",
      title: input.title,
      description: input.description,
      plus_one_note: input.plusOneNote,
      category: input.category,
      event_date: input.eventDate,
      event_time: input.eventTime,
      location_name: input.locationName,
      location_address: input.locationAddress,
      dress_code: input.dressCode,
      vibes: input.vibes,
      gradient_index: input.gradientIndex,
      attendees_estimate: input.attendeesEstimate,
      is_paid: false,
      status: "active",
    })
    .select("*")
    .single<PlusOneEvent>();
  if (error) throw error;
  return data;
}

export async function offerInvite(
  supabase: SupabaseClient,
  args: { eventId: string; inviterId: string; inviteeId: string; message: string | null }
) {
  const { error } = await supabase.from("invites").insert({
    event_id: args.eventId,
    inviter_id: args.inviterId,
    invitee_id: args.inviteeId,
    status: "offered",
    message: args.message,
  });
  if (error) throw error;
}

export async function setLookingForPlusOne(
  supabase: SupabaseClient,
  args: { profileId: string; eventId: string | null }
) {
  const { error } = await supabase
    .from("profiles")
    .update({
      is_looking: args.eventId !== null,
      looking_event_id: args.eventId,
    })
    .eq("id", args.profileId);
  if (error) throw error;
}

// "Request to be someone's +1" — used by Day 7's discoverable feed,
// but exposed here so any /profile/[handle] page can also send a
// request. Inviter is the looking host; invitee is the requester.
export async function createHostPaidEvent(
  supabase: SupabaseClient,
  input: CreateEventInput & { attendeesEstimate: number }
): Promise<PlusOneEvent> {
  const { data, error } = await supabase
    .from("events")
    .insert({
      host_id: input.hostId,
      event_type: "host_paid",
      title: input.title,
      description: input.description,
      plus_one_note: input.plusOneNote,
      category: input.category,
      event_date: input.eventDate,
      event_time: input.eventTime,
      location_name: input.locationName,
      location_address: input.locationAddress,
      dress_code: input.dressCode,
      vibes: input.vibes,
      gradient_index: input.gradientIndex,
      attendees_estimate: input.attendeesEstimate,
      is_paid: false,
      status: "draft",
    })
    .select("*")
    .single<PlusOneEvent>();
  if (error) throw error;
  return data;
}

export async function requestToBePlusOne(
  supabase: SupabaseClient,
  args: { eventId: string; lookingUserId: string; requesterId: string; message: string | null }
) {
  const { error } = await supabase.from("invites").insert({
    event_id: args.eventId,
    inviter_id: args.lookingUserId,
    invitee_id: args.requesterId,
    status: "requested",
    message: args.message,
  });
  if (error) throw error;
}
