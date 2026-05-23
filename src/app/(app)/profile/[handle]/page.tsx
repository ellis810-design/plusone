"use client";

// Day 7: public profile route. Anyone (anon or authenticated) can view
// a user's profile by handle. Reuses every Day-4 section component —
// just passes `isOwner={false}` to ProfileHero so the looking-CTA
// renders and the Settings/Sign-out section is suppressed.

import { use, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import ProfilePhysics from "@/components/sparks/ProfilePhysics";
import ProfileHero from "@/components/profile/ProfileHero";
import ProfileBio from "@/components/profile/ProfileBio";
import ProfileSparksSection from "@/components/profile/ProfileSparksSection";
import ProfileBadgesSection from "@/components/profile/ProfileBadgesSection";
import ProfileRecentInvites from "@/components/profile/ProfileRecentInvites";
import { isBoosted } from "@/lib/types";
import { loadProfileBundle, type ProfileBundle } from "@/lib/data/profile";

type ViewState =
  | { kind: "loading" }
  | { kind: "not_found" }
  | { kind: "error"; message: string }
  | { kind: "ready"; data: ProfileBundle; isOwner: boolean };

export default function PublicProfilePage({
  params,
}: {
  params: Promise<{ handle: string }>;
}) {
  const { handle } = use(params);
  const router = useRouter();
  const [state, setState] = useState<ViewState>({ kind: "loading" });

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const supabase = createClient();
        const bundle = await loadProfileBundle(supabase, { handle });
        if (cancelled) return;
        if (!bundle) {
          setState({ kind: "not_found" });
          return;
        }
        // If I'm signed in AND this is my own handle, bounce to the
        // owner-controlled /profile route (which has Settings + Sign Out).
        const {
          data: { user },
        } = await supabase.auth.getUser();
        if (user && user.id === bundle.profile.id) {
          router.replace("/profile");
          return;
        }
        setState({ kind: "ready", data: bundle, isOwner: false });
      } catch (err) {
        if (!cancelled) {
          setState({
            kind: "error",
            message: err instanceof Error ? err.message : "Could not load.",
          });
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [handle, router]);

  if (state.kind === "loading") {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div
          className="text-5xl animate-pulse-slow"
          style={{ filter: "drop-shadow(0 0 20px rgba(245,194,66,0.45))" }}
        >
          ✦
        </div>
      </div>
    );
  }

  if (state.kind === "not_found") {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center px-6 text-center">
        <div className="text-4xl mb-3">✦</div>
        <h2
          className="text-xl font-bold mb-2"
          style={{ fontFamily: "var(--font-display)" }}
        >
          No one with that handle
        </h2>
        <p className="text-sm" style={{ color: "#AAA" }}>
          @{handle} isn&apos;t a +1 member yet.
        </p>
        <button
          onClick={() => router.push("/")}
          className="mt-5 px-5 py-2.5 rounded-xl text-sm font-semibold cursor-pointer"
          style={{
            background: "linear-gradient(135deg, #A855F7, #EC4899)",
            border: "none",
            color: "#fff",
          }}
        >
          Back to the Feed
        </button>
      </div>
    );
  }

  if (state.kind === "error") {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center px-6 text-center">
        <div className="text-4xl mb-3">⚠️</div>
        <p className="text-sm" style={{ color: "#AAA" }}>
          {state.message}
        </p>
      </div>
    );
  }

  const { profile, stats, recentInvites } = state.data;
  const totalEndorsements =
    profile.graces_count + profile.aura_count + profile.echoes_count;
  const boosted = isBoosted(profile);

  return (
    <ProfilePhysics
      key={profile.id}
      sparksCount={profile.sparks_total}
      graces={profile.graces_count}
      aura={profile.aura_count}
      echoes={profile.echoes_count}
      boosted={boosted}
    >
      <BackBar onBack={() => router.back()} />
      <ProfileHero profile={profile} stats={stats} isOwner={false} />
      <ProfileBio bio={profile.bio} isOwner={false} />
      <ProfileSparksSection sparksTotal={profile.sparks_total} />
      <ProfileBadgesSection total={totalEndorsements} />
      <ProfileRecentInvites rows={recentInvites} />
      <div className="h-24" />
    </ProfilePhysics>
  );
}

function BackBar({ onBack }: { onBack: () => void }) {
  return (
    <div className="px-5 pt-5 flex items-center">
      <button
        onClick={onBack}
        aria-label="Back"
        className="flex items-center justify-center cursor-pointer"
        style={{
          background: "rgba(255,255,255,0.06)",
          border: "none",
          color: "#fff",
          width: 38,
          height: 38,
          borderRadius: "50%",
          fontSize: 16,
        }}
      >
        ←
      </button>
    </div>
  );
}
