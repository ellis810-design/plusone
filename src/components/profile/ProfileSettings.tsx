"use client";

import { useState } from "react";

interface Props {
  onSignOut: () => Promise<void>;
}

// V1 settings rows are display-only — each item navigates to its own
// stub on Day 13 polish. For now we just render the list and a
// working sign-out at the bottom.
const ROWS = [
  "Account Settings",
  "Notification Preferences",
  "Payment & Subscription",
  "Help & Support",
  "Invite Friends",
] as const;

export default function ProfileSettings({ onSignOut }: Props) {
  const [signingOut, setSigningOut] = useState(false);

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      await onSignOut();
    } finally {
      setSigningOut(false);
    }
  };

  return (
    <section className="px-6 mt-2 mb-10">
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
            onClick={() => {
              // Day 13: route to a real settings screen.
            }}
          >
            <span>{label}</span>
            <span style={{ color: "#666" }}>→</span>
          </button>
        ))}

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
