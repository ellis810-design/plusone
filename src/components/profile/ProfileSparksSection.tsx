"use client";

import SparksJar from "@/components/sparks/SparksJar";

interface ProfileSparksSectionProps {
  sparksTotal: number;
}

export default function ProfileSparksSection({ sparksTotal }: ProfileSparksSectionProps) {
  return (
    <>
      <div className="px-6">
        <div
          className="text-[11px] uppercase tracking-[2px]"
          style={{ color: "#888", fontFamily: "var(--font-mono)" }}
        >
          Sparks Jar
        </div>
        <h3
          className="text-[22px] font-bold mt-1"
          style={{ fontFamily: "var(--font-display)" }}
        >
          Lights collected
        </h3>
        <p className="text-[13px] mt-1.5" style={{ color: "#888" }}>
          {sparksTotal > 0
            ? "Scroll — every spark above pours into the jar."
            : "Your jar is empty. Attend a +1 and earn your first sparks."}
        </p>
      </div>
      <SparksJar sparksTotal={sparksTotal} />
    </>
  );
}
