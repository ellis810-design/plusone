"use client";

// Day 2-3 demo: a real profile page driven entirely by mock data, used
// to develop and visually verify the matter.js sparks + endorsements
// engine before Day 4 wires it to Supabase. Has knobs at the top to
// dial sparks/graces/aura/echoes/boost up and down.

import { useState } from "react";
import ProfilePhysics from "@/components/sparks/ProfilePhysics";
import SparksJar from "@/components/sparks/SparksJar";
import EndorsementBadges from "@/components/sparks/EndorsementBadges";

interface Knobs {
  sparks: number;
  graces: number;
  aura: number;
  echoes: number;
  boosted: boolean;
}

const PRESETS: { label: string; value: Knobs }[] = [
  { label: "newcomer", value: { sparks: 12, graces: 0, aura: 1, echoes: 0, boosted: false } },
  { label: "regular", value: { sparks: 84, graces: 4, aura: 3, echoes: 2, boosted: false } },
  { label: "luminary", value: { sparks: 312, graces: 11, aura: 9, echoes: 7, boosted: false } },
  { label: "boosted", value: { sparks: 312, graces: 11, aura: 9, echoes: 7, boosted: true } },
];

export default function ProfilePreviewPage() {
  const [knobs, setKnobs] = useState<Knobs>(PRESETS[2].value);
  const [revision, setRevision] = useState(0);

  const apply = (next: Knobs) => {
    setKnobs(next);
    setRevision((r) => r + 1);
  };

  return (
    <ProfilePhysics
      key={revision}
      sparksCount={knobs.sparks}
      graces={knobs.graces}
      aura={knobs.aura}
      echoes={knobs.echoes}
      boosted={knobs.boosted}
    >
      <DesignKnobs knobs={knobs} onChange={apply} />

      <ProfileHero
        name="Amanda Lee"
        handle="amanda"
        city="Atlanta"
        sparks={knobs.sparks}
        boosted={knobs.boosted}
      />

      <Section title="About">
        <p
          className="text-[14px] leading-relaxed"
          style={{ color: "#CCC" }}
        >
          Lives for chef&apos;s tables, rooftop conversations, and the kind of
          rooms where someone always learns somebody&apos;s name. Looking for
          the next +1 that turns into a chapter.
        </p>
      </Section>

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
          Scroll — every spark above pours into the jar. The number on the
          jar is the source of truth.
        </p>
      </div>

      <SparksJar sparksTotal={knobs.sparks} />

      <EndorsementBadges />

      <Section title="Recent +1s">
        <ul className="space-y-3">
          {[
            { title: "Atlanta Tech Gala 2026", host: "Lawrence N.", endorsement: "Aura" },
            { title: "Chef's Table at Bacchanalia", host: "Maya K.", endorsement: "Graces" },
            { title: "Women in AI VIP After Party", host: "Devon R.", endorsement: "Echoes" },
          ].map((row) => (
            <li
              key={row.title}
              className="rounded-2xl p-4 flex items-center justify-between"
              style={{
                background: "rgba(255,255,255,0.04)",
                border: "1px solid rgba(255,255,255,0.06)",
              }}
            >
              <div>
                <div className="text-[14px] font-semibold">{row.title}</div>
                <div className="text-[12px] mt-0.5" style={{ color: "#888" }}>
                  Hosted by {row.host}
                </div>
              </div>
              <span
                className="text-[11px] uppercase tracking-wider px-2.5 py-1 rounded-full"
                style={{
                  fontFamily: "var(--font-mono)",
                  color: "#F0C97A",
                  background: "rgba(245,194,66,0.08)",
                  border: "1px solid rgba(245,194,66,0.2)",
                }}
              >
                + {row.endorsement}
              </span>
            </li>
          ))}
        </ul>
      </Section>

      <div className="h-32" />
    </ProfilePhysics>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="px-6 my-10">
      <h3
        className="text-[11px] uppercase tracking-[2px] mb-3"
        style={{ color: "#888", fontFamily: "var(--font-mono)" }}
      >
        {title}
      </h3>
      {children}
    </section>
  );
}

function ProfileHero({
  name,
  handle,
  city,
  sparks,
  boosted,
}: {
  name: string;
  handle: string;
  city: string;
  sparks: number;
  boosted: boolean;
}) {
  return (
    <header className="px-6 pt-14 pb-4">
      <div className="flex items-center gap-4">
        <div
          className="flex items-center justify-center text-2xl font-bold"
          style={{
            width: 72,
            height: 72,
            borderRadius: "50%",
            background: "linear-gradient(135deg, #A855F7, #EC4899)",
            border: boosted
              ? "2px solid rgba(245,194,66,0.85)"
              : "2px solid rgba(255,255,255,0.18)",
            boxShadow: boosted
              ? "0 0 24px rgba(245,194,66,0.55)"
              : "none",
          }}
        >
          {name
            .split(" ")
            .map((p) => p[0])
            .join("")
            .slice(0, 2)}
        </div>
        <div className="flex-1 min-w-0">
          <h1
            className="text-[24px] font-extrabold leading-tight"
            style={{ fontFamily: "var(--font-display)" }}
          >
            {name}
          </h1>
          <div
            className="text-[13px] mt-0.5"
            style={{ color: "#888", fontFamily: "var(--font-mono)" }}
          >
            @{handle} · {city}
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
        <Stat value={sparks} label="Sparks" accent="#F5C242" />
        <Stat value={11} label="Hosted" />
        <Stat value={28} label="+1s" />
      </div>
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

function DesignKnobs({
  knobs,
  onChange,
}: {
  knobs: Knobs;
  onChange: (k: Knobs) => void;
}) {
  return (
    <div
      className="sticky top-0 z-10 px-4 py-3 backdrop-blur"
      style={{
        background: "rgba(10,10,15,0.7)",
        borderBottom: "1px solid rgba(255,255,255,0.06)",
      }}
    >
      <div
        className="text-[10px] uppercase tracking-[2px] mb-2"
        style={{ color: "#888", fontFamily: "var(--font-mono)" }}
      >
        Day 2-3 preview · knobs
      </div>
      <div className="flex gap-2 flex-wrap">
        {PRESETS.map((p) => (
          <button
            key={p.label}
            onClick={() => onChange(p.value)}
            className="text-[11px] px-3 py-1.5 rounded-full cursor-pointer"
            style={{
              background:
                JSON.stringify(p.value) === JSON.stringify(knobs)
                  ? "linear-gradient(135deg, #A855F7, #EC4899)"
                  : "rgba(255,255,255,0.06)",
              color: "#fff",
              border: "1px solid rgba(255,255,255,0.08)",
              fontFamily: "var(--font-mono)",
            }}
          >
            {p.label}
          </button>
        ))}
        <button
          onClick={() =>
            onChange({ ...knobs, boosted: !knobs.boosted })
          }
          className="text-[11px] px-3 py-1.5 rounded-full cursor-pointer"
          style={{
            background: knobs.boosted
              ? "rgba(245,194,66,0.15)"
              : "rgba(255,255,255,0.06)",
            border: knobs.boosted
              ? "1px solid rgba(245,194,66,0.45)"
              : "1px solid rgba(255,255,255,0.08)",
            color: knobs.boosted ? "#F5C242" : "#fff",
            fontFamily: "var(--font-mono)",
          }}
        >
          {knobs.boosted ? "✦ boost on" : "boost off"}
        </button>
      </div>
    </div>
  );
}
