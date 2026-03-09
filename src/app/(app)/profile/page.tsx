"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { CATEGORIES, GRADIENT_THEMES } from "@/lib/constants";
import TrustBadge from "@/components/TrustBadge";
import type { Profile, Event } from "@/lib/types";

export default function ProfilePage() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [events, setEvents] = useState<Event[]>([]);
  const [activeTab, setActiveTab] = useState("shared");
  const [loading, setLoading] = useState(true);
  const router = useRouter();
  const supabase = createClient();

  useEffect(() => {
    async function load() {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data: prof } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", user.id)
        .single();
      if (prof) setProfile(prof);

      const { data: evts } = await supabase
        .from("events")
        .select("*, host:profiles!host_id(*)")
        .eq("host_id", user.id)
        .order("created_at", { ascending: false });
      if (evts) setEvents(evts);

      setLoading(false);
    }
    load();
  }, []);

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    router.push("/auth");
    router.refresh();
  };

  if (loading || !profile) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-4xl animate-pulse-slow">👤</div>
      </div>
    );
  }

  const memberYear = new Date(profile.created_at).getFullYear().toString();

  return (
    <div>
      {/* Header */}
      <div
        className="relative overflow-hidden"
        style={{
          background: "linear-gradient(135deg, rgba(168,85,247,0.3), rgba(236,72,153,0.3))",
          padding: "56px 20px 32px",
        }}
      >
        <div className="absolute" style={{ top: -50, right: -50, width: 200, height: 200, borderRadius: "50%", background: "rgba(255,255,255,0.05)" }} />

        <button
          onClick={() => router.push("/")}
          className="flex items-center justify-center cursor-pointer"
          style={{
            background: "rgba(0,0,0,0.3)", border: "none", color: "#fff",
            width: 40, height: 40, borderRadius: "50%", fontSize: 18,
          }}
        >
          ←
        </button>

        <div className="flex items-center gap-4 mt-5">
          <div
            className="flex items-center justify-center text-2xl font-bold"
            style={{
              width: 72, height: 72, borderRadius: "50%",
              background: "linear-gradient(135deg, #A855F7, #EC4899)",
              border: "3px solid rgba(255,255,255,0.2)",
            }}
          >
            {profile.avatar_initials || "?"}
          </div>
          <div>
            <h2 className="text-2xl font-extrabold" style={{ fontFamily: "var(--font-display)" }}>
              {profile.full_name}
            </h2>
            <div className="flex gap-2 items-center mt-1.5">
              <TrustBadge score={profile.trust_score} />
              <span className="text-xs" style={{ color: "#888" }}>Member since {memberYear}</span>
            </div>
          </div>
        </div>

        {/* Stats */}
        <div className="flex gap-6 mt-6">
          {[
            { value: profile.events_shared, label: "Shared" },
            { value: profile.events_claimed, label: "Claimed" },
            { value: profile.membership_tier.charAt(0).toUpperCase() + profile.membership_tier.slice(1), label: "Tier" },
          ].map((stat, i) => (
            <div key={i} className="text-center">
              <div className="text-[22px] font-bold">{stat.value}</div>
              <div className="text-[11px] uppercase tracking-wider" style={{ color: "#AAA" }}>{stat.label}</div>
            </div>
          ))}
        </div>
      </div>

      <div className="px-5 py-6">
        {/* Membership Card */}
        <div
          className="p-5 rounded-2xl relative overflow-hidden animate-slide-up"
          style={{
            background: "linear-gradient(135deg, #1a1a2e 0%, #16213e 100%)",
            border: "1px solid rgba(168,85,247,0.2)",
          }}
        >
          <div className="absolute" style={{ top: -30, right: -30, width: 120, height: 120, borderRadius: "50%", background: "rgba(168,85,247,0.1)" }} />
          <div className="flex justify-between items-start relative z-[1]">
            <div>
              <div className="text-[11px] uppercase tracking-[2px]" style={{ color: "#A855F7", fontFamily: "var(--font-mono)" }}>
                +1 {profile.membership_tier.charAt(0).toUpperCase() + profile.membership_tier.slice(1)} Membership
              </div>
              <div className="text-sm mt-2" style={{ color: "#AAA" }}>
                {profile.monthly_invites_remaining} of {profile.membership_tier === "pro" ? 12 : profile.membership_tier === "plus" ? 6 : 3} invites remaining
              </div>
            </div>
            <div
              className="text-xs font-bold px-3 py-1 rounded-xl"
              style={{ background: "linear-gradient(135deg, #A855F7, #EC4899)" }}
            >
              {profile.membership_tier.toUpperCase()}
            </div>
          </div>
          <div className="mt-4 rounded-lg h-2 overflow-hidden" style={{ background: "rgba(255,255,255,0.06)" }}>
            <div
              className="h-full rounded-lg transition-all duration-1000"
              style={{
                width: `${((profile.membership_tier === "pro" ? 12 : profile.membership_tier === "plus" ? 6 : 3) - profile.monthly_invites_remaining) / (profile.membership_tier === "pro" ? 12 : profile.membership_tier === "plus" ? 6 : 3) * 100}%`,
                background: "linear-gradient(135deg, #A855F7, #EC4899)",
              }}
            />
          </div>
          <div className="text-xs mt-2" style={{ color: "#666" }}>Resets next month</div>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 mt-6 rounded-[14px] p-1" style={{ background: "rgba(255,255,255,0.04)" }}>
          {["shared", "claimed", "saved"].map((t) => (
            <button
              key={t}
              onClick={() => setActiveTab(t)}
              className="flex-1 py-2.5 rounded-xl text-[13px] font-semibold cursor-pointer capitalize transition-all duration-200"
              style={{
                background: activeTab === t ? "rgba(168,85,247,0.2)" : "transparent",
                border: "none",
                color: activeTab === t ? "#D8B4FE" : "#666",
                fontFamily: "var(--font-body)",
              }}
            >
              {t}
            </button>
          ))}
        </div>

        {/* Events list */}
        <div className="mt-4">
          {activeTab === "shared" && events.length === 0 && (
            <div className="text-center py-8" style={{ color: "#666" }}>
              <p className="text-sm">No events shared yet</p>
            </div>
          )}
          {events.map((event, i) => {
            const gradient = GRADIENT_THEMES[event.gradient_index] || GRADIENT_THEMES[0];
            const category = CATEGORIES.find((c) => c.id === event.category);
            return (
              <div
                key={event.id}
                onClick={() => router.push(`/event/${event.id}`)}
                className="flex items-center gap-3.5 py-3.5 cursor-pointer"
                style={{
                  borderBottom: "1px solid rgba(255,255,255,0.04)",
                  animation: `slideUp 0.4s ease-out ${i * 0.1}s both`,
                }}
              >
                <div
                  className="flex items-center justify-center text-[22px] flex-shrink-0"
                  style={{ width: 52, height: 52, borderRadius: 14, background: gradient }}
                >
                  {category?.emoji}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-semibold truncate">{event.title}</div>
                  <div className="text-xs mt-0.5" style={{ color: "#888" }}>
                    {new Date(event.event_date).toLocaleDateString()} · {event.event_time}
                  </div>
                </div>
                <span
                  className="text-[11px] font-semibold px-2.5 py-1 rounded-[10px]"
                  style={{
                    background: event.status === "active" ? "rgba(16,185,129,0.15)" : "rgba(255,255,255,0.06)",
                    color: event.status === "active" ? "#10B981" : "#888",
                  }}
                >
                  {event.status === "active" ? "Active" : event.status}
                </span>
              </div>
            );
          })}
        </div>

        {/* Settings Links */}
        <div className="mt-8">
          {["Account Settings", "Notification Preferences", "Payment & Subscription", "Help & Support", "Invite Friends"].map((item) => (
            <div
              key={item}
              className="flex justify-between items-center py-4 cursor-pointer text-sm"
              style={{
                borderBottom: "1px solid rgba(255,255,255,0.04)",
                color: "#CCC",
              }}
            >
              <span>{item}</span>
              <span style={{ color: "#666" }}>→</span>
            </div>
          ))}

          <button
            onClick={handleSignOut}
            className="w-full mt-6 py-3.5 rounded-xl text-sm font-semibold cursor-pointer"
            style={{
              background: "rgba(239,68,68,0.1)",
              border: "1px solid rgba(239,68,68,0.2)",
              color: "#EF4444",
            }}
          >
            Sign Out
          </button>
        </div>
      </div>
    </div>
  );
}
