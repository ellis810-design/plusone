"use client";

import { useState } from "react";
import InviteFriendsPanel from "./InviteFriendsPanel";
import { PRICING } from "@/lib/constants";

interface Props {
  referralCode: string;
  onSignOut: () => Promise<void>;
  isBoosted: boolean;
}

const ROWS = [
  "Account Settings",
  "Notification Preferences",
  "Help & Support",
] as const;

export default function ProfileSettings({ referralCode, onSignOut, isBoosted }: Props) {
  const [signingOut, setSigningOut] = useState(false);
  const [boosting, setBoosting] = useState(false);

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      await onSignOut();
    } finally {
      setSigningOut(false);
    }
  };

  const handleBoost = async () => {
    setBoosting(true);
    try {
      const res = await fetch("/api/stripe/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind: "boost" }),
      });
      const { url, error } = await res.json();
      if (error) throw new Error(error);
      window.location.href = url;
    } catch (err) {
      console.error(err);
      setBoosting(false);
    }
  };

  return (
    <section className="px-6 mt-2 mb-10">
      {/* Boost CTA */}
      {!isBoosted && (
        <button
          onClick={handleBoost}
          disabled={boosting}
          className="w-full mb-6 py-4 rounded-2xl text-sm font-bold cursor-pointer disabled:opacity-50 disabled:cursor-wait flex items-center justify-between px-5"
          style={{
            background: "linear-gradient(135deg, rgba(245,194,66,0.12), rgba(245,120,30,0.10))",
            border: "1px solid rgba(245,194,66,0.35)",
            color: "#F5C242",
            fontFamily: "var(--font-body)",
          }}
        >
          <span className="flex items-center gap-2">
            <span style={{ fontSize: 18 }}>⚡</span>
            <span>{boosting ? "Opening checkout…" : "Boost your profile"}</span>
          </span>
          <span style={{ color: "#F0C97A", opacity: 0.8, fontSize: 13 }}>
            ${(PRICING.boost_3_day_cents / 100).toFixed(2)} · 3 days
          </span>
        </button>
      )}

      {isBoosted && (
        <div
          className="w-full mb-6 py-3.5 rounded-2xl text-sm font-semibold flex items-center justify-center gap-2 px-5"
          style={{
            background: "rgba(245,194,66,0.08)",
            border: "1px solid rgba(245,194,66,0.2)",
            color: "#F0C97A",
          }}
        >
          <span>⚡</span>
          <span>Profile boosted · active now</span>
        </div>
      )}

      <div className="mt-2">
        {ROWS.map((label) => (
          <button
            key={label}
            type="button"
            className="w-full flex justify-between items-center py-4 cursor-pointer text-sm bg-transparent border-0 text-left"
            style={{
              borderBottom: "1px solid rgba(255,255,255,0.04)",
              color: "#CCC",
              fontFamily: "var(--font-body)",
            }}
          >
            <span>{label}</span>
            <span style={{ color: "#666" }}>→</span>
          </button>
        ))}

        <InviteFriendsPanel referralCode={referralCode} />

        <button
          onClick={handleSignOut}
          disabled={signingOut}
          className="w-full mt-6 py-3.5 rounded-xl text-sm font-semibold cursor-pointer disabled:opacity-50 disabled:cursor-wait"
          style={{
            background: "rgba(239,68,68,0.1)",
            border: "1px solid rgba(239,68,68,0.2)",
            color: "#EF4444",
            fontFamily: "var(--font-body)",
          }}
        >
          {signingOut ? "Signing out…" : "Sign Out"}
        </button>
      </div>
    </section>
  );
}
