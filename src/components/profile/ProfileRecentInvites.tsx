"use client";

import { BADGE_COLORS, BADGE_GLYPHS } from "@/components/sparks/physics";
import type { Invite, PlusOneEvent, Profile, Review } from "@/lib/types";

export interface RecentInviteRow {
  invite: Invite;
  event: PlusOneEvent;
  inviter: Profile;
  review: Review | null;
}

interface Props {
  rows: RecentInviteRow[];
}

export default function ProfileRecentInvites({ rows }: Props) {
  if (rows.length === 0) {
    return (
      <section className="px-6 my-10">
        <h3
          className="text-[11px] uppercase tracking-[2px] mb-3"
          style={{ color: "#888", fontFamily: "var(--font-mono)" }}
        >
          Recent +1s
        </h3>
        <div
          className="rounded-2xl px-5 py-6 text-center"
          style={{
            background: "rgba(255,255,255,0.03)",
            border: "1px solid rgba(255,255,255,0.05)",
          }}
        >
          <p className="text-[13px]" style={{ color: "#888" }}>
            No +1s yet. Find a room to light up on the Feed.
          </p>
        </div>
      </section>
    );
  }

  return (
    <section className="px-6 my-10">
      <h3
        className="text-[11px] uppercase tracking-[2px] mb-3"
        style={{ color: "#888", fontFamily: "var(--font-mono)" }}
      >
        Recent +1s
      </h3>
      <ul className="space-y-3">
        {rows.map((row) => {
          const tags: { id: keyof typeof BADGE_COLORS; label: string }[] = [];
          if (row.review?.gave_graces) tags.push({ id: "graces", label: "Graces" });
          if (row.review?.gave_aura) tags.push({ id: "aura", label: "Aura" });
          if (row.review?.gave_echoes) tags.push({ id: "echoes", label: "Echoes" });
          return (
            <li
              key={row.invite.id}
              className="rounded-2xl p-4 flex items-center justify-between gap-3"
              style={{
                background: "rgba(255,255,255,0.04)",
                border: "1px solid rgba(255,255,255,0.06)",
              }}
            >
              <div className="min-w-0">
                <div className="text-[14px] font-semibold truncate">
                  {row.event.title}
                </div>
                <div className="text-[12px] mt-0.5 truncate" style={{ color: "#888" }}>
                  Hosted by {row.inviter.display_name}
                </div>
                {row.review && (row.review.sparks_awarded ?? 0) > 0 && (
                  <div
                    className="text-[11px] mt-1.5"
                    style={{ color: "#F0C97A", fontFamily: "var(--font-mono)" }}
                  >
                    +{row.review.sparks_awarded} Sparks
                  </div>
                )}
              </div>
              {tags.length > 0 ? (
                <div className="flex gap-1 flex-shrink-0">
                  {tags.map((t) => (
                    <span
                      key={t.id}
                      className="text-[10px] uppercase tracking-wider px-2 py-1 rounded-full"
                      style={{
                        fontFamily: "var(--font-mono)",
                        color: BADGE_COLORS[t.id],
                        background: `${BADGE_COLORS[t.id]}10`,
                        border: `1px solid ${BADGE_COLORS[t.id]}55`,
                      }}
                    >
                      {BADGE_GLYPHS[t.id]} {t.label}
                    </span>
                  ))}
                </div>
              ) : (
                <span
                  className="text-[10px] uppercase tracking-wider px-2 py-1 rounded-full flex-shrink-0"
                  style={{
                    fontFamily: "var(--font-mono)",
                    color: "#888",
                    background: "rgba(255,255,255,0.04)",
                    border: "1px solid rgba(255,255,255,0.08)",
                  }}
                >
                  Attended
                </span>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
