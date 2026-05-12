"use client";

// SparksJar — the visual collector. Registers its DOM element with
// ProfilePhysics so the sensor body tracks its position. Reads fill
// ratio from context to animate the liquid-like sparks rising inside.

import { useEffect, useRef } from "react";
import { useProfilePhysics } from "./ProfilePhysics";
import { SPARKS_JAR_CAPACITY } from "@/lib/constants";

interface SparksJarProps {
  sparksTotal: number;
  label?: string;
}

export default function SparksJar({ sparksTotal, label = "Sparks" }: SparksJarProps) {
  const { registerJar, jarFillRatio, jarTargetRatio } = useProfilePhysics();
  const ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    registerJar(ref.current);
    return () => registerJar(null);
  }, [registerJar]);

  // Show exact percentage based on actual sparks. No artificial minimum —
  // a 312-spark profile shows 31.2%, a 12-spark profile shows 1.2%, etc.
  const fillPct = jarFillRatio * 100;
  const capped = sparksTotal >= SPARKS_JAR_CAPACITY;

  return (
    <div className="flex flex-col items-center my-12 select-none">
      <div
        ref={ref}
        className="relative"
        style={{
          width: 132,
          height: 178,
        }}
      >
        {/* Jar opening (decorative ring) */}
        <div
          className="absolute left-1/2 -translate-x-1/2"
          style={{
            top: 0,
            width: 96,
            height: 18,
            borderRadius: "50%",
            border: "1.5px solid rgba(245,194,66,0.55)",
            background:
              "radial-gradient(ellipse at center, rgba(245,194,66,0.08), transparent 70%)",
            boxShadow:
              "inset 0 -2px 6px rgba(0,0,0,0.5), 0 0 18px rgba(245,194,66,0.25)",
          }}
        />
        {/* Jar body */}
        <div
          className="absolute left-1/2 -translate-x-1/2 overflow-hidden"
          style={{
            top: 8,
            width: 112,
            height: 160,
            borderRadius: "14px 14px 26px 26px",
            background:
              "linear-gradient(180deg, rgba(255,255,255,0.06), rgba(255,255,255,0.02) 60%, rgba(255,255,255,0.05))",
            border: "1px solid rgba(255,255,255,0.18)",
            boxShadow:
              "inset 0 0 22px rgba(245,194,66,0.08), inset 0 -16px 28px rgba(0,0,0,0.45)",
          }}
        >
          {/* Glass highlight */}
          <div
            className="absolute pointer-events-none"
            style={{
              top: 8,
              left: 10,
              width: 14,
              height: 80,
              borderRadius: 12,
              background:
                "linear-gradient(180deg, rgba(255,255,255,0.4), rgba(255,255,255,0))",
              filter: "blur(2px)",
              opacity: 0.7,
            }}
          />
          {/* Liquid-sparks fill */}
          {fillPct > 0 && (
            <div
              className="absolute left-0 right-0 bottom-0 transition-[height] duration-700 ease-out"
              style={{
                height: `${fillPct}%`,
                background:
                  "linear-gradient(180deg, rgba(245,194,66,0.85) 0%, rgba(236,72,153,0.6) 55%, rgba(168,85,247,0.55) 100%)",
                boxShadow:
                  "0 -10px 30px rgba(245,194,66,0.45), inset 0 6px 10px rgba(255,255,255,0.25)",
              }}
            >
              {/* Wavy meniscus */}
              <div
                className="absolute -top-2 left-0 right-0"
                style={{
                  height: 8,
                  background:
                    "radial-gradient(ellipse at 25% 50%, rgba(255,255,255,0.45), transparent 60%), radial-gradient(ellipse at 75% 50%, rgba(255,255,255,0.35), transparent 60%)",
                  animation: "pulse 2.6s ease-in-out infinite",
                }}
              />
            </div>
          )}
        </div>
      </div>

      <div className="mt-3 text-center">
        <div
          className="text-[28px] font-bold leading-none"
          style={{
            fontFamily: "var(--font-display)",
            color: "#F5C242",
            textShadow: "0 0 18px rgba(245,194,66,0.45)",
          }}
        >
          {sparksTotal.toLocaleString()}
        </div>
        <div
          className="text-[10px] uppercase tracking-[3px] mt-1.5"
          style={{ color: "#F0C97A", fontFamily: "var(--font-mono)" }}
        >
          {label}
        </div>
        <div
          className="text-[10px] mt-2 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full"
          style={{
            color: capped ? "#F5C242" : "#888",
            background: capped ? "rgba(245,194,66,0.1)" : "rgba(255,255,255,0.04)",
            border: capped
              ? "1px solid rgba(245,194,66,0.4)"
              : "1px solid rgba(255,255,255,0.06)",
            fontFamily: "var(--font-mono)",
          }}
        >
          {capped ? "✦ jar full · next tier unlocks soon" : (
            <>
              <span>{sparksTotal.toLocaleString()}</span>
              <span style={{ color: "#555" }}>/</span>
              <span>{SPARKS_JAR_CAPACITY.toLocaleString()}</span>
              <span style={{ color: "#666", marginLeft: 4 }}>
                ({Math.round((jarTargetRatio || 0) * 100)}%)
              </span>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
