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

  const handleGoogle = async () => {
    setError("");
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/auth/callback`,
      },
    });
    if (error) setError(error.message);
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
            <>
              <button
                type="button"
                onClick={handleGoogle}
                className="w-full py-3.5 rounded-xl text-sm font-semibold flex items-center justify-center gap-3 cursor-pointer mb-5"
                style={{
                  background: "rgba(255,255,255,0.08)",
                  border: "1px solid rgba(255,255,255,0.12)",
                  color: "#fff",
                  fontFamily: "var(--font-body)",
                }}
              >
                <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden>
                  <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" />
                  <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                  <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                  <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
                </svg>
                Continue with Google
              </button>

              <div className="flex items-center gap-3 mb-5">
                <div
                  className="flex-1 h-px"
                  style={{ background: "rgba(255,255,255,0.08)" }}
                />
                <span
                  className="text-[10px] uppercase tracking-wider"
                  style={{ color: "#555", fontFamily: "var(--font-mono)" }}
                >
                  or
                </span>
                <div
                  className="flex-1 h-px"
                  style={{ background: "rgba(255,255,255,0.08)" }}
                />
              </div>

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
            </>
          )}
        </div>
      </div>
    </div>
  );
}
