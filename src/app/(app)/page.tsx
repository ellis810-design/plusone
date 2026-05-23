"use client";

// Day 7: discoverable feed. Replaces the Stage stub on `/`. Shows
// every profile currently looking for a +1, with their event card
// and a CTA to view the event. A search bar above lets you find
// any profile by handle or display name.

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { CATEGORIES, GRADIENT_THEMES } from "@/lib/constants";
import { isBoosted, type Profile, type PlusOneEvent } from "@/lib/types";
import {
  loadLookingFeed,
  searchProfiles,
  type FeedRow,
} from "@/lib/data/feed";

export default function FeedPage() {
  const router = useRouter();
  const [rows, setRows] = useState<FeedRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Profile[]>([]);
  const [searching, setSearching] = useState(false);
  const debounceRef = useRef<number | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const supabase = createClient();
        const data = await loadLookingFeed(supabase);
        if (!cancelled) setRows(data);
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Could not load feed.");
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (debounceRef.current) window.clearTimeout(debounceRef.current);
    if (query.trim().length < 1) {
      setResults([]);
      return;
    }
    setSearching(true);
    debounceRef.current = window.setTimeout(async () => {
      try {
        const supabase = createClient();
        const data = await searchProfiles(supabase, query);
        setResults(data);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Search failed.");
      } finally {
        setSearching(false);
      }
    }, 220);

    return () => {
      if (debounceRef.current) window.clearTimeout(debounceRef.current);
    };
  }, [query]);

  const showSearchResults = query.trim().length > 0;
  const onlyLookingCount = useMemo(() => rows?.length ?? 0, [rows]);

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
        {/* Header */}
        <div className="flex justify-between items-start mb-5">
          <div>
            <h1
              className="text-[32px] font-extrabold leading-none"
              style={{
                fontFamily: "var(--font-display)",
                background: "linear-gradient(135deg, #A855F7, #EC4899, #F5C242)",
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
              }}
            >
              +1
            </h1>
            <p
              className="text-[12px] mt-1"
              style={{ color: "#888", fontFamily: "var(--font-mono)" }}
            >
              light up the room
            </p>
          </div>
          <button
            onClick={() => router.push("/profile")}
            aria-label="Your profile"
            className="flex items-center justify-center text-xs font-bold cursor-pointer"
            style={{
              width: 40,
              height: 40,
              borderRadius: "50%",
              background: "linear-gradient(135deg, #A855F7, #EC4899)",
              color: "#fff",
            }}
          >
            ME
          </button>
        </div>

        {/* Search */}
        <div className="relative mb-5">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by handle or name…"
            className="w-full pl-10 pr-4 py-3.5 rounded-2xl text-sm outline-none"
            style={{
              background: "rgba(255,255,255,0.06)",
              border: "1px solid rgba(255,255,255,0.08)",
              color: "#fff",
            }}
            onFocus={(e) =>
              (e.target.style.borderColor = "rgba(168,85,247,0.4)")
            }
            onBlur={(e) =>
              (e.target.style.borderColor = "rgba(255,255,255,0.08)")
            }
          />
          <span
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[15px]"
            style={{ color: "#666" }}
          >
            🔍
          </span>
          {searching && (
            <span
              className="absolute right-4 top-1/2 -translate-y-1/2 text-[12px]"
              style={{ color: "#666" }}
            >
              …
            </span>
          )}
        </div>

        {showSearchResults ? (
          <SearchResults
            results={results}
            onPick={(p) => router.push(`/profile/${p.handle}`)}
          />
        ) : (
          <>
            <div
              className="mb-4 px-4 py-3 rounded-2xl"
              style={{
                background:
                  "linear-gradient(135deg, rgba(245,194,66,0.08), rgba(236,72,153,0.08))",
                border: "1px solid rgba(245,194,66,0.18)",
              }}
            >
              <div
                className="text-[12px] uppercase tracking-[2px]"
                style={{ color: "#F0C97A", fontFamily: "var(--font-mono)" }}
              >
                ✦ {onlyLookingCount} room
                {onlyLookingCount === 1 ? "" : "s"} lighting up
              </div>
              <p className="text-[13px] mt-1" style={{ color: "#CCC" }}>
                Someone&apos;s looking for a +1 right now. Tap to see what
                room they&apos;re going to.
              </p>
            </div>

            {error && <p className="text-sm text-red-400">{error}</p>}

            {rows === null && !error && (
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

            {rows !== null && rows.length === 0 && (
              <div
                className="text-center py-10 rounded-2xl"
                style={{
                  background: "rgba(255,255,255,0.03)",
                  border: "1px solid rgba(255,255,255,0.05)",
                }}
              >
                <p className="text-sm" style={{ color: "#AAA" }}>
                  No one&apos;s looking right now.
                </p>
                <p className="text-[12px] mt-1" style={{ color: "#666" }}>
                  Be the first — post a +1 from the create button below.
                </p>
              </div>
            )}

            {rows && rows.map((row) => (
              <FeedCard
                key={row.profile.id}
                row={row}
                onClick={() => router.push(`/event/${row.event.id}`)}
                onHostClick={() => router.push(`/profile/${row.profile.handle}`)}
              />
            ))}
          </>
        )}
      </div>
    </div>
  );
}

function SearchResults({
  results,
  onPick,
}: {
  results: Profile[];
  onPick: (p: Profile) => void;
}) {
  if (results.length === 0) {
    return (
      <p className="text-[13px] mt-4" style={{ color: "#666" }}>
        No matches. Try a shorter query.
      </p>
    );
  }
  return (
    <ul className="space-y-2">
      {results.map((p) => {
        const boosted = isBoosted(p);
        const initials = p.display_name
          .split(/\s+/)
          .map((s) => s[0])
          .join("")
          .slice(0, 2)
          .toUpperCase();
        return (
          <li key={p.id}>
            <button
              type="button"
              onClick={() => onPick(p)}
              className="w-full flex items-center gap-3 px-3 py-3 rounded-xl cursor-pointer text-left"
              style={{
                background: "rgba(255,255,255,0.04)",
                border: "1px solid rgba(255,255,255,0.06)",
              }}
            >
              <div
                className="flex items-center justify-center text-sm font-bold flex-shrink-0"
                style={{
                  width: 42,
                  height: 42,
                  borderRadius: "50%",
                  background: p.avatar_url
                    ? `center/cover no-repeat url(${p.avatar_url})`
                    : "linear-gradient(135deg, #A855F7, #EC4899)",
                  border: boosted
                    ? "1.5px solid rgba(245,194,66,0.8)"
                    : "1.5px solid rgba(255,255,255,0.12)",
                }}
              >
                {!p.avatar_url && initials}
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-[14px] font-semibold truncate">
                  {p.display_name}
                  {p.is_looking && (
                    <span
                      className="ml-2 text-[10px] uppercase tracking-wider px-1.5 py-0.5 rounded"
                      style={{
                        color: "#F5C242",
                        background: "rgba(245,194,66,0.1)",
                        border: "1px solid rgba(245,194,66,0.3)",
                        fontFamily: "var(--font-mono)",
                      }}
                    >
                      Looking
                    </span>
                  )}
                </div>
                <div
                  className="text-[11px] truncate"
                  style={{ color: "#888", fontFamily: "var(--font-mono)" }}
                >
                  @{p.handle} · {p.sparks_total.toLocaleString()} sparks
                  {p.city ? ` · ${p.city}` : ""}
                </div>
              </div>
              <span style={{ color: "#555" }}>→</span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

function FeedCard({
  row,
  onClick,
  onHostClick,
}: {
  row: FeedRow;
  onClick: () => void;
  onHostClick: () => void;
}) {
  const { profile, event } = row;
  const gradient = GRADIENT_THEMES[event.gradient_index] ?? GRADIENT_THEMES[1];
  const cat = CATEGORIES.find((c) => c.id === event.category);
  const boosted = isBoosted(profile);
  const initials = profile.display_name
    .split(/\s+/)
    .map((s) => s[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
  const firstName = profile.display_name.split(/\s+/)[0];
  const evtDate = new Date(event.event_date);
  return (
    <button
      type="button"
      onClick={onClick}
      className="w-full text-left rounded-2xl overflow-hidden mb-4 cursor-pointer relative"
      style={{
        border: boosted
          ? "1px solid rgba(245,194,66,0.4)"
          : "1px solid rgba(255,255,255,0.06)",
        background: "rgba(255,255,255,0.02)",
        animation: "slideUp 0.35s ease-out",
        boxShadow: boosted
          ? "0 8px 36px rgba(245,194,66,0.18)"
          : "0 6px 22px rgba(0,0,0,0.3)",
      }}
    >
      {boosted && (
        <div
          className="absolute top-3 right-3 z-[2] text-[9px] uppercase tracking-[1.5px] px-2 py-0.5 rounded-full"
          style={{
            color: "#F5C242",
            background: "rgba(245,194,66,0.18)",
            border: "1px solid rgba(245,194,66,0.5)",
            fontFamily: "var(--font-mono)",
          }}
        >
          ✦ Boost
        </div>
      )}

      <div className="relative overflow-hidden p-4 pb-12" style={{ background: gradient }}>
        <div
          className="absolute"
          style={{
            top: -20,
            right: -20,
            width: 100,
            height: 100,
            borderRadius: "50%",
            background: "rgba(255,255,255,0.12)",
          }}
        />
        <div className="relative z-[1] flex items-center justify-between">
          <span
            className="text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full"
            style={{ background: "rgba(0,0,0,0.3)" }}
          >
            {cat?.emoji} {cat?.label}
          </span>
        </div>
        <h3
          className="relative z-[1] mt-2 text-[18px] leading-tight"
          style={{ fontFamily: "var(--font-display)", fontWeight: 700 }}
        >
          {event.title}
        </h3>
        <div className="relative z-[1] text-[12px] mt-1 opacity-90">
          📅{" "}
          {evtDate.toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
            year: "numeric",
          })}
          {event.event_time ? ` · 🕐 ${event.event_time}` : ""}
        </div>
      </div>

      <div
        className="px-4 py-3 flex items-center gap-3"
        style={{ background: "rgba(20,20,30,0.95)" }}
      >
        {/* Avatar + name row routes to the host profile, separate from
            the surrounding card click which goes to the event. */}
        <span
          role="button"
          aria-label={`View ${firstName}'s profile`}
          onClick={(e) => {
            e.stopPropagation();
            onHostClick();
          }}
          className="flex items-center gap-3 flex-1 min-w-0 cursor-pointer"
        >
          <span
            className="flex items-center justify-center text-xs font-bold flex-shrink-0"
            style={{
              width: 36,
              height: 36,
              borderRadius: "50%",
              background: profile.avatar_url
                ? `center/cover no-repeat url(${profile.avatar_url})`
                : "linear-gradient(135deg, #A855F7, #EC4899)",
              border: boosted
                ? "1.5px solid rgba(245,194,66,0.8)"
                : "1.5px solid rgba(255,255,255,0.12)",
              marginTop: -28,
            }}
          >
            {!profile.avatar_url && initials}
          </span>
          <span className="flex-1 min-w-0">
            <span className="block text-[14px] font-semibold truncate">
              <span style={{ color: "#F0C97A" }}>{firstName}</span>{" "}
              <span style={{ color: "#CCC" }}>is looking for a +1</span>
            </span>
            <span
              className="block text-[11px] mt-0.5 truncate"
              style={{ color: "#888", fontFamily: "var(--font-mono)" }}
            >
              @{profile.handle} · {profile.sparks_total.toLocaleString()} sparks
            </span>
          </span>
        </span>
        <span
          className="text-[11px] uppercase tracking-wider px-2.5 py-1 rounded-lg flex-shrink-0"
          style={{
            color: "#fff",
            background: "linear-gradient(135deg, #A855F7, #EC4899)",
            fontFamily: "var(--font-mono)",
          }}
        >
          See Event
        </span>
      </div>
    </button>
  );
}

export type { PlusOneEvent };
