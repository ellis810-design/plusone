"use client";

// Day 8-9: DM thread list. Each row is "you ↔ someone" with the last
// message preview + a timestamp. Tap to open the thread.

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { loadThreads, type ThreadRow } from "@/lib/data/dm";
import { isBoosted, type Profile } from "@/lib/types";

const PREVIEW_BYPASS = process.env.NEXT_PUBLIC_PREVIEW_BYPASS === "1";
const PREVIEW_HANDLE = process.env.NEXT_PUBLIC_PREVIEW_HANDLE ?? "";

export default function MessagesPage() {
  const router = useRouter();
  const [me, setMe] = useState<Profile | null>(null);
  const [threads, setThreads] = useState<ThreadRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);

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
        if (!mine) {
          setThreads([]);
          return;
        }
        const rows = await loadThreads(supabase, mine.id);
        if (!cancelled) setThreads(rows);
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Could not load.");
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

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
        <div className="flex items-center gap-3 mb-6">
          <button
            onClick={() => router.push("/")}
            aria-label="Back"
            className="flex items-center justify-center cursor-pointer"
            style={{
              background: "rgba(255,255,255,0.06)",
              border: "none",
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
            Direct
          </h1>
        </div>

        {error && <p className="text-sm text-red-400">{error}</p>}

        {!me && (
          <div
            className="text-center py-10 rounded-2xl"
            style={{
              background: "rgba(255,255,255,0.03)",
              border: "1px solid rgba(255,255,255,0.05)",
            }}
          >
            <p className="text-sm" style={{ color: "#AAA" }}>
              Sign in to send + receive direct messages.
            </p>
          </div>
        )}

        {me && threads === null && (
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

        {me && threads !== null && threads.length === 0 && (
          <div
            className="text-center py-10 rounded-2xl"
            style={{
              background: "rgba(255,255,255,0.03)",
              border: "1px solid rgba(255,255,255,0.05)",
            }}
          >
            <p className="text-sm" style={{ color: "#AAA" }}>
              No conversations yet.
            </p>
            <p className="text-[12px] mt-1" style={{ color: "#666" }}>
              Open someone&apos;s profile and tap Message to start.
            </p>
          </div>
        )}

        {me && threads && threads.map((row) => (
          <ThreadRowCard
            key={row.thread.id}
            row={row}
            myId={me.id}
            onClick={() => router.push(`/messages/${row.thread.id}`)}
          />
        ))}
      </div>
    </div>
  );
}

function ThreadRowCard({
  row,
  myId,
  onClick,
}: {
  row: ThreadRow;
  myId: string;
  onClick: () => void;
}) {
  const boosted = isBoosted(row.other);
  const initials = row.other.display_name
    .split(/\s+/)
    .map((s) => s[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
  const last = row.lastMessage;
  const preview = last
    ? (last.sender_id === myId ? "You: " : "") + last.body
    : "Tap to start the conversation";
  return (
    <button
      type="button"
      onClick={onClick}
      className="w-full flex items-center gap-3 px-3 py-3 rounded-2xl mb-2 cursor-pointer text-left"
      style={{
        background: "rgba(255,255,255,0.04)",
        border: "1px solid rgba(255,255,255,0.06)",
      }}
    >
      <div
        className="flex items-center justify-center text-sm font-bold flex-shrink-0"
        style={{
          width: 46,
          height: 46,
          borderRadius: "50%",
          background: row.other.avatar_url
            ? `center/cover no-repeat url(${row.other.avatar_url})`
            : "linear-gradient(135deg, #A855F7, #EC4899)",
          border: boosted
            ? "1.5px solid rgba(245,194,66,0.8)"
            : "1.5px solid rgba(255,255,255,0.12)",
          color: "#fff",
        }}
      >
        {!row.other.avatar_url && initials}
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[14px] font-semibold truncate">
            {row.other.display_name}
          </span>
          {last && (
            <span
              className="text-[10px] flex-shrink-0"
              style={{ color: "#666", fontFamily: "var(--font-mono)" }}
            >
              {relativeTime(last.created_at)}
            </span>
          )}
        </div>
        <p
          className="text-[12px] mt-0.5 truncate"
          style={{ color: "#888" }}
        >
          {preview}
        </p>
      </div>
    </button>
  );
}

function relativeTime(iso: string): string {
  const t = new Date(iso).getTime();
  const diff = Date.now() - t;
  const s = Math.floor(diff / 1000);
  if (s < 60) return "now";
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h`;
  const d = Math.floor(h / 24);
  if (d < 7) return `${d}d`;
  return new Date(iso).toLocaleDateString();
}
