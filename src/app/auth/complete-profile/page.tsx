"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { REFERRAL_STORAGE_KEY } from "@/app/join/page";

const HANDLE_PATTERN = /^[a-z0-9_]{3,20}$/;

export default function CompleteProfilePage() {
  const [handle, setHandle] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [city, setCity] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [bootstrapping, setBootstrapping] = useState(true);
  const router = useRouter();
  const supabase = createClient();

  useEffect(() => {
    (async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        router.replace("/auth");
        return;
      }
      const { data: existing } = await supabase
        .from("profiles")
        .select("handle")
        .eq("id", user.id)
        .maybeSingle();
      if (existing) {
        router.replace("/");
        return;
      }
      const meta = (user.user_metadata ?? {}) as { full_name?: string };
      if (meta.full_name) setDisplayName(meta.full_name);
      setBootstrapping(false);
    })();
  }, [router, supabase]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    const normalized = handle.trim().toLowerCase();
    if (!HANDLE_PATTERN.test(normalized)) {
      setError("Handle must be 3–20 chars: a–z, 0–9, underscore.");
      return;
    }
    if (!displayName.trim()) {
      setError("Pick a display name.");
      return;
    }

    setLoading(true);
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      setLoading(false);
      router.replace("/auth");
      return;
    }

    // Look up referrer if the friend arrived via /join?ref=CODE.
    let referredBy: string | null = null;
    try {
      const code = window.localStorage.getItem(REFERRAL_STORAGE_KEY);
      if (code) {
        const { data: referrer } = await supabase
          .from("profiles")
          .select("id")
          .eq("referral_code", code)
          .maybeSingle<{ id: string }>();
        if (referrer?.id && referrer.id !== user.id) {
          referredBy = referrer.id;
        }
        window.localStorage.removeItem(REFERRAL_STORAGE_KEY);
      }
    } catch {
      /* private mode — referral attribution skipped */
    }

    const { error: insertErr } = await supabase.from("profiles").insert({
      id: user.id,
      handle: normalized,
      display_name: displayName.trim(),
      city: city.trim() || null,
      referred_by: referredBy,
    });

    setLoading(false);
    if (insertErr) {
      if (insertErr.code === "23505") {
        setError("That handle is taken. Try another.");
      } else {
        setError(insertErr.message);
      }
      return;
    }
    router.replace("/");
    router.refresh();
  };

  if (bootstrapping) {
    return (
      <div
        className="min-h-screen flex items-center justify-center"
        style={{ background: "#0A0A0F" }}
      >
        <div className="text-4xl animate-pulse-slow">✦</div>
      </div>
    );
  }

  return (
    <div
      className="min-h-screen flex items-center justify-center px-6"
      style={{ background: "#0A0A0F" }}
    >
      <div className="w-full max-w-[380px]">
        <div className="text-center mb-8 animate-fade-in">
          <div className="text-5xl mb-3">✦</div>
          <h1
            className="text-[26px] font-extrabold"
            style={{ fontFamily: "var(--font-display)" }}
          >
            Claim your handle
          </h1>
          <p className="text-sm mt-1.5" style={{ color: "#888" }}>
            This is how inviters will find you.
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="rounded-2xl p-6 space-y-4 animate-slide-up"
          style={{
            background: "rgba(255,255,255,0.04)",
            border: "1px solid rgba(255,255,255,0.06)",
          }}
        >
          <div>
            <label
              className="block text-xs uppercase tracking-wider mb-2"
              style={{ color: "#888" }}
            >
              Handle
            </label>
            <div className="flex items-center">
              <span
                className="px-3 py-3.5 text-sm rounded-l-xl"
                style={{
                  color: "#666",
                  background: "rgba(255,255,255,0.04)",
                  border: "1px solid rgba(255,255,255,0.08)",
                  borderRight: "none",
                }}
              >
                @
              </span>
              <input
                type="text"
                value={handle}
                onChange={(e) =>
                  setHandle(e.target.value.toLowerCase().replace(/\s/g, ""))
                }
                placeholder="amanda"
                className="flex-1 px-3 py-3.5 rounded-r-xl text-sm outline-none"
                style={{
                  background: "rgba(255,255,255,0.06)",
                  border: "1px solid rgba(255,255,255,0.08)",
                  color: "#fff",
                }}
                autoFocus
              />
            </div>
          </div>

          <div>
            <label
              className="block text-xs uppercase tracking-wider mb-2"
              style={{ color: "#888" }}
            >
              Display Name
            </label>
            <input
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="Amanda Lee"
              required
              className="w-full px-4 py-3.5 rounded-xl text-sm outline-none"
              style={{
                background: "rgba(255,255,255,0.06)",
                border: "1px solid rgba(255,255,255,0.08)",
                color: "#fff",
              }}
            />
          </div>

          <div>
            <label
              className="block text-xs uppercase tracking-wider mb-2"
              style={{ color: "#888" }}
            >
              City <span style={{ color: "#555" }}>(optional)</span>
            </label>
            <input
              type="text"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="Atlanta"
              className="w-full px-4 py-3.5 rounded-xl text-sm outline-none"
              style={{
                background: "rgba(255,255,255,0.06)",
                border: "1px solid rgba(255,255,255,0.08)",
                color: "#fff",
              }}
            />
          </div>

          {error && <p className="text-sm text-red-400">{error}</p>}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 rounded-xl font-bold text-base cursor-pointer disabled:opacity-50"
            style={{
              background: "linear-gradient(135deg, #A855F7, #EC4899)",
              border: "none",
              color: "#fff",
              boxShadow: "0 8px 30px rgba(168,85,247,0.4)",
            }}
          >
            {loading ? "Claiming…" : "Light it up"}
          </button>
        </form>
      </div>
    </div>
  );
}
