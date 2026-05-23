// Direct-message data layer. dm_threads has a check constraint that
// user_a_id < user_b_id, so we always canonicalise to the lexicographically
// smaller UUID as user_a_id. This makes "is there a thread between X and Y?"
// a deterministic lookup.

import type { SupabaseClient } from "@supabase/supabase-js";
import type { DmMessage, DmThread, Profile } from "@/lib/types";

export interface ThreadRow {
  thread: DmThread;
  other: Profile;
  lastMessage: DmMessage | null;
}

function pair(a: string, b: string): [string, string] {
  return a < b ? [a, b] : [b, a];
}

export async function ensureThread(
  supabase: SupabaseClient,
  myId: string,
  otherId: string
): Promise<DmThread> {
  if (myId === otherId) throw new Error("Cannot DM yourself.");
  const [userA, userB] = pair(myId, otherId);

  const { data: existing } = await supabase
    .from("dm_threads")
    .select("*")
    .eq("user_a_id", userA)
    .eq("user_b_id", userB)
    .maybeSingle<DmThread>();

  if (existing) return existing;

  const { data, error } = await supabase
    .from("dm_threads")
    .insert({ user_a_id: userA, user_b_id: userB })
    .select("*")
    .single<DmThread>();
  if (error) throw error;
  return data;
}

export async function loadThreads(
  supabase: SupabaseClient,
  myId: string
): Promise<ThreadRow[]> {
  // Pull every thread I'm in, joined with both participants. Then
  // resolve the "other" side and fetch each thread's latest message.
  const { data, error } = await supabase
    .from("dm_threads")
    .select(
      `
        *,
        user_a:profiles!user_a_id(*),
        user_b:profiles!user_b_id(*)
      `
    )
    .or(`user_a_id.eq.${myId},user_b_id.eq.${myId}`)
    .order("last_message_at", { ascending: false, nullsFirst: false })
    .limit(50);

  if (error) throw error;
  const rows = (data ?? []) as (DmThread & {
    user_a: Profile | null;
    user_b: Profile | null;
  })[];

  if (rows.length === 0) return [];

  const ids = rows.map((r) => r.id);
  const { data: messages } = await supabase
    .from("dm_messages")
    .select("*")
    .in("thread_id", ids)
    .order("created_at", { ascending: false });
  const lastByThread = new Map<string, DmMessage>();
  for (const m of (messages ?? []) as DmMessage[]) {
    if (!lastByThread.has(m.thread_id)) lastByThread.set(m.thread_id, m);
  }

  return rows
    .filter((r) => r.user_a && r.user_b)
    .map((r) => {
      const other = r.user_a_id === myId ? r.user_b! : r.user_a!;
      return {
        thread: {
          id: r.id,
          user_a_id: r.user_a_id,
          user_b_id: r.user_b_id,
          last_message_at: r.last_message_at,
          created_at: r.created_at,
        },
        other,
        lastMessage: lastByThread.get(r.id) ?? null,
      };
    });
}

export async function loadThread(
  supabase: SupabaseClient,
  threadId: string,
  myId: string
): Promise<{ thread: DmThread; other: Profile; messages: DmMessage[] } | null> {
  const { data: thread } = await supabase
    .from("dm_threads")
    .select(
      `
        *,
        user_a:profiles!user_a_id(*),
        user_b:profiles!user_b_id(*)
      `
    )
    .eq("id", threadId)
    .maybeSingle<
      DmThread & { user_a: Profile | null; user_b: Profile | null }
    >();
  if (!thread || !thread.user_a || !thread.user_b) return null;
  const other = thread.user_a_id === myId ? thread.user_b : thread.user_a;

  const { data: messages, error } = await supabase
    .from("dm_messages")
    .select("*")
    .eq("thread_id", threadId)
    .order("created_at", { ascending: true })
    .limit(200);
  if (error) throw error;

  return {
    thread: {
      id: thread.id,
      user_a_id: thread.user_a_id,
      user_b_id: thread.user_b_id,
      last_message_at: thread.last_message_at,
      created_at: thread.created_at,
    },
    other,
    messages: (messages ?? []) as DmMessage[],
  };
}

export async function sendMessage(
  supabase: SupabaseClient,
  args: { threadId: string; senderId: string; body: string }
) {
  const { error } = await supabase.from("dm_messages").insert({
    thread_id: args.threadId,
    sender_id: args.senderId,
    body: args.body,
  });
  if (error) throw error;
}
