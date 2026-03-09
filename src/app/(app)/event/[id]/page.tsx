"use client";

import { useState, useEffect, use } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { CATEGORIES, GRADIENT_THEMES } from "@/lib/constants";
import TrustBadge from "@/components/TrustBadge";
import type { Event } from "@/lib/types";

function ConfettiOverlay() {
  const pieces = Array.from({ length: 50 });
  const colors = ["#A855F7", "#EC4899", "#F59E0B", "#10B981", "#3B82F6", "#F43F5E"];

  return (
    <div className="fixed inset-0 z-[200] pointer-events-none">
      {pieces.map((_, i) => (
        <div
          key={i}
          style={{
            position: "absolute",
            left: `${Math.random() * 100}%`,
            top: -20,
            width: Math.random() * 10 + 5,
            height: Math.random() * 10 + 5,
            background: colors[Math.floor(Math.random() * colors.length)],
            borderRadius: Math.random() > 0.5 ? "50%" : "2px",
            animation: `confettiFall ${Math.random() * 2 + 2}s ease-out ${Math.random() * 0.5}s forwards`,
          }}
        />
      ))}
    </div>
  );
}

export default function EventDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [event, setEvent] = useState<Event | null>(null);
  const [claiming, setClaiming] = useState(false);
  const [claimed, setClaimed] = useState(false);
  const [showConfetti, setShowConfetti] = useState(false);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const router = useRouter();
  const supabase = createClient();

  useEffect(() => {
    async function load() {
      const { data } = await supabase
        .from("events")
        .select("*, host:profiles!host_id(*)")
        .eq("id", id)
        .single();

      if (data) setEvent(data);

      const { data: { user } } = await supabase.auth.getUser();
      if (user && data) {
        const { data: existingClaim } = await supabase
          .from("claims")
          .select("id")
          .eq("event_id", data.id)
          .eq("claimer_id", user.id)
          .maybeSingle();
        if (existingClaim) setClaimed(true);
      }

      setLoading(false);
    }
    load();
  }, [id]);

  const handleClaim = async () => {
    setClaiming(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user || !event) { setClaiming(false); return; }

    const { error } = await supabase.from("claims").insert({
      event_id: event.id,
      claimer_id: user.id,
      host_id: event.host_id,
      message: message,
      status: "pending",
    });

    if (!error) {
      setClaiming(false);
      setClaimed(true);
      setShowConfetti(true);
      setTimeout(() => setShowConfetti(false), 3000);
    } else {
      setClaiming(false);
    }
  };

  if (loading || !event) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-4xl animate-pulse-slow">✨</div>
      </div>
    );
  }

  const gradient = GRADIENT_THEMES[event.gradient_index] || GRADIENT_THEMES[0];
  const category = CATEGORIES.find((c) => c.id === event.category);

  return (
    <div>
      {showConfetti && <ConfettiOverlay />}

      {/* Hero */}
      <div
        className="relative overflow-hidden"
        style={{ background: gradient, padding: "56px 20px 32px" }}
      >
        <div className="absolute" style={{ top: -50, right: -50, width: 200, height: 200, borderRadius: "50%", background: "rgba(255,255,255,0.1)" }} />
        <div className="absolute" style={{ bottom: -40, left: -30, width: 150, height: 150, borderRadius: "50%", background: "rgba(255,255,255,0.08)" }} />

        <button
          onClick={() => router.back()}
          className="relative z-[1] flex items-center justify-center cursor-pointer"
          style={{
            background: "rgba(0,0,0,0.3)",
            border: "none",
            color: "#fff",
            width: 40,
            height: 40,
            borderRadius: "50%",
            fontSize: 18,
            backdropFilter: "blur(10px)",
          }}
        >
          ←
        </button>

        <div className="relative z-[1] mt-5">
          <span
            className="text-xs font-semibold uppercase tracking-wider"
            style={{ background: "rgba(0,0,0,0.3)", padding: "4px 14px", borderRadius: 20 }}
          >
            {category?.emoji} {event.category}
          </span>
          <h1
            className="mt-3 text-[28px] leading-tight"
            style={{
              fontFamily: "var(--font-display)",
              fontWeight: 800,
              textShadow: "0 2px 20px rgba(0,0,0,0.3)",
            }}
          >
            {event.title}
          </h1>
        </div>
      </div>

      {/* Content */}
      <div className="px-5 py-6">
        {/* Quick Info Grid */}
        <div className="grid grid-cols-2 gap-3 animate-slide-up" style={{ animationDelay: "0.1s" }}>
          {[
            { icon: "📅", label: "Date", value: new Date(event.event_date).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) },
            { icon: "🕐", label: "Time", value: event.event_time },
            { icon: "📍", label: "Location", value: event.location_name.split(",")[0] },
            { icon: "👔", label: "Dress Code", value: event.dress_code },
          ].map((info, i) => (
            <div
              key={i}
              className="rounded-2xl p-3.5"
              style={{
                background: "rgba(255,255,255,0.04)",
                border: "1px solid rgba(255,255,255,0.06)",
              }}
            >
              <span className="text-xl">{info.icon}</span>
              <div className="text-[11px] mt-1.5 uppercase tracking-wider" style={{ color: "#888" }}>{info.label}</div>
              <div className="text-sm font-semibold mt-0.5">{info.value}</div>
            </div>
          ))}
        </div>

        {/* Host Section */}
        <div
          className="mt-6 p-5 rounded-2xl animate-slide-up"
          style={{
            background: "rgba(255,255,255,0.04)",
            border: "1px solid rgba(255,255,255,0.06)",
            animationDelay: "0.2s",
          }}
        >
          <div className="text-[11px] uppercase tracking-wider mb-3" style={{ color: "#888" }}>Your Host</div>
          <div className="flex items-center gap-3">
            <div
              className="flex items-center justify-center text-base font-bold"
              style={{ width: 48, height: 48, borderRadius: "50%", background: gradient }}
            >
              {event.host?.avatar_initials || "?"}
            </div>
            <div className="flex-1">
              <div className="text-base font-bold">{event.host?.full_name || "Host"}</div>
              <div className="flex gap-2 items-center mt-1">
                <TrustBadge score={event.host?.trust_score || 5} />
                <span className="text-xs" style={{ color: "#888" }}>{event.host?.events_shared || 0} events shared</span>
              </div>
            </div>
          </div>
          <div
            className="mt-4 p-4 rounded-xl text-sm leading-relaxed italic"
            style={{
              background: "rgba(168,85,247,0.08)",
              border: "1px solid rgba(168,85,247,0.15)",
              color: "#CCC",
            }}
          >
            &ldquo;{event.plus_one_note}&rdquo;
          </div>
        </div>

        {/* About */}
        <div className="mt-6 animate-slide-up" style={{ animationDelay: "0.3s" }}>
          <div className="text-[11px] uppercase tracking-wider mb-3" style={{ color: "#888" }}>About This Event</div>
          <p className="text-[15px] leading-relaxed" style={{ color: "#CCC" }}>{event.description}</p>
        </div>

        {/* Vibes */}
        {event.vibes && event.vibes.length > 0 && (
          <div className="mt-6 animate-slide-up" style={{ animationDelay: "0.4s" }}>
            <div className="text-[11px] uppercase tracking-wider mb-3" style={{ color: "#888" }}>The Vibe</div>
            <div className="flex flex-wrap gap-2">
              {event.vibes.map((vibe, i) => (
                <span
                  key={i}
                  className="text-[13px]"
                  style={{
                    background: "rgba(255,255,255,0.06)",
                    padding: "8px 14px",
                    borderRadius: 20,
                    color: "#DDD",
                    border: "1px solid rgba(255,255,255,0.08)",
                  }}
                >
                  {vibe}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Message to Host */}
        {!claimed && (
          <div className="mt-6 animate-slide-up" style={{ animationDelay: "0.5s" }}>
            <div className="text-[11px] uppercase tracking-wider mb-3" style={{ color: "#888" }}>Message to Host</div>
            <textarea
              placeholder="Tell them why you'd be a great +1..."
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              rows={3}
              className="w-full p-4 rounded-2xl text-sm outline-none resize-none leading-relaxed"
              style={{
                background: "rgba(255,255,255,0.04)",
                border: "1px solid rgba(255,255,255,0.08)",
                color: "#fff",
                fontFamily: "var(--font-body)",
              }}
              onFocus={(e) => (e.target.style.borderColor = "rgba(168,85,247,0.4)")}
              onBlur={(e) => (e.target.style.borderColor = "rgba(255,255,255,0.08)")}
            />
          </div>
        )}

        {/* Claim Button */}
        <div className="mt-8 animate-slide-up" style={{ animationDelay: "0.6s" }}>
          {claimed ? (
            <div
              className="text-center p-6 rounded-2xl animate-scale-in"
              style={{
                background: "rgba(16,185,129,0.1)",
                border: "1px solid rgba(16,185,129,0.3)",
              }}
            >
              <div className="text-5xl mb-2">🎉</div>
              <div className="text-xl font-bold" style={{ fontFamily: "var(--font-display)" }}>
                You&apos;re In!
              </div>
              <p className="text-sm mt-2" style={{ color: "#AAA" }}>
                {event.host?.full_name?.split(" ")[0] || "The host"} will receive your request. Check your messages for confirmation.
              </p>
            </div>
          ) : (
            <button
              onClick={handleClaim}
              disabled={claiming}
              className="w-full py-[18px] px-6 rounded-2xl text-lg font-bold cursor-pointer transition-all duration-300 disabled:cursor-wait"
              style={{
                background: claiming
                  ? "rgba(168,85,247,0.3)"
                  : "linear-gradient(135deg, #A855F7, #EC4899)",
                border: "none",
                color: "#fff",
                fontFamily: "var(--font-body)",
                boxShadow: "0 8px 30px rgba(168,85,247,0.4)",
                animation: claiming ? "pulse 1s ease-in-out infinite" : "none",
              }}
            >
              {claiming ? "✨ Sending Request..." : "🎟️ Claim This +1"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
