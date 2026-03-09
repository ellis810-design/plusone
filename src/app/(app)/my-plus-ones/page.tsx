"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { CATEGORIES, GRADIENT_THEMES } from "@/lib/constants";
import type { Claim } from "@/lib/types";

export default function MyPlusOnesPage() {
  const [tab, setTab] = useState<"claimed" | "pending" | "past">("claimed");
  const [claims, setClaims] = useState<Claim[]>([]);
  const [loading, setLoading] = useState(true);
  const router = useRouter();
  const supabase = createClient();

  useEffect(() => {
    async function load() {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data } = await supabase
        .from("claims")
        .select(`
          *,
          event:events(*),
          host:profiles!host_id(id, full_name, avatar_initials)
        `)
        .eq("claimer_id", user.id)
        .order("created_at", { ascending: false });

      if (data) setClaims(data);
      setLoading(false);
    }
    load();
  }, []);

  const filteredClaims = claims.filter((c) => {
    if (tab === "claimed") return c.status === "approved";
    if (tab === "pending") return c.status === "pending";
    if (tab === "past") {
      if (c.status === "declined" || c.status === "cancelled") return true;
      if (c.event && new Date(c.event.event_date) < new Date()) return true;
      return false;
    }
    return false;
  });

  return (
    <div className="px-5 pt-14 pb-5">
      <div className="flex items-center gap-4 mb-6">
        <button
          onClick={() => router.push("/")}
          className="flex items-center justify-center cursor-pointer"
          style={{
            background: "rgba(255,255,255,0.06)", border: "none", color: "#fff",
            width: 40, height: 40, borderRadius: "50%", fontSize: 18,
          }}
        >
          ←
        </button>
        <h2 className="text-2xl font-extrabold" style={{ fontFamily: "var(--font-display)" }}>
          My +1s
        </h2>
      </div>

      {/* Tabs */}
      <div
        className="flex gap-1 rounded-[14px] p-1 mb-6"
        style={{ background: "rgba(255,255,255,0.04)" }}
      >
        {(["claimed", "pending", "past"] as const).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className="flex-1 py-2.5 rounded-xl text-[13px] font-semibold cursor-pointer capitalize transition-all duration-200"
            style={{
              background: tab === t ? "rgba(168,85,247,0.2)" : "transparent",
              border: "none",
              color: tab === t ? "#D8B4FE" : "#666",
              fontFamily: "var(--font-body)",
            }}
          >
            {t}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="text-center py-10">
          <div className="text-4xl mb-3 animate-pulse-slow">🎟️</div>
          <p style={{ color: "#888" }}>Loading...</p>
        </div>
      ) : filteredClaims.length === 0 ? (
        <div className="text-center py-10">
          <span className="text-5xl block mb-3">
            {tab === "claimed" ? "🎟️" : tab === "pending" ? "⏳" : "📜"}
          </span>
          <p style={{ color: "#888" }}>
            {tab === "claimed" && "No confirmed +1s yet"}
            {tab === "pending" && "No pending requests"}
            {tab === "past" && "No past events"}
          </p>
          <p className="text-[13px] mt-1" style={{ color: "#555" }}>
            {tab === "claimed" && "Claim a +1 from the Discover feed!"}
            {tab === "pending" && "When you claim a +1, it'll show here until confirmed"}
            {tab === "past" && "Your attended events will appear here"}
          </p>
        </div>
      ) : (
        filteredClaims.map((claim, i) => {
          const event = claim.event;
          if (!event) return null;
          const gradient = GRADIENT_THEMES[event.gradient_index] || GRADIENT_THEMES[0];
          const category = CATEGORIES.find((c) => c.id === event.category);
          const isPast = tab === "past";

          if (tab === "claimed") {
            return (
              <div
                key={claim.id}
                onClick={() => router.push(`/event/${event.id}`)}
                className="rounded-2xl overflow-hidden mb-4 cursor-pointer"
                style={{
                  border: "1px solid rgba(255,255,255,0.06)",
                  animation: `slideUp 0.4s ease-out ${i * 0.1}s both`,
                }}
              >
                <div className="relative overflow-hidden" style={{ background: gradient, padding: "16px 16px 12px" }}>
                  <div className="absolute" style={{ top: -20, right: -20, width: 80, height: 80, borderRadius: "50%", background: "rgba(255,255,255,0.1)" }} />
                  <h4 className="text-[17px] font-bold relative z-[1]" style={{ fontFamily: "var(--font-display)" }}>
                    {event.title}
                  </h4>
                  <div className="text-xs mt-1.5 opacity-90 relative z-[1]">
                    📅 {new Date(event.event_date).toLocaleDateString()} · 🕐 {event.event_time}
                  </div>
                </div>
                <div className="flex justify-between items-center px-4 py-3" style={{ background: "rgba(20,20,30,0.95)" }}>
                  <div className="flex items-center gap-2">
                    <div
                      className="flex items-center justify-center text-[10px] font-bold"
                      style={{ width: 28, height: 28, borderRadius: "50%", background: gradient }}
                    >
                      {claim.host?.avatar_initials || "?"}
                    </div>
                    <span className="text-[13px]" style={{ color: "#AAA" }}>
                      Host: {claim.host?.full_name || "Host"}
                    </span>
                  </div>
                  <span
                    className="text-[11px] font-semibold px-2.5 py-1 rounded-[10px]"
                    style={{ background: "rgba(16,185,129,0.15)", color: "#10B981" }}
                  >
                    Confirmed ✓
                  </span>
                </div>
              </div>
            );
          }

          return (
            <div
              key={claim.id}
              onClick={() => router.push(`/event/${event.id}`)}
              className="flex items-center gap-3.5 py-3.5 cursor-pointer"
              style={{
                borderBottom: "1px solid rgba(255,255,255,0.04)",
                opacity: isPast ? 0.6 : 1,
                animation: `slideUp 0.4s ease-out ${i * 0.1}s both`,
              }}
            >
              <div
                className="flex items-center justify-center text-xl flex-shrink-0"
                style={{
                  width: 48, height: 48, borderRadius: 14,
                  background: gradient,
                  filter: isPast ? "grayscale(30%)" : "none",
                }}
              >
                {category?.emoji}
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-sm font-semibold truncate">{event.title}</div>
                <div className="text-xs mt-0.5" style={{ color: "#888" }}>
                  {new Date(event.event_date).toLocaleDateString()}
                </div>
              </div>
              <span
                className="text-[11px] font-semibold px-2.5 py-1 rounded-[10px]"
                style={{
                  background: claim.status === "pending"
                    ? "rgba(245,158,11,0.15)"
                    : "rgba(255,255,255,0.06)",
                  color: claim.status === "pending" ? "#F59E0B" : "#888",
                }}
              >
                {claim.status === "pending" ? "Pending" : isPast ? "Attended" : claim.status}
              </span>
            </div>
          );
        })
      )}
    </div>
  );
}
