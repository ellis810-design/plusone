"use client";

// Day 8-9: community feed. Replaces the Stage stub on /community.
//
// Surfaces:
//   • Composer at top (auth-gated; anon visitors see a "sign in to
//     post" prompt instead).
//   • Posts feed ordered by created_at desc.
//   • Inline like (toggles post_likes; trigger awards +1 to author).
//   • Expandable comments per post (+2 sparks to commenter on insert).

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { SPARKS_RULES } from "@/lib/constants";
import { isBoosted, type Post, type PostComment, type Profile } from "@/lib/types";
import {
  createPost,
  loadCommunityFeed,
  loadComments,
  postComment,
  toggleLike,
  type FeedPost,
} from "@/lib/data/community";
import { ensureThread } from "@/lib/data/dm";

const PREVIEW_BYPASS = process.env.NEXT_PUBLIC_PREVIEW_BYPASS === "1";
const PREVIEW_HANDLE = process.env.NEXT_PUBLIC_PREVIEW_HANDLE ?? "";

export default function CommunityPage() {
  const router = useRouter();
  const [me, setMe] = useState<Profile | null>(null);
  const [feed, setFeed] = useState<FeedPost[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [body, setBody] = useState("");
  const [posting, setPosting] = useState(false);

  const reload = async () => {
    const supabase = createClient();
    const rows = await loadCommunityFeed(supabase, me?.id ?? null);
    setFeed(rows);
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
        const feed = await loadCommunityFeed(supabase, mine?.id ?? null);
        if (cancelled) return;
        setFeed(feed);
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Could not load.");
        }
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const onPost = async () => {
    if (!me || !body.trim() || posting) return;
    setPosting(true);
    try {
      const supabase = createClient();
      await createPost(supabase, { authorId: me.id, body: body.trim() });
      setBody("");
      await reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't post.");
    } finally {
      setPosting(false);
    }
  };

  return (
    <div className="min-h-screen pt-12 pb-24 relative">
      <div
        aria-hidden
        className="fixed inset-0 pointer-events-none"
        style={{
          background:
            "radial-gradient(ellipse at top, rgba(10,10,15,0.55), rgba(10,10,15,0.85) 70%)",
          zIndex: 0,
        }}
      />
      <div className="relative px-5" style={{ zIndex: 1 }}>
        <div className="mb-5">
          <h1
            className="text-[28px] font-extrabold leading-none"
            style={{
              fontFamily: "var(--font-display)",
              background: "linear-gradient(135deg, #A855F7, #EC4899, #F5C242)",
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
            }}
          >
            The Room
          </h1>
          <p
            className="text-[12px] mt-1.5"
            style={{ color: "#888", fontFamily: "var(--font-mono)" }}
          >
            +{SPARKS_RULES.community_post} sparks per post · +
            {SPARKS_RULES.community_like_received} per like · +
            {SPARKS_RULES.community_comment} per comment
          </p>
        </div>

        {me ? (
          <Composer
            body={body}
            onChange={setBody}
            onPost={onPost}
            disabled={posting}
          />
        ) : (
          <SignInPrompt onClick={() => router.push("/auth")} />
        )}

        {error && (
          <p className="text-sm text-red-400 mt-3">{error}</p>
        )}

        {feed === null && !error && (
          <div className="text-center py-12">
            <div
              className="text-4xl animate-pulse-slow"
              style={{
                filter: "drop-shadow(0 0 14px rgba(245,194,66,0.45))",
              }}
            >
              ✦
            </div>
          </div>
        )}

        {feed !== null && feed.length === 0 && (
          <div
            className="text-center py-10 mt-4 rounded-2xl"
            style={{
              background: "rgba(255,255,255,0.03)",
              border: "1px solid rgba(255,255,255,0.05)",
            }}
          >
            <p className="text-sm" style={{ color: "#AAA" }}>
              No posts yet — be the first.
            </p>
          </div>
        )}

        {feed && feed.map((row) => (
          <PostCard
            key={row.post.id}
            row={row}
            me={me}
            onReload={reload}
            onError={setError}
            onMessage={(otherId) => handleMessage(otherId)}
          />
        ))}
      </div>
    </div>
  );

  async function handleMessage(otherId: string) {
    if (!me) {
      router.push("/auth");
      return;
    }
    try {
      const supabase = createClient();
      const thread = await ensureThread(supabase, me.id, otherId);
      router.push(`/messages/${thread.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not open chat.");
    }
  }
}

function Composer({
  body,
  onChange,
  onPost,
  disabled,
}: {
  body: string;
  onChange: (v: string) => void;
  onPost: () => void;
  disabled: boolean;
}) {
  return (
    <div
      className="rounded-2xl p-3 mb-5"
      style={{
        background: "rgba(255,255,255,0.04)",
        border: "1px solid rgba(255,255,255,0.06)",
      }}
    >
      <textarea
        value={body}
        onChange={(e) => onChange(e.target.value)}
        placeholder="What's lighting up your week?"
        rows={3}
        className="w-full p-3 rounded-xl text-sm outline-none resize-none"
        style={{
          background: "rgba(255,255,255,0.04)",
          border: "1px solid rgba(255,255,255,0.06)",
          color: "#fff",
          fontFamily: "var(--font-body)",
        }}
      />
      <div className="flex justify-between items-center mt-2 px-1">
        <span
          className="text-[10px] uppercase tracking-wider"
          style={{ color: "#666", fontFamily: "var(--font-mono)" }}
        >
          {body.length}/500
        </span>
        <button
          type="button"
          onClick={onPost}
          disabled={disabled || body.trim().length === 0 || body.length > 500}
          className="text-[12px] uppercase tracking-wider px-4 py-2 rounded-lg cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
          style={{
            background: "linear-gradient(135deg, #A855F7, #EC4899)",
            border: "none",
            color: "#fff",
            fontFamily: "var(--font-mono)",
          }}
        >
          {disabled ? "Posting…" : "Post"}
        </button>
      </div>
    </div>
  );
}

function SignInPrompt({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="w-full text-left rounded-2xl p-4 mb-5 cursor-pointer"
      style={{
        background:
          "linear-gradient(135deg, rgba(168,85,247,0.08), rgba(236,72,153,0.08))",
        border: "1px solid rgba(168,85,247,0.2)",
      }}
    >
      <div className="text-[14px] font-semibold">Sign in to post + earn sparks</div>
      <div className="text-[12px] mt-1" style={{ color: "#AAA" }}>
        Tap to claim a handle. You can browse without one.
      </div>
    </button>
  );
}

function PostCard({
  row,
  me,
  onReload,
  onError,
  onMessage,
}: {
  row: FeedPost;
  me: Profile | null;
  onReload: () => Promise<void>;
  onError: (m: string) => void;
  onMessage: (otherId: string) => void;
}) {
  const router = useRouter();
  const [liked, setLiked] = useState(row.likedByMe);
  const [likeCount, setLikeCount] = useState(row.post.like_count);
  const [showComments, setShowComments] = useState(false);
  const [comments, setComments] = useState<{ comment: PostComment; author: Profile }[] | null>(null);
  const [commentBody, setCommentBody] = useState("");
  const [commenting, setCommenting] = useState(false);

  const boosted = isBoosted(row.author);
  const initials = row.author.display_name
    .split(/\s+/)
    .map((s) => s[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const onLike = async () => {
    if (!me) {
      router.push("/auth");
      return;
    }
    // Optimistic toggle.
    const prevLiked = liked;
    const prevCount = likeCount;
    setLiked(!liked);
    setLikeCount(prevLiked ? prevCount - 1 : prevCount + 1);
    try {
      const supabase = createClient();
      await toggleLike(supabase, {
        postId: row.post.id,
        profileId: me.id,
        currentlyLiked: prevLiked,
      });
    } catch (err) {
      setLiked(prevLiked);
      setLikeCount(prevCount);
      onError(err instanceof Error ? err.message : "Like failed.");
    }
  };

  const openComments = async () => {
    setShowComments((v) => !v);
    if (!comments) {
      try {
        const supabase = createClient();
        const rows = await loadComments(supabase, row.post.id);
        setComments(rows);
      } catch (err) {
        onError(err instanceof Error ? err.message : "Could not load comments.");
      }
    }
  };

  const onComment = async () => {
    if (!me || !commentBody.trim() || commenting) return;
    setCommenting(true);
    try {
      const supabase = createClient();
      await postComment(supabase, {
        postId: row.post.id,
        authorId: me.id,
        body: commentBody.trim(),
      });
      setCommentBody("");
      const rows = await loadComments(supabase, row.post.id);
      setComments(rows);
      // bump the displayed count
      row.post.comment_count = rows.length;
      await onReload();
    } catch (err) {
      onError(err instanceof Error ? err.message : "Could not comment.");
    } finally {
      setCommenting(false);
    }
  };

  const timeAgo = relativeTime(row.post.created_at);

  return (
    <article
      className="rounded-2xl p-4 mb-3"
      style={{
        background: "rgba(255,255,255,0.04)",
        border: "1px solid rgba(255,255,255,0.06)",
        animation: "slideUp 0.35s ease-out",
      }}
    >
      <header className="flex items-center gap-3 mb-3">
        <button
          type="button"
          onClick={() => router.push(`/profile/${row.author.handle}`)}
          className="flex items-center justify-center text-xs font-bold cursor-pointer flex-shrink-0"
          style={{
            width: 38,
            height: 38,
            borderRadius: "50%",
            background: row.author.avatar_url
              ? `center/cover no-repeat url(${row.author.avatar_url})`
              : "linear-gradient(135deg, #A855F7, #EC4899)",
            border: boosted
              ? "1.5px solid rgba(245,194,66,0.8)"
              : "1.5px solid rgba(255,255,255,0.12)",
            color: "#fff",
          }}
        >
          {!row.author.avatar_url && initials}
        </button>
        <div className="flex-1 min-w-0">
          <button
            type="button"
            onClick={() => router.push(`/profile/${row.author.handle}`)}
            className="text-[14px] font-semibold truncate bg-transparent border-0 cursor-pointer p-0 text-left"
          >
            {row.author.display_name}
          </button>
          <div
            className="text-[11px] truncate"
            style={{ color: "#888", fontFamily: "var(--font-mono)" }}
          >
            @{row.author.handle} · {timeAgo}
          </div>
        </div>
        {me && me.id !== row.author.id && (
          <button
            type="button"
            onClick={() => onMessage(row.author.id)}
            className="text-[10px] uppercase tracking-wider px-2.5 py-1 rounded-lg cursor-pointer flex-shrink-0"
            style={{
              background: "rgba(255,255,255,0.06)",
              border: "1px solid rgba(255,255,255,0.1)",
              color: "#CCC",
              fontFamily: "var(--font-mono)",
            }}
          >
            Message
          </button>
        )}
      </header>

      <p
        className="text-[14px] leading-relaxed whitespace-pre-wrap"
        style={{ color: "#DDD" }}
      >
        {row.post.body}
      </p>

      <div className="flex items-center gap-3 mt-3">
        <button
          type="button"
          onClick={onLike}
          className="flex items-center gap-1.5 cursor-pointer bg-transparent border-0 p-0"
        >
          <span
            className="text-[16px]"
            style={{
              color: liked ? "#EC4899" : "#666",
              transform: liked ? "scale(1.08)" : "none",
              transition: "transform 0.15s ease",
            }}
          >
            {liked ? "♥" : "♡"}
          </span>
          <span
            className="text-[12px]"
            style={{
              color: liked ? "#EC4899" : "#888",
              fontFamily: "var(--font-mono)",
            }}
          >
            {likeCount}
          </span>
        </button>
        <button
          type="button"
          onClick={openComments}
          className="flex items-center gap-1.5 cursor-pointer bg-transparent border-0 p-0"
        >
          <span className="text-[14px]" style={{ color: "#666" }}>💬</span>
          <span
            className="text-[12px]"
            style={{ color: "#888", fontFamily: "var(--font-mono)" }}
          >
            {row.post.comment_count}
          </span>
        </button>
      </div>

      {showComments && (
        <div
          className="mt-3 pt-3"
          style={{ borderTop: "1px solid rgba(255,255,255,0.06)" }}
        >
          {comments === null ? (
            <p className="text-[12px]" style={{ color: "#666" }}>
              Loading…
            </p>
          ) : (
            <>
              {comments.length === 0 && (
                <p className="text-[12px]" style={{ color: "#666" }}>
                  No comments yet.
                </p>
              )}
              <ul className="space-y-2">
                {comments.map((c) => (
                  <li key={c.comment.id} className="flex gap-2.5">
                    <button
                      type="button"
                      onClick={() => router.push(`/profile/${c.author.handle}`)}
                      className="flex items-center justify-center text-[10px] font-bold cursor-pointer flex-shrink-0"
                      style={{
                        width: 26,
                        height: 26,
                        borderRadius: "50%",
                        background: "linear-gradient(135deg, #A855F7, #EC4899)",
                        color: "#fff",
                      }}
                    >
                      {c.author.display_name.split(/\s+/).map((s) => s[0]).join("").slice(0, 2).toUpperCase()}
                    </button>
                    <div className="flex-1">
                      <div className="text-[12px]">
                        <span style={{ color: "#F0C97A" }}>@{c.author.handle}</span>
                        <span style={{ color: "#666", marginLeft: 6, fontFamily: "var(--font-mono)" }}>
                          {relativeTime(c.comment.created_at)}
                        </span>
                      </div>
                      <p className="text-[13px] mt-0.5 whitespace-pre-wrap" style={{ color: "#DDD" }}>
                        {c.comment.body}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
              {me && (
                <div className="mt-3 flex items-end gap-2">
                  <textarea
                    value={commentBody}
                    onChange={(e) => setCommentBody(e.target.value)}
                    placeholder="Add a comment…"
                    rows={1}
                    className="flex-1 px-3 py-2 rounded-lg text-[13px] outline-none resize-none"
                    style={{
                      background: "rgba(255,255,255,0.04)",
                      border: "1px solid rgba(255,255,255,0.06)",
                      color: "#fff",
                      fontFamily: "var(--font-body)",
                    }}
                  />
                  <button
                    type="button"
                    onClick={onComment}
                    disabled={commenting || !commentBody.trim()}
                    className="text-[11px] uppercase tracking-wider px-3 py-2 rounded-lg cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                    style={{
                      background: "linear-gradient(135deg, #A855F7, #EC4899)",
                      border: "none",
                      color: "#fff",
                      fontFamily: "var(--font-mono)",
                    }}
                  >
                    {commenting ? "…" : "Send"}
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      )}
    </article>
  );
}

function relativeTime(iso: string): string {
  const t = new Date(iso).getTime();
  const diff = Date.now() - t;
  const s = Math.floor(diff / 1000);
  if (s < 60) return "just now";
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h`;
  const d = Math.floor(h / 24);
  if (d < 7) return `${d}d`;
  return new Date(iso).toLocaleDateString();
}
