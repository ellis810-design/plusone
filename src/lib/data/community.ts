// Day 8-9 community data layer: posts feed, like + comment actions.
// The DB triggers handle sparks awards on insert; app code just writes
// the canonical row.

import type { SupabaseClient } from "@supabase/supabase-js";
import type { Post, PostComment, Profile } from "@/lib/types";

export interface FeedPost {
  post: Post;
  author: Profile;
  likedByMe: boolean;
}

export async function loadCommunityFeed(
  supabase: SupabaseClient,
  myId: string | null
): Promise<FeedPost[]> {
  const { data, error } = await supabase
    .from("posts")
    .select(
      `
        *,
        author:profiles!author_id(*)
      `
    )
    .order("created_at", { ascending: false })
    .limit(50);

  if (error) throw error;
  const rows = ((data ?? []) as (Post & { author: Profile | null })[])
    .filter((r): r is Post & { author: Profile } => r.author !== null);

  if (rows.length === 0 || !myId) {
    return rows.map((r) => ({
      post: stripAuthor(r),
      author: r.author,
      likedByMe: false,
    }));
  }

  // Pull which of these posts I've already liked in one query.
  const { data: likes } = await supabase
    .from("post_likes")
    .select("post_id")
    .eq("profile_id", myId)
    .in(
      "post_id",
      rows.map((r) => r.id)
    );
  const likedSet = new Set<string>((likes ?? []).map((l) => l.post_id));

  return rows.map((r) => ({
    post: stripAuthor(r),
    author: r.author,
    likedByMe: likedSet.has(r.id),
  }));
}

function stripAuthor(row: Post & { author: Profile }): Post {
  // Match the lean Post interface — peel the joined author off so
  // each row's data is canonical.
  return {
    id: row.id,
    author_id: row.author_id,
    body: row.body,
    image_url: row.image_url,
    like_count: row.like_count,
    comment_count: row.comment_count,
    created_at: row.created_at,
  };
}

export async function createPost(
  supabase: SupabaseClient,
  args: { authorId: string; body: string }
): Promise<Post> {
  const { data, error } = await supabase
    .from("posts")
    .insert({ author_id: args.authorId, body: args.body })
    .select("*")
    .single<Post>();
  if (error) throw error;
  return data;
}

export async function toggleLike(
  supabase: SupabaseClient,
  args: { postId: string; profileId: string; currentlyLiked: boolean }
) {
  if (args.currentlyLiked) {
    const { error } = await supabase
      .from("post_likes")
      .delete()
      .eq("post_id", args.postId)
      .eq("profile_id", args.profileId);
    if (error) throw error;
  } else {
    const { error } = await supabase
      .from("post_likes")
      .insert({ post_id: args.postId, profile_id: args.profileId });
    if (error) throw error;
  }
}

export async function loadComments(
  supabase: SupabaseClient,
  postId: string
): Promise<{ comment: PostComment; author: Profile }[]> {
  const { data, error } = await supabase
    .from("post_comments")
    .select(`*, author:profiles!author_id(*)`)
    .eq("post_id", postId)
    .order("created_at", { ascending: true })
    .limit(100);
  if (error) throw error;
  return ((data ?? []) as (PostComment & { author: Profile | null })[])
    .filter((r): r is PostComment & { author: Profile } => r.author !== null)
    .map((r) => ({
      comment: {
        id: r.id,
        post_id: r.post_id,
        author_id: r.author_id,
        body: r.body,
        created_at: r.created_at,
      },
      author: r.author,
    }));
}

export async function postComment(
  supabase: SupabaseClient,
  args: { postId: string; authorId: string; body: string }
): Promise<PostComment> {
  const { data, error } = await supabase
    .from("post_comments")
    .insert({
      post_id: args.postId,
      author_id: args.authorId,
      body: args.body,
    })
    .select("*")
    .single<PostComment>();
  if (error) throw error;
  return data;
}
