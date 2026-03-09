"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { CATEGORIES } from "@/lib/constants";
import EventCard from "@/components/EventCard";
import type { Event, Profile } from "@/lib/types";

export default function DiscoverPage() {
  const [events, setEvents] = useState<Event[]>([]);
  const [activeCategory, setActiveCategory] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();
  const supabase = createClient();

  useEffect(() => {
    async function load() {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        const { data: prof } = await supabase
          .from("profiles")
          .select("*")
          .eq("id", user.id)
          .single();
        if (prof) setProfile(prof);
      }

      const { data } = await supabase
        .from("events")
        .select("*, host:profiles!host_id(*)")
        .eq("status", "active")
        .gte("event_date", new Date().toISOString().split("T")[0])
        .order("event_date", { ascending: true });

      if (data) setEvents(data);
      setLoading(false);
    }
    load();
  }, []);

  const filtered = events.filter((e) => {
    const matchCat = activeCategory === "all" || e.category === activeCategory;
    const matchSearch =
      e.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      e.location_name.toLowerCase().includes(searchQuery.toLowerCase());
    return matchCat && matchSearch;
  });

  return (
    <div>
      {/* Header */}
      <div className="px-5 pt-14">
        <div className="flex justify-between items-center">
          <div>
            <h1
              className="text-[32px] font-extrabold animate-fade-in"
              style={{
                fontFamily: "var(--font-display)",
                background: "linear-gradient(135deg, #A855F7, #EC4899, #F43F5E)",
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
              }}
            >
              +1
            </h1>
            <p
              className="text-sm mt-0.5"
              style={{
                fontFamily: "var(--font-mono)",
                color: "#888",
                animation: "fadeIn 1s ease-out 0.2s both",
              }}
            >
              unlock rooms you didn&apos;t know existed
            </p>
          </div>
          <div
            onClick={() => router.push("/profile")}
            className="flex items-center justify-center text-sm font-bold cursor-pointer"
            style={{
              width: 42,
              height: 42,
              borderRadius: "50%",
              background: "linear-gradient(135deg, #A855F7, #EC4899)",
              animation: "bounceIn 0.6s ease-out 0.3s both",
            }}
          >
            {profile?.avatar_initials || "?"}
          </div>
        </div>

        {/* Search */}
        <div className="mt-5 relative" style={{ animation: "slideUp 0.6s ease-out 0.2s both" }}>
          <input
            type="text"
            placeholder="Search events, venues, vibes..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full py-3.5 pl-11 pr-5 rounded-2xl text-sm outline-none transition-all duration-300"
            style={{
              background: "rgba(255,255,255,0.06)",
              border: "1px solid rgba(255,255,255,0.08)",
              color: "#fff",
              fontFamily: "var(--font-body)",
            }}
            onFocus={(e) => { e.target.style.borderColor = "rgba(168,85,247,0.4)"; e.target.style.background = "rgba(255,255,255,0.08)"; }}
            onBlur={(e) => { e.target.style.borderColor = "rgba(255,255,255,0.08)"; e.target.style.background = "rgba(255,255,255,0.06)"; }}
          />
          <span className="absolute left-4 top-1/2 -translate-y-1/2 text-base">🔍</span>
        </div>

        {/* Category Pills */}
        <div
          className="flex gap-2 mt-5 overflow-x-auto pb-1"
          style={{
            animation: "slideUp 0.6s ease-out 0.3s both",
            scrollbarWidth: "none",
          }}
        >
          {CATEGORIES.map((cat) => {
            const isActive = activeCategory === cat.id;
            return (
              <button
                key={cat.id}
                onClick={() => setActiveCategory(cat.id)}
                className="text-[13px] font-semibold cursor-pointer whitespace-nowrap transition-all duration-300"
                style={{
                  background: isActive
                    ? "linear-gradient(135deg, #A855F7, #EC4899)"
                    : "rgba(255,255,255,0.06)",
                  border: "none",
                  padding: "8px 16px",
                  borderRadius: 20,
                  color: isActive ? "#fff" : "#999",
                  fontFamily: "var(--font-body)",
                  boxShadow: isActive ? "0 4px 15px rgba(168,85,247,0.3)" : "none",
                }}
              >
                {cat.emoji} {cat.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Featured Banner */}
      <div
        className="mx-5 mt-6 p-5 rounded-2xl relative overflow-hidden"
        style={{
          background: "linear-gradient(135deg, rgba(168,85,247,0.2), rgba(236,72,153,0.2))",
          border: "1px solid rgba(168,85,247,0.2)",
          animation: "slideUp 0.6s ease-out 0.4s both",
        }}
      >
        <div
          className="absolute animate-pulse-slow"
          style={{ top: -10, right: -10, fontSize: 60, opacity: 0.15 }}
        >
          🎟️
        </div>
        <h3 className="text-base font-bold" style={{ fontFamily: "var(--font-body)" }}>
          🔥 {events.length} +1 invite{events.length !== 1 ? "s" : ""} available near you
        </h3>
        <p className="text-[13px] mt-1" style={{ color: "#AAA" }}>
          Atlanta is buzzing this week. Claim your spot before they&apos;re gone!
        </p>
      </div>

      {/* Event Cards */}
      <div className="px-5 pt-5 flex flex-col gap-4">
        {loading ? (
          <div className="text-center py-10">
            <div className="text-4xl mb-3 animate-pulse-slow">✨</div>
            <p style={{ color: "#888" }}>Loading events...</p>
          </div>
        ) : filtered.length > 0 ? (
          filtered.map((event, i) => (
            <EventCard
              key={event.id}
              event={event}
              onClick={() => router.push(`/event/${event.id}`)}
              delay={0.1 * i + 0.5}
            />
          ))
        ) : (
          <div className="text-center py-10" style={{ color: "#666" }}>
            <span className="text-5xl block mb-3">🔍</span>
            <p style={{ fontFamily: "var(--font-body)" }}>
              No events match your vibe... yet
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
