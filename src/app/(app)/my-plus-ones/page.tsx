"use client";

// Day 6 rebuild: invitee-side list view. Shows every invite where I'm
// the invitee — bucketed into Pending (offered/requested), Confirmed
// (accepted), and Past (attended/reviewed). Tapping a row drops you on
// /event/[id] where the actions live.

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { CATEGORIES, GRADIENT_THEMES } from "@/lib/constants";
import { BADGE_COLORS, BADGE_GLYPHS } from "@/components/sparks/physics";
import {
  bucketize,
  loadMyPlusOnes,
  type PlusOneListItem,
  type PlusOneTab,
} from "@/lib/data/my-plus-ones";

const PREVIEW_BYPASS = process.env.NEXT_PUBLIC_PREVIEW_BYPASS === "1";
const PREVIEW_HANDLE = process.env.NEXT_PUBLIC_PREVIEW_HANDLE ?? "";

const TABS: { id: PlusOneTab; label: string; empty: string }[] = [
  { id: "pending", label: "Pending", empty: "No invites waiting on you." },
  { id: "confirmed", label: "Confirmed", empty: "Nothing accepted yet." },
  { id: "past", label: "Past", empty: "Your attended +1s land here." },
];

export default function MyPlusOnesPage() {
  const router = useRouter();
  const [items, setItems] = useState<PlusOneListItem[] | null>(null);
  const [tab, setTab] = useState<PlusOneTab>("pending");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const supabase = createClient();
        const {
          data: { user },
        } = await supabase.auth.getUser();
        let userId: string | null = user?.id ?? null;
        if (!userId && PREVIEW_BYPASS && PREVIEW_HANDLE) {
          const { data: prof } = await supabase
            .from("profiles")
            .select("id")
            .eq("handle", PREVIEW_HANDLE)
            .maybeSingle<{ id: string }>();
          userId = prof?.id ?? null;
        }
        if (!userId) {
          if (!cancelled) setItems([]);
          return;
        }
        const rows = await loadMyPlusOnes(supabase, userId);
        if (!cancelled) setItems(rows);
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

  const buckets = useMemo(() => (items ? bucketize(items) : null), [items]);

  return (
    <div className="min-h-screen px-5 pt-12 pb-24 relative">
      <div
        aria-hidden
        className="fixed inset-0 pointer-events-none"
        style={{
          background:
            "radial-gradient(ellipse at top, rgba(10,10,15,0.55), rgba(10,10,15,0.85) 70%)",
          zIndex: 0,
        }}
      />
      <div className="relative" style={{ zIndex: 1 }}>
        <div className="flex items-center gap-3 mb-6">
          <button
            onClick={() => router.push("/")}
            aria-label="Back"
            className="glass-subtle press flex items-center justify-center cursor-pointer"
            style={{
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
            Your +1s
          </h1>
        </div>

        {/* Tabs */}
        <div className="glass-subtle flex gap-1 rounded-2xl p-1 mb-6">
          {TABS.map((t) => {
            const active = tab === t.id;
            const count = buckets ? buckets[t.id].length : 0;
            return (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className="press flex-1 py-2.5 rounded-xl text-[13px] font-semibold cursor-pointer transition-all duration-300"
                style={{
                  background: active
                    ? "linear-gradient(180deg, rgba(168,85,247,0.28), rgba(168,85,247,0.16))"
                    : "transparent",
                  border: active
                    ? "1px solid rgba(168,85,247,0.3)"
                    : "1px solid transparent",
                  boxShadow: active
                    ? "inset 0 1px 0 rgba(255,255,255,0.12), 0 2px 10px rgba(168,85,247,0.2)"
                    : "none",
                  color: active ? "#D8B4FE" : "#666",
                  fontFamily: "var(--font-body)",
                }}
              >
                {t.label}{" "}
                {count > 0 && (
                  <span
                    className="text-[10px] ml-1 px-1.5 py-0.5 rounded-md"
                    style={{
                      color: active ? "#fff" : "#888",
                      background: active
                        ? "rgba(168,85,247,0.4)"
                        : "rgba(255,255,255,0.06)",
                    }}
                  >
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {error && (
          <p className="text-sm text-red-400">{error}</p>
        )}

        {!buckets && !error && (
          <div className="space-y-3">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="skeleton w-full rounded-2xl"
                style={{ height: 130, animationDelay: `${i * 0.12}s` }}
              />
            ))}
          </div>
        )}

        {buckets && buckets[tab].length === 0 && (
          <div className="glass-subtle text-center py-10 rounded-2xl">
            <p className="text-sm" style={{ color: "#888" }}>
              {TABS.find((t) => t.id === tab)?.empty}
            </p>
          </div>
        )}

        {buckets &&
          buckets[tab].map((row) => (
            <PlusOneCard
              key={row.invite.id}
              row={row}
              onClick={() => router.push(`/event/${row.event.id}`)}
            />
          ))}
      </div>
    </div>
  );
}

function PlusOneCard({
  row,
  onClick,
}: {
  row: PlusOneListItem;
  onClick: () => void;
}) {
  const gradient = GRADIENT_THEMES[row.event.gradient_index] ?? GRADIENT_THEMES[1];
  const cat = CATEGORIES.find((c) => c.id === row.event.category);
  const evtDate = new Date(row.event.event_date);
  const dateText = evtDate.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
  const endorsements: (keyof typeof BADGE_COLORS)[] = [];
  if (row.review?.gave_graces) endorsements.push("graces");
  if (row.review?.gave_aura) endorsements.push("aura");
  if (row.review?.gave_echoes) endorsements.push("echoes");
  const statusLabel: Record<string, { text: string; color: string; bg: string }> = {
    offered:   { text: "Offered to you", color: "#F0C97A", bg: "rgba(245,194,66,0.1)" },
    requested: { text: "Request sent",   color: "#A855F7", bg: "rgba(168,85,247,0.1)" },
    accepted:  { text: "Confirmed",      color: "#34D399", bg: "rgba(16,185,129,0.1)" },
    attended:  { text: "Attended",       color: "#F0C97A", bg: "rgba(245,194,66,0.08)" },
    reviewed:  { text: `+${reviewTotal(row)} sparks`, color: "#F5C242", bg: "rgba(245,194,66,0.12)" },
    declined:  { text: "Declined",       color: "#888",    bg: "rgba(255,255,255,0.04)" },
    cancelled: { text: "Cancelled",      color: "#888",    bg: "rgba(255,255,255,0.04)" },
  };
  const status = statusLabel[row.invite.status] ?? statusLabel.offered;

  return (
    <button
      type="button"
      onClick={onClick}
      className="press lift w-full text-left rounded-3xl overflow-hidden mb-3 cursor-pointer"
      style={{
        border: "1px solid rgba(255,255,255,0.08)",
        background: "rgba(255,255,255,0.02)",
        animation: "slideUp 0.4s cubic-bezier(0.22, 1, 0.36, 1)",
        boxShadow:
          "inset 0 1px 0 rgba(255,255,255,0.08), 0 8px 28px rgba(0,0,0,0.35)",
      }}
    >
      <div className="relative overflow-hidden p-4" style={{ background: gradient }}>
        <div
          className="absolute"
          style={{
            top: -16,
            right: -16,
            width: 80,
            height: 80,
            borderRadius: "50%",
            background: "rgba(255,255,255,0.1)",
          }}
        />
        <div className="relative z-[1] flex items-center justify-between">
          <span
            className="text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full"
            style={{ background: "rgba(0,0,0,0.3)" }}
          >
            {cat?.emoji} {cat?.label}
          </span>
          <span
            className="text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full"
            style={{
              color: status.color,
              background: status.bg,
              fontFamily: "var(--font-mono)",
            }}
          >
            {status.text}
          </span>
        </div>
        <h3
          className="relative z-[1] mt-2 text-[17px] leading-tight"
          style={{ fontFamily: "var(--font-display)", fontWeight: 700 }}
        >
          {row.event.title}
        </h3>
        <div className="relative z-[1] text-[12px] mt-1 opacity-90">
          📅 {dateText}
          {row.event.event_time ? ` · 🕐 ${row.event.event_time}` : ""}
        </div>
      </div>
      <div
        className="px-4 py-3 flex items-center justify-between gap-2"
        style={{
          background: "rgba(18,18,28,0.7)",
          backdropFilter: "blur(24px) saturate(160%)",
          WebkitBackdropFilter: "blur(24px) saturate(160%)",
          borderTop: "1px solid rgba(255,255,255,0.07)",
        }}
      >
        <div className="text-[12px]" style={{ color: "#AAA" }}>
          Host:{" "}
          <span style={{ color: "#F0C97A" }}>{row.host.display_name}</span>
        </div>
        {endorsements.length > 0 && (
          <div className="flex gap-1">
            {endorsements.map((id) => (
              <span
                key={id}
                className="text-[10px] uppercase tracking-wider px-1.5 py-0.5 rounded"
                style={{
                  color: BADGE_COLORS[id],
                  background: `${BADGE_COLORS[id]}10`,
                  border: `1px solid ${BADGE_COLORS[id]}55`,
                  fontFamily: "var(--font-mono)",
                }}
              >
                {BADGE_GLYPHS[id]}
              </span>
            ))}
          </div>
        )}
      </div>
    </button>
  );
}

function reviewTotal(row: PlusOneListItem): number {
  if (!row.review) return 0;
  const bonus =
    (row.review.gave_graces ? 25 : 0) +
    (row.review.gave_aura ? 25 : 0) +
    (row.review.gave_echoes ? 25 : 0);
  return row.review.sparks_awarded + bonus + 50; // includes attendance
}
