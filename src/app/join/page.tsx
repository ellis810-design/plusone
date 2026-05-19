"use client";

// /join?ref=CODE — referral landing. Captures the code into localStorage
// (survives the magic-link round trip) and redirects to /auth. On
// profile completion the code is looked up and profiles.referred_by is
// set, which fires the sparks-award trigger (50 inviter, 25 invitee).

import { useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense } from "react";

export const REFERRAL_STORAGE_KEY = "plusone.referral_code";

function JoinInner() {
  const router = useRouter();
  const params = useSearchParams();

  useEffect(() => {
    const code = (params.get("ref") ?? "").trim().toLowerCase();
    if (code) {
      try {
        window.localStorage.setItem(REFERRAL_STORAGE_KEY, code);
      } catch {
        /* private mode — accept that referral attribution may fail */
      }
    }
    router.replace("/auth");
  }, [params, router]);

  return (
    <div
      className="min-h-screen flex flex-col items-center justify-center px-6 text-center"
      style={{ background: "#0A0A0F" }}
    >
      <div className="text-5xl mb-3">✦</div>
      <p className="text-sm" style={{ color: "#AAA" }}>
        Lighting things up…
      </p>
    </div>
  );
}

export default function JoinPage() {
  return (
    <Suspense
      fallback={
        <div
          className="min-h-screen flex items-center justify-center"
          style={{ background: "#0A0A0F" }}
        >
          <div className="text-4xl animate-pulse-slow">✦</div>
        </div>
      }
    >
      <JoinInner />
    </Suspense>
  );
}
