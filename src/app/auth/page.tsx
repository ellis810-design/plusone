"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

export default function AuthPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);
  const supabase = createClient();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: {
        emailRedirectTo: `${window.location.origin}/auth/callback`,
        shouldCreateUser: true,
      },
    });

    setLoading(false);
    if (error) setError(error.message);
    else setSent(true);
  };

  return (
    <div
      className="min-h-screen flex items-center justify-center px-6"
      style={{ background: "#0A0A0F" }}
    >
      <div className="w-full max-w-[380px] relative z-10">
        <div className="text-center mb-10 animate-fade-in">
          <h1
            className="text-6xl font-extrabold mb-3"
            style={{
              fontFamily: "var(--font-display)",
              background: "linear-gradient(135deg, #A855F7, #EC4899, #F5C242)",
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
            }}
          >
            +1
          </h1>
          <p
            className="text-sm"
            style={{ fontFamily: "var(--font-mono)", color: "#888" }}
          >
            light up the room
          </p>
        </div>

        <div
          className="rounded-2xl p-6 animate-slide-up"
          style={{
            background: "rgba(255,255,255,0.04)",
            border: "1px solid rgba(255,255,255,0.06)",
            backdropFilter: "blur(20px)",
          }}
        >
          {sent ? (
            <div className="text-center py-6 animate-fade-in">
              <div className="text-5xl mb-4">✦</div>
              <h2
                className="text-xl font-bold mb-2"
                style={{ fontFamily: "var(--font-display)" }}
              >
                Check your inbox
              </h2>
              <p className="text-sm" style={{ color: "#AAA" }}>
                We sent a magic link to{" "}
                <span style={{ color: "#F5C242" }}>{email}</span>. Tap it on this
                device to sign in.
              </p>
              <button
                onClick={() => {
                  setSent(false);
                  setEmail("");
                }}
                className="mt-6 text-xs underline cursor-pointer bg-transparent border-none"
                style={{ color: "#888" }}
              >
                Use a different email
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label
                  className="block text-xs uppercase tracking-wider mb-2"
                  style={{ color: "#888" }}
                >
                  Email
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  required
                  autoFocus
                  className="w-full px-4 py-3.5 rounded-xl text-sm outline-none transition-all duration-300"
                  style={{
                    background: "rgba(255,255,255,0.06)",
                    border: "1px solid rgba(255,255,255,0.08)",
                    color: "#fff",
                  }}
                  onFocus={(e) =>
                    (e.target.style.borderColor = "rgba(168,85,247,0.4)")
                  }
                  onBlur={(e) =>
                    (e.target.style.borderColor = "rgba(255,255,255,0.08)")
                  }
                />
              </div>

              {error && (
                <p className="text-sm text-red-400 text-center">{error}</p>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3.5 rounded-xl font-bold text-base transition-all duration-300 cursor-pointer disabled:opacity-50 disabled:cursor-wait"
                style={{
                  background: loading
                    ? "rgba(168,85,247,0.3)"
                    : "linear-gradient(135deg, #A855F7, #EC4899)",
                  border: "none",
                  color: "#fff",
                  boxShadow: "0 8px 30px rgba(168,85,247,0.4)",
                }}
              >
                {loading ? "Sending magic link…" : "Send magic link"}
              </button>

              <p
                className="text-center text-[11px] pt-2"
                style={{ color: "#666", fontFamily: "var(--font-mono)" }}
              >
                Passwordless. No app store. No friction.
              </p>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
