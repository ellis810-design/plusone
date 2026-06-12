"use client";

// Day 8-9: DM thread view. Loads messages, sticks the composer at the
// bottom, polls every 6s so new messages from the other side appear
// without a full page refresh. Realtime subscription is a Day 13
// polish item — for the MVP this keeps the implementation small and
// works the same way on Capacitor when we wrap it.

import { use, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { loadThread, sendMessage } from "@/lib/data/dm";
import type { DmMessage, Profile } from "@/lib/types";

const PREVIEW_BYPASS = process.env.NEXT_PUBLIC_PREVIEW_BYPASS === "1";
const PREVIEW_HANDLE = process.env.NEXT_PUBLIC_PREVIEW_HANDLE ?? "";
const POLL_MS = 6000;

export default function ThreadPage({
  params,
}: {
  params: Promise<{ threadId: string }>;
}) {
  const { threadId } = use(params);
  const router = useRouter();
  const [me, setMe] = useState<Profile | null>(null);
  const [other, setOther] = useState<Profile | null>(null);
  const [messages, setMessages] = useState<DmMessage[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [body, setBody] = useState("");
  const [sending, setSending] = useState(false);
  const scrollerRef = useRef<HTMLDivElement | null>(null);

  const load = async (mineId: string) => {
    const supabase = createClient();
    const data = await loadThread(supabase, threadId, mineId);
    if (!data) {
      setError("Conversation not found.");
      return;
    }
    setOther(data.other);
    setMessages(data.messages);
  };

  useEffect(() => {
    let cancelled = false;
    let interval: number | null = null;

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
        if (!mine) {
          router.replace("/auth");
          return;
        }
        setMe(mine);
        await load(mine.id);
        interval = window.setInterval(() => {
          if (!cancelled) void load(mine!.id);
        }, POLL_MS);
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Could not load.");
        }
      }
    })();
    return () => {
      cancelled = true;
      if (interval) window.clearInterval(interval);
    };
  }, [threadId, router]);

  useEffect(() => {
    // Stick to the bottom on each batch of messages.
    if (scrollerRef.current) {
      scrollerRef.current.scrollTop = scrollerRef.current.scrollHeight;
    }
  }, [messages]);

  const onSend = async () => {
    if (!me || !body.trim() || sending) return;
    const text = body.trim();
    setSending(true);
    // Optimistic message.
    const optimistic: DmMessage = {
      id: `optimistic-${Date.now()}`,
      thread_id: threadId,
      sender_id: me.id,
      body: text,
      read_at: null,
      created_at: new Date().toISOString(),
    };
    setMessages((prev) => [...(prev ?? []), optimistic]);
    setBody("");
    try {
      const supabase = createClient();
      await sendMessage(supabase, {
        threadId,
        senderId: me.id,
        body: text,
      });
      await load(me.id);
    } catch (err) {
      // Rollback optimistic.
      setMessages((prev) => (prev ?? []).filter((m) => m.id !== optimistic.id));
      setError(err instanceof Error ? err.message : "Couldn't send.");
    } finally {
      setSending(false);
    }
  };

  if (error) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center px-6 text-center">
        <div className="text-4xl mb-3">⚠️</div>
        <p className="text-sm" style={{ color: "#AAA" }}>
          {error}
        </p>
        <button
          onClick={() => router.push("/messages")}
          className="mt-5 px-5 py-2.5 rounded-xl text-sm font-semibold cursor-pointer"
          style={{
            background: "linear-gradient(135deg, #A855F7, #EC4899)",
            border: "none",
            color: "#fff",
          }}
        >
          Back to Direct
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col relative">
      <div
        aria-hidden
        className="fixed inset-0 pointer-events-none"
        style={{
          background:
            "radial-gradient(ellipse at top, rgba(10,10,15,0.55), rgba(10,10,15,0.85) 70%)",
          zIndex: 0,
        }}
      />

      <header
        className="relative px-5 pt-5 pb-3 flex items-center gap-3"
        style={{
          zIndex: 1,
          background: "rgba(12,12,18,0.7)",
          backdropFilter: "blur(28px) saturate(170%)",
          WebkitBackdropFilter: "blur(28px) saturate(170%)",
          borderBottom: "1px solid rgba(255,255,255,0.08)",
          boxShadow: "inset 0 -1px 0 rgba(255,255,255,0.03)",
          paddingTop: "calc(20px + env(safe-area-inset-top, 0px))",
        }}
      >
        <button
          onClick={() => router.push("/messages")}
          aria-label="Back"
          className="glass-subtle press flex items-center justify-center cursor-pointer"
          style={{
            color: "#fff",
            width: 38,
            height: 38,
            borderRadius: "50%",
            fontSize: 16,
          }}
        >
          ←
        </button>
        {other && (
          <button
            type="button"
            onClick={() => router.push(`/profile/${other.handle}`)}
            className="flex items-center gap-2.5 cursor-pointer bg-transparent border-0 p-0 flex-1 min-w-0 text-left"
          >
            <span
              className="flex items-center justify-center text-xs font-bold flex-shrink-0"
              style={{
                width: 36,
                height: 36,
                borderRadius: "50%",
                background: "linear-gradient(135deg, #A855F7, #EC4899)",
                color: "#fff",
              }}
            >
              {other.display_name.split(/\s+/).map((s) => s[0]).join("").slice(0, 2).toUpperCase()}
            </span>
            <span className="min-w-0">
              <span className="block text-[15px] font-semibold truncate">
                {other.display_name}
              </span>
              <span
                className="block text-[11px] truncate"
                style={{ color: "#888", fontFamily: "var(--font-mono)" }}
              >
                @{other.handle}
              </span>
            </span>
          </button>
        )}
      </header>

      <div
        ref={scrollerRef}
        className="relative flex-1 overflow-y-auto px-4 py-4"
        style={{ zIndex: 1 }}
      >
        {messages === null ? (
          <div className="text-center py-10">
            <div
              className="text-3xl animate-pulse-slow"
              style={{
                filter: "drop-shadow(0 0 12px rgba(245,194,66,0.4))",
              }}
            >
              ✦
            </div>
          </div>
        ) : messages.length === 0 ? (
          <p
            className="text-center text-[13px] mt-10"
            style={{ color: "#666" }}
          >
            Say hello — your messages stay between you two.
          </p>
        ) : (
          <ul className="space-y-2">
            {messages.map((m) => {
              const mine = me && m.sender_id === me.id;
              return (
                <li
                  key={m.id}
                  className={`flex ${mine ? "justify-end" : "justify-start"}`}
                >
                  <div
                    className="max-w-[78%] px-3.5 py-2.5 text-[14px] leading-snug whitespace-pre-wrap animate-scale-in"
                    style={{
                      background: mine
                        ? "linear-gradient(135deg, #A855F7, #EC4899)"
                        : "rgba(255,255,255,0.07)",
                      backdropFilter: mine ? undefined : "blur(12px)",
                      WebkitBackdropFilter: mine ? undefined : "blur(12px)",
                      border: mine
                        ? "none"
                        : "1px solid rgba(255,255,255,0.08)",
                      boxShadow: mine
                        ? "inset 0 1px 0 rgba(255,255,255,0.2), 0 3px 12px rgba(168,85,247,0.25)"
                        : "inset 0 1px 0 rgba(255,255,255,0.07)",
                      color: "#fff",
                      borderRadius: mine
                        ? "18px 18px 4px 18px"
                        : "18px 18px 18px 4px",
                    }}
                  >
                    {m.body}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <div
        className="relative px-3 py-3 flex items-end gap-2"
        style={{
          zIndex: 1,
          background: "rgba(12,12,18,0.7)",
          backdropFilter: "blur(28px) saturate(170%)",
          WebkitBackdropFilter: "blur(28px) saturate(170%)",
          borderTop: "1px solid rgba(255,255,255,0.08)",
          paddingBottom: "max(env(safe-area-inset-bottom, 12px), 12px)",
        }}
      >
        <textarea
          value={body}
          onChange={(e) => setBody(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              void onSend();
            }
          }}
          placeholder="Message…"
          rows={1}
          className="glass-input flex-1 px-3.5 py-2.5 rounded-2xl text-[14px] outline-none resize-none"
          style={{
            fontFamily: "var(--font-body)",
            maxHeight: 120,
          }}
        />
        <button
          type="button"
          onClick={onSend}
          disabled={sending || !body.trim()}
          className="btn-gradient press px-4 py-2.5 rounded-2xl cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
          style={{
            fontFamily: "var(--font-mono)",
            fontSize: 12,
            letterSpacing: 1.5,
            textTransform: "uppercase",
          }}
        >
          {sending ? "…" : "Send"}
        </button>
      </div>
    </div>
  );
}
