"use client";

import { useRouter } from "next/navigation";
import type { Profile } from "@/lib/types";
import { isBoosted } from "@/lib/types";

interface ProfileHeroProps {
  profile: Profile;
  stats: { hosted: number; attended: number };
  isOwner?: boolean;
}

function initialsFor(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export default function ProfileHero({
  profile,
  stats,
  isOwner = true,
}: ProfileHeroProps) {
  const router = useRouter();
  const boosted = isBoosted(profile);
  const initials = initialsFor(profile.display_name || profile.handle);

  // Day-6 spillover: if you land on someone else's profile and they're
  // looking, jump straight to the event detail where the Request to
  // be +1 button lives. Keeps the looking surface unambiguous.
  const onRequestClick = () => {
    if (!profile.looking_event_id) return;
    router.push(`/event/${profile.looking_event_id}`);
  };

  return (
    <header className="px-6 pt-14 pb-4">
      <div className="flex items-center gap-4">
        <div
          className="flex items-center justify-center text-2xl font-bold flex-shrink-0"
          style={{
            width: 72,
            height: 72,
            borderRadius: "50%",
            background: profile.avatar_url
              ? `center/cover no-repeat url(${profile.avatar_url})`
              : "linear-gradient(135deg, #A855F7, #EC4899)",
            border: boosted
              ? "2px solid rgba(245,194,66,0.85)"
              : "2px solid rgba(255,255,255,0.18)",
            boxShadow: boosted ? "0 0 24px rgba(245,194,66,0.55)" : "none",
          }}
        >
          {!profile.avatar_url && initials}
        </div>
        <div className="flex-1 min-w-0">
          <h1
            className="text-[24px] font-extrabold leading-tight truncate"
            style={{ fontFamily: "var(--font-display)" }}
          >
            {profile.display_name}
          </h1>
          <div
            className="text-[13px] mt-0.5 truncate"
            style={{ color: "#888", fontFamily: "var(--font-mono)" }}
          >
            @{profile.handle}
            {profile.city ? ` · ${profile.city}` : ""}
          </div>
          {boosted && (
            <span
              className="inline-block mt-2 text-[10px] uppercase tracking-[2px] px-2.5 py-1 rounded-full"
              style={{
                color: "#F5C242",
                background: "rgba(245,194,66,0.1)",
                border: "1px solid rgba(245,194,66,0.4)",
                fontFamily: "var(--font-mono)",
              }}
            >
              ✦ Boosted
            </span>
          )}
        </div>
      </div>

      <div className="flex gap-6 mt-6">
        <Stat value={profile.sparks_total} label="Sparks" accent="#F5C242" />
        <Stat value={stats.hosted} label="Hosted" />
        <Stat value={stats.attended} label="+1s" />
      </div>

      {!isOwner && profile.is_looking && profile.looking_event_id && (
        <button
          type="button"
          onClick={onRequestClick}
          className="w-full mt-5 py-3 rounded-xl text-sm font-bold cursor-pointer"
          style={{
            background: "linear-gradient(135deg, #A855F7, #EC4899)",
            border: "none",
            color: "#fff",
            boxShadow: "0 6px 22px rgba(168,85,247,0.4)",
            fontFamily: "var(--font-body)",
          }}
        >
          ✦ {profile.display_name.split(/\s+/)[0]} is looking — Request to be their +1
        </button>
      )}
    </header>
  );
}

function Stat({
  value,
  label,
  accent,
}: {
  value: number;
  label: string;
  accent?: string;
}) {
  return (
    <div>
      <div
        className="text-[20px] font-bold leading-none"
        style={{
          color: accent || "#fff",
          textShadow: accent ? `0 0 14px ${accent}55` : "none",
        }}
      >
        {value.toLocaleString()}
      </div>
      <div
        className="text-[10px] uppercase tracking-[2px] mt-1"
        style={{ color: "#888", fontFamily: "var(--font-mono)" }}
      >
        {label}
      </div>
    </div>
  );
}
