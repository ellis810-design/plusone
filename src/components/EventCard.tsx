"use client";

import { useState } from "react";
import { CATEGORIES, GRADIENT_THEMES } from "@/lib/constants";
import TrustBadge from "./TrustBadge";
import type { Event } from "@/lib/types";

interface EventCardProps {
  event: Event;
  onClick: () => void;
  delay?: number;
}

export default function EventCard({ event, onClick, delay = 0 }: EventCardProps) {
  const [hovered, setHovered] = useState(false);
  const gradient = GRADIENT_THEMES[event.gradient_index] || GRADIENT_THEMES[0];
  const category = CATEGORIES.find((c) => c.id === event.category);

  return (
    <div
      onClick={onClick}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className="rounded-2xl overflow-hidden cursor-pointer"
      style={{
        animation: `slideUp 0.6s ease-out ${delay}s both`,
        transform: hovered ? "translateY(-4px) scale(1.01)" : "none",
        transition: "transform 0.3s ease, box-shadow 0.3s ease",
        boxShadow: hovered
          ? "0 20px 50px rgba(0,0,0,0.5)"
          : "0 8px 30px rgba(0,0,0,0.3)",
      }}
    >
      {/* Gradient Header */}
      <div
        className="relative overflow-hidden"
        style={{ background: gradient, padding: "24px 20px 20px" }}
      >
        <div
          className="absolute"
          style={{
            top: -20, right: -20, width: 100, height: 100,
            borderRadius: "50%", background: "rgba(255,255,255,0.15)",
          }}
        />
        <div
          className="absolute"
          style={{
            bottom: -30, left: 20, width: 60, height: 60,
            borderRadius: "50%", background: "rgba(255,255,255,0.1)",
          }}
        />

        <div className="flex justify-between items-start relative z-[1]">
          <span
            className="text-xs font-semibold uppercase tracking-wider"
            style={{
              background: "rgba(0,0,0,0.3)",
              backdropFilter: "blur(10px)",
              padding: "4px 12px",
              borderRadius: 20,
            }}
          >
            {category?.emoji} {event.category}
          </span>
          <span
            className="text-xs font-semibold"
            style={{
              background: "rgba(255,255,255,0.25)",
              backdropFilter: "blur(10px)",
              padding: "4px 10px",
              borderRadius: 20,
            }}
          >
            +1 Available
          </span>
        </div>

        <h3
          className="relative z-[1] mt-4 text-[22px] leading-tight"
          style={{
            fontFamily: "var(--font-display)",
            fontWeight: 700,
            textShadow: "0 2px 10px rgba(0,0,0,0.2)",
          }}
        >
          {event.title}
        </h3>

        <div className="flex gap-3 mt-3 text-[13px] opacity-90 relative z-[1]">
          <span>📅 {new Date(event.event_date).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}</span>
          <span>🕐 {event.event_time}</span>
        </div>
      </div>

      {/* Card Body */}
      <div
        className="px-5 py-4"
        style={{
          background: "rgba(20,20,30,0.95)",
          borderTop: "1px solid rgba(255,255,255,0.05)",
        }}
      >
        <div className="flex items-center gap-2.5 mb-3">
          <div
            className="flex items-center justify-center text-[13px] font-bold"
            style={{
              width: 36, height: 36, borderRadius: "50%", background: gradient,
            }}
          >
            {event.host?.avatar_initials || "?"}
          </div>
          <div>
            <div className="text-sm font-semibold">{event.host?.full_name || "Host"}</div>
            <TrustBadge score={event.host?.trust_score || 5} />
          </div>
          <div className="ml-auto text-xs" style={{ color: "#888" }}>
            {event.attendees_estimate.toLocaleString()} attending
          </div>
        </div>

        <p
          className="text-[13px] leading-relaxed"
          style={{
            color: "#AAA",
            display: "-webkit-box",
            WebkitLineClamp: 2,
            WebkitBoxOrient: "vertical",
            overflow: "hidden",
          }}
        >
          &ldquo;{event.plus_one_note}&rdquo;
        </p>

        {event.vibes && event.vibes.length > 0 && (
          <div className="flex flex-wrap gap-1.5 mt-3">
            {event.vibes.slice(0, 3).map((vibe, i) => (
              <span
                key={i}
                className="text-[11px]"
                style={{
                  background: "rgba(255,255,255,0.06)",
                  padding: "4px 10px",
                  borderRadius: 12,
                  color: "#CCC",
                }}
              >
                {vibe}
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
