"use client";

// Debounced handle/display-name search returning a short list of
// candidate profiles. Used in /post (direct invite path) and will be
// reused by /community direct-connect on Day 8-9.

import { useEffect, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { searchInviteeCandidates } from "@/lib/data/post";
import { isBoosted, type Profile } from "@/lib/types";

interface Props {
  excludeUserId: string;
  selected: Profile | null;
  onSelect: (profile: Profile | null) => void;
}

export default function InviteePicker({ excludeUserId, selected, onSelect }: Props) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const debounceRef = useRef<number | null>(null);

  useEffect(() => {
    if (selected) return; // don't search while a selection is locked in
    if (debounceRef.current) window.clearTimeout(debounceRef.current);
    if (query.trim().length < 1) {
      setResults([]);
      return;
    }
    setLoading(true);
    setError(null);
    debounceRef.current = window.setTimeout(async () => {
      try {
        const supabase = createClient();
        const rows = await searchInviteeCandidates(supabase, query, excludeUserId);
        setResults(rows);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Search failed");
      } finally {
        setLoading(false);
      }
    }, 220);

    return () => {
      if (debounceRef.current) window.clearTimeout(debounceRef.current);
    };
  }, [query, excludeUserId, selected]);

  if (selected) {
    return (
      <div className="space-y-2">
        <label
          className="block text-xs uppercase tracking-wider"
          style={{ color: "#888" }}
        >
          Inviting
        </label>
        <ProfileRow profile={selected} onClick={() => onSelect(null)} selected />
        <button
          type="button"
          onClick={() => onSelect(null)}
          className="text-[12px] underline cursor-pointer bg-transparent border-0"
          style={{ color: "#888" }}
        >
          Change pick
        </button>
      </div>
    );
  }

  return (
    <div>
      <label
        className="block text-xs uppercase tracking-wider mb-2"
        style={{ color: "#888" }}
      >
        Search by handle or name
      </label>
      <div className="relative">
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="e.g. lawrencen, maya, devon"
          className="glass-input w-full px-4 py-3.5 rounded-xl text-sm outline-none"
          autoFocus
        />
        <span
          className="absolute right-4 top-1/2 -translate-y-1/2 text-xs"
          style={{ color: "#666" }}
        >
          {loading ? "…" : ""}
        </span>
      </div>

      {error && (
        <p className="text-xs text-red-400 mt-2">{error}</p>
      )}

      {results.length > 0 && (
        <ul className="mt-3 space-y-2">
          {results.map((p) => (
            <li key={p.id}>
              <ProfileRow profile={p} onClick={() => onSelect(p)} />
            </li>
          ))}
        </ul>
      )}

      {!loading && query.trim().length > 0 && results.length === 0 && !error && (
        <p className="text-[12px] mt-3" style={{ color: "#666" }}>
          No one matches that. Try a shorter query.
        </p>
      )}
    </div>
  );
}

function ProfileRow({
  profile,
  onClick,
  selected,
}: {
  profile: Profile;
  onClick: () => void;
  selected?: boolean;
}) {
  const boosted = isBoosted(profile);
  return (
    <button
      type="button"
      onClick={onClick}
      className="press w-full flex items-center gap-3 px-3 py-2.5 rounded-xl cursor-pointer text-left transition-colors duration-150"
      style={{
        background: selected
          ? "rgba(245,194,66,0.08)"
          : "rgba(255,255,255,0.04)",
        backdropFilter: "blur(12px)",
        WebkitBackdropFilter: "blur(12px)",
        border: selected
          ? "1px solid rgba(245,194,66,0.4)"
          : "1px solid rgba(255,255,255,0.07)",
        boxShadow: selected
          ? "inset 0 1px 0 rgba(255,255,255,0.1), 0 0 20px rgba(245,194,66,0.12)"
          : "inset 0 1px 0 rgba(255,255,255,0.06)",
      }}
    >
      <div
        className="flex items-center justify-center text-sm font-bold flex-shrink-0"
        style={{
          width: 40,
          height: 40,
          borderRadius: "50%",
          background: profile.avatar_url
            ? `center/cover no-repeat url(${profile.avatar_url})`
            : "linear-gradient(135deg, #A855F7, #EC4899)",
          border: boosted
            ? "1.5px solid rgba(245,194,66,0.8)"
            : "1.5px solid rgba(255,255,255,0.12)",
        }}
      >
        {!profile.avatar_url &&
          profile.display_name
            .split(" ")
            .map((p) => p[0])
            .join("")
            .slice(0, 2)
            .toUpperCase()}
      </div>
      <div className="flex-1 min-w-0">
        <div className="text-[14px] font-semibold truncate">
          {profile.display_name}
        </div>
        <div
          className="text-[11px] truncate"
          style={{ color: "#888", fontFamily: "var(--font-mono)" }}
        >
          @{profile.handle} · {profile.sparks_total.toLocaleString()} sparks
        </div>
      </div>
      {boosted && (
        <span
          className="text-[9px] uppercase tracking-[1.5px] px-1.5 py-0.5 rounded"
          style={{
            color: "#F5C242",
            border: "1px solid rgba(245,194,66,0.4)",
            fontFamily: "var(--font-mono)",
          }}
        >
          ✦ Boost
        </span>
      )}
    </button>
  );
}
