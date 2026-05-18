"use client";

import EndorsementBadges from "@/components/sparks/EndorsementBadges";

interface ProfileBadgesSectionProps {
  total: number;
}

export default function ProfileBadgesSection({ total }: ProfileBadgesSectionProps) {
  if (total === 0) {
    return (
      <section className="px-6 mt-4 mb-12">
        <div className="mb-3">
          <div
            className="text-[11px] uppercase tracking-[2px]"
            style={{ color: "#888", fontFamily: "var(--font-mono)" }}
          >
            Lasting Endorsements
          </div>
          <h3
            className="text-[22px] font-bold mt-1"
            style={{ fontFamily: "var(--font-display)" }}
          >
            The Constellation
          </h3>
        </div>
        <div
          className="rounded-2xl px-5 py-8 text-center"
          style={{
            background:
              "radial-gradient(ellipse at top, rgba(168,85,247,0.06), transparent 70%)",
            border: "1px solid rgba(255,255,255,0.05)",
          }}
        >
          <div
            className="text-3xl mb-2"
            style={{ filter: "drop-shadow(0 0 12px rgba(168,85,247,0.4))" }}
          >
            ✦ ◎ ◐
          </div>
          <p className="text-[13px]" style={{ color: "#AAA" }}>
            No Graces, Aura, or Echoes yet.
          </p>
          <p className="text-[12px] mt-1" style={{ color: "#666" }}>
            Show up for a +1 and your first inviter can endorse you.
          </p>
        </div>
      </section>
    );
  }

  return <EndorsementBadges />;
}
