"use client";

// EndorsementBadges — visual zone for Graces / Aura / Echoes. Registers
// its bounds with ProfilePhysics, which spawns one matter body per
// endorsement inside the zone and applies in-zone gravity so they
// collide and settle on the zone floor as the user scrolls.
//
// The DOM here is intentionally just an empty bounded area with the
// section heading + count chips beneath it. The badges themselves
// are drawn on the matter.js canvas above the content.

import { useEffect, useRef } from "react";
import { BADGE_COLORS } from "./physics";
import { useProfilePhysics } from "./ProfilePhysics";

export default function EndorsementBadges() {
  const { registerBadgeZone, badgeCounts } = useProfilePhysics();
  const zoneRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    registerBadgeZone(zoneRef.current);
    return () => registerBadgeZone(null);
  }, [registerBadgeZone]);

  const items: { id: keyof typeof BADGE_COLORS; label: string; glyph: string; count: number }[] = [
    { id: "graces", label: "Graces", glyph: "✦", count: badgeCounts.graces },
    { id: "aura", label: "Aura", glyph: "◎", count: badgeCounts.aura },
    { id: "echoes", label: "Echoes", glyph: "◐", count: badgeCounts.echoes },
  ];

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

      {/* Physics zone — badges fall and settle here. Taller than the
          previous 280px so even max-count constellations fit. The
          physics floor is offset inward (see ProfilePhysics) so the
          pile + aura halos always sit INSIDE this box. */}
      <div
        ref={zoneRef}
        className="relative rounded-2xl"
        style={{
          height: 340,
          background:
            "radial-gradient(ellipse at top, rgba(168,85,247,0.06), transparent 70%)",
          border: "1px solid rgba(255,255,255,0.05)",
          overflow: "hidden",
        }}
      >
        {/* Floor visual hint — aligns with the physical floor offset */}
        <div
          className="absolute left-0 right-0"
          style={{
            bottom: 16,
            height: 1,
            background:
              "linear-gradient(90deg, transparent, rgba(245,194,66,0.25), transparent)",
          }}
        />
      </div>

      {/* Count chips */}
      <div className="flex gap-2 mt-3 justify-center">
        {items.map((it) => (
          <div
            key={it.id}
            className="flex items-center gap-2 px-3 py-1.5 rounded-full"
            style={{
              background: `${BADGE_COLORS[it.id]}10`,
              border: `1px solid ${BADGE_COLORS[it.id]}55`,
            }}
          >
            <span style={{ color: BADGE_COLORS[it.id] }}>{it.glyph}</span>
            <span
              className="text-[12px] font-semibold"
              style={{ color: BADGE_COLORS[it.id] }}
            >
              {it.count}
            </span>
            <span className="text-[11px]" style={{ color: "#999" }}>
              {it.label}
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}
