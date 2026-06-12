"use client";

// ReviewModal — the host's reflection screen for a +1 they brought.
// Sparks slider (0-100), three endorsement toggles (Graces / Aura /
// Echoes), optional note. On submit the DB trigger awards everything.

import { useState } from "react";
import { BADGE_COLORS, BADGE_GLYPHS } from "@/components/sparks/physics";
import type { Profile } from "@/lib/types";

export interface ReviewDraft {
  sparks: number;
  graces: boolean;
  aura: boolean;
  echoes: boolean;
  note: string;
}

interface Props {
  invitee: Profile;
  submitting: boolean;
  error: string | null;
  onCancel: () => void;
  onSubmit: (draft: ReviewDraft) => void;
}

export default function ReviewModal({
  invitee,
  submitting,
  error,
  onCancel,
  onSubmit,
}: Props) {
  const [sparks, setSparks] = useState(50);
  const [graces, setGraces] = useState(false);
  const [aura, setAura] = useState(false);
  const [echoes, setEchoes] = useState(false);
  const [note, setNote] = useState("");

  const endorsementBonus =
    (graces ? 25 : 0) + (aura ? 25 : 0) + (echoes ? 25 : 0);
  const total = sparks + endorsementBonus;

  return (
    <div
      className="fixed inset-0 z-[200] flex items-end sm:items-center justify-center animate-fade-in"
      style={{
        background: "rgba(0,0,0,0.6)",
        backdropFilter: "blur(12px) saturate(120%)",
        WebkitBackdropFilter: "blur(12px) saturate(120%)",
      }}
      onClick={onCancel}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[430px] rounded-t-3xl sm:rounded-3xl overflow-hidden"
        style={{
          background:
            "linear-gradient(180deg, rgba(26,26,38,0.92), rgba(12,12,18,0.95))",
          backdropFilter: "blur(32px) saturate(180%)",
          WebkitBackdropFilter: "blur(32px) saturate(180%)",
          border: "1px solid rgba(255,255,255,0.1)",
          boxShadow:
            "inset 0 1px 0 rgba(255,255,255,0.12), 0 -12px 48px rgba(0,0,0,0.5)",
          maxHeight: "90vh",
          animation: "slideUp 0.45s cubic-bezier(0.22, 1, 0.36, 1)",
        }}
      >
        <div
          aria-hidden
          className="mx-auto mt-2.5 rounded-full sm:hidden"
          style={{
            width: 36,
            height: 4,
            background: "rgba(255,255,255,0.18)",
          }}
        />
        <div className="px-5 pt-5 pb-3">
          <div
            className="text-[11px] uppercase tracking-[2px] mb-1"
            style={{ color: "#888", fontFamily: "var(--font-mono)" }}
          >
            Reflect on your +1
          </div>
          <h2
            className="text-[24px] font-extrabold"
            style={{ fontFamily: "var(--font-display)" }}
          >
            Light up {invitee.display_name}
          </h2>
          <p className="text-[12px] mt-1" style={{ color: "#888" }}>
            How did <span style={{ color: "#F5C242" }}>@{invitee.handle}</span>{" "}
            light up the room?
          </p>
        </div>

        <div className="px-5 py-4 overflow-y-auto" style={{ maxHeight: "calc(90vh - 240px)" }}>
          <section className="mb-5">
            <div className="flex justify-between items-baseline mb-2">
              <label
                className="text-xs uppercase tracking-wider"
                style={{ color: "#888" }}
              >
                ✦ Sparks awarded
              </label>
              <span
                className="text-[20px] font-bold"
                style={{
                  color: "#F5C242",
                  fontFamily: "var(--font-display)",
                  textShadow: "0 0 12px rgba(245,194,66,0.55)",
                }}
              >
                {sparks}
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={sparks}
              onChange={(e) => setSparks(parseInt(e.target.value, 10))}
              className="w-full"
              style={{
                accentColor: "#F5C242",
              }}
            />
            <div
              className="flex justify-between text-[10px] mt-1"
              style={{ color: "#666", fontFamily: "var(--font-mono)" }}
            >
              <span>0</span>
              <span>50</span>
              <span>100</span>
            </div>
          </section>

          <section className="mb-5">
            <label
              className="block text-xs uppercase tracking-wider mb-3"
              style={{ color: "#888" }}
            >
              Lasting endorsements (choose any)
            </label>
            <EndorsementToggle
              id="graces"
              label="Graces"
              blurb="Good social graces"
              active={graces}
              onToggle={() => setGraces((v) => !v)}
            />
            <EndorsementToggle
              id="aura"
              label="Aura"
              blurb="Elevated the environment"
              active={aura}
              onToggle={() => setAura((v) => !v)}
            />
            <EndorsementToggle
              id="echoes"
              label="Echoes"
              blurb="Left a lasting impression"
              active={echoes}
              onToggle={() => setEchoes((v) => !v)}
            />
          </section>

          <section className="mb-4">
            <label
              className="block text-xs uppercase tracking-wider mb-2"
              style={{ color: "#888" }}
            >
              Optional note
            </label>
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="One line they'd remember the night by…"
              rows={2}
              className="glass-input w-full p-3 rounded-xl text-sm outline-none resize-none"
              style={{ fontFamily: "var(--font-body)" }}
            />
          </section>

          {error && <p className="text-sm text-red-400 mb-3">{error}</p>}
        </div>

        <div
          className="px-5 py-4 flex items-center gap-3"
          style={{ borderTop: "1px solid rgba(255,255,255,0.06)" }}
        >
          <button
            type="button"
            onClick={onCancel}
            disabled={submitting}
            className="glass-subtle press px-4 py-3 rounded-xl text-sm font-semibold cursor-pointer flex-shrink-0 disabled:opacity-50"
            style={{ color: "#CCC", fontFamily: "var(--font-body)" }}
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() =>
              onSubmit({
                sparks,
                graces,
                aura,
                echoes,
                note: note.trim() || null as unknown as string,
              })
            }
            disabled={submitting}
            className="btn-gradient press flex-1 py-3 rounded-xl text-base font-bold cursor-pointer disabled:opacity-50 disabled:cursor-wait"
            style={{ fontFamily: "var(--font-body)" }}
          >
            {submitting
              ? "✨ Awarding…"
              : `Award +${total} sparks`}
          </button>
        </div>
      </div>
    </div>
  );
}

function EndorsementToggle({
  id,
  label,
  blurb,
  active,
  onToggle,
}: {
  id: keyof typeof BADGE_COLORS;
  label: string;
  blurb: string;
  active: boolean;
  onToggle: () => void;
}) {
  const color = BADGE_COLORS[id];
  return (
    <button
      type="button"
      onClick={onToggle}
      className="press w-full flex items-center gap-3 px-3 py-3 rounded-xl mb-2 cursor-pointer text-left transition-all duration-300"
      style={{
        background: active ? `${color}15` : "rgba(255,255,255,0.04)",
        border: active ? `1px solid ${color}80` : "1px solid rgba(255,255,255,0.06)",
        boxShadow: active
          ? `inset 0 1px 0 rgba(255,255,255,0.1), 0 0 20px ${color}25`
          : "inset 0 1px 0 rgba(255,255,255,0.05)",
      }}
    >
      <span
        className="flex items-center justify-center text-[18px] flex-shrink-0"
        style={{
          width: 36,
          height: 36,
          borderRadius: "50%",
          background: active ? `${color}30` : "rgba(255,255,255,0.04)",
          border: `1px solid ${active ? color : "rgba(255,255,255,0.1)"}`,
          color: active ? color : "#666",
        }}
      >
        {BADGE_GLYPHS[id]}
      </span>
      <div className="flex-1 min-w-0">
        <div
          className="text-[14px] font-semibold"
          style={{ color: active ? color : "#CCC" }}
        >
          {label}
        </div>
        <div className="text-[11px] mt-0.5" style={{ color: "#888" }}>
          {blurb}
        </div>
      </div>
      <span
        className="text-[10px] uppercase tracking-wider"
        style={{
          color: active ? color : "#555",
          fontFamily: "var(--font-mono)",
        }}
      >
        {active ? "+25" : ""}
      </span>
    </button>
  );
}
