"use client";

// Day 4: real /profile route. Loads the authenticated user's profile +
// stats + recent invites from Supabase, drops it into the ProfilePhysics
// engine, and shows the sparks-jar / constellation / recent +1s layout.
//
// Auth states handled:
//   - No session, preview bypass off → redirect to /auth
//   - No session, preview bypass on  → render demo bundle (Amanda)
//   - Session, no profile row        → redirect to /auth/complete-profile
//   - Session + profile row          → real data
//
// On Day 7 the public profile route /profile/[handle] will reuse the
// same section components with isOwner=false.

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import ProfilePhysics from "@/components/sparks/ProfilePhysics";
import ProfileHero from "@/components/profile/ProfileHero";
import ProfileBio from "@/components/profile/ProfileBio";
import ProfileSparksSection from "@/components/profile/ProfileSparksSection";
import ProfileBadgesSection from "@/components/profile/ProfileBadgesSection";
import ProfileRecentInvites from "@/components/profile/ProfileRecentInvites";
import ProfileSettings from "@/components/profile/ProfileSettings";
import { isBoosted } from "@/lib/types";
import {
  demoProfileBundle,
  loadProfileBundle,
  type ProfileBundle,
} from "@/lib/data/profile";

type ViewState =
  | { kind: "loading" }
  | { kind: "error"; message: string }
  | { kind: "ready"; data: ProfileBundle; isDemo: boolean };

const PREVIEW_BYPASS = process.env.NEXT_PUBLIC_PREVIEW_BYPASS === "1";
// When bypass is on AND this is set, /profile loads the REAL row for
// this handle from Supabase instead of falling back to the Amanda
// mock bundle. Lets us preview a real profile without authenticating.
const PREVIEW_HANDLE = process.env.NEXT_PUBLIC_PREVIEW_HANDLE ?? "";

export default function ProfilePage() {
  const router = useRouter();
  const [state, setState] = useState<ViewState>({ kind: "loading" });

  useEffect(() => {
    const supabase = createClient();
    let cancelled = false;

    (async () => {
      try {
        const {
          data: { user },
        } = await supabase.auth.getUser();

        // No session.
        if (!user) {
          if (PREVIEW_BYPASS && PREVIEW_HANDLE) {
            // Render a real profile from Supabase, no auth required.
            const bundle = await loadProfileBundle(supabase, {
              handle: PREVIEW_HANDLE,
            });
            if (!cancelled && bundle) {
              setState({ kind: "ready", data: bundle, isDemo: true });
              return;
            }
          }
          if (PREVIEW_BYPASS) {
            if (!cancelled) {
              setState({
                kind: "ready",
                data: demoProfileBundle(),
                isDemo: true,
              });
            }
          } else {
            router.replace("/auth");
          }
          return;
        }

        // Session present — load real data.
        const bundle = await loadProfileBundle(supabase, { id: user.id });
        if (!bundle) {
          router.replace("/auth/complete-profile");
          return;
        }
        if (!cancelled) {
          setState({ kind: "ready", data: bundle, isDemo: false });
        }
      } catch (err) {
        if (cancelled) return;
        const message =
          err instanceof Error ? err.message : "Could not load your profile.";
        setState({ kind: "error", message });
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [router]);

  const handleSignOut = async () => {
    if (state.kind === "ready" && state.isDemo) {
      // No session to clear in demo mode — just navigate.
      router.push("/auth");
      return;
    }
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/auth");
    router.refresh();
  };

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

  if (state.kind === "error") {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center px-6 text-center">
        <div className="text-4xl mb-3">⚠️</div>
        <h2
          className="text-xl font-bold mb-2"
          style={{ fontFamily: "var(--font-display)" }}
        >
          Something went sideways
        </h2>
        <p className="text-sm" style={{ color: "#AAA" }}>
          {state.message}
        </p>
        <button
          onClick={() => location.reload()}
          className="mt-6 px-5 py-2.5 rounded-xl text-sm font-semibold cursor-pointer"
          style={{
            background: "linear-gradient(135deg, #A855F7, #EC4899)",
            border: "none",
            color: "#fff",
          }}
        >
          Try again
        </button>
      </div>
    );
  }

  const { profile, stats, recentInvites } = state.data;
  const boosted = isBoosted(profile);
  const totalEndorsements =
    profile.graces_count + profile.aura_count + profile.echoes_count;

  return (
    <ProfilePhysics
      key={profile.id}
      sparksCount={profile.sparks_total}
      graces={profile.graces_count}
      aura={profile.aura_count}
      echoes={profile.echoes_count}
      boosted={boosted}
    >
      {state.isDemo && <DemoBanner />}
      <ProfileHero profile={profile} stats={stats} />
      <ProfileBio bio={profile.bio} isOwner={true} />
      <ProfileSparksSection sparksTotal={profile.sparks_total} />
      <ProfileBadgesSection total={totalEndorsements} />
      <ProfileRecentInvites rows={recentInvites} />
      <ProfileSettings
        referralCode={profile.referral_code}
        onSignOut={handleSignOut}
        isBoosted={boosted}
      />
      <div className="h-20" />
    </ProfilePhysics>
  );
}

function DemoBanner() {
  return (
    <div
      className="px-4 py-2 text-[11px] uppercase tracking-[2px] text-center"
      style={{
        background: "rgba(245,194,66,0.06)",
        borderBottom: "1px solid rgba(245,194,66,0.2)",
        color: "#F0C97A",
        fontFamily: "var(--font-mono)",
      }}
    >
      Demo data · sign in to see your own jar
    </div>
  );
}
