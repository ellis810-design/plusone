"use client";

// Inline expandable panel inside Profile Settings. Shows the user's
// referral link, a copy / share button, and a stats line ("X friends
// joined · +Y sparks"). Day 5 deliverable for the invite-to-app feature.

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { SPARKS_RULES } from "@/lib/constants";

interface Props {
  referralCode: string;
}

export default function InviteFriendsPanel({ referralCode }: Props) {
  const [open, setOpen] = useState(false);
  const [count, setCount] = useState<number | null>(null);
  const [copied, setCopied] = useState(false);

  const link =
    typeof window === "undefined"
      ? `/join?ref=${referralCode}`
      : `${window.location.origin}/join?ref=${referralCode}`;

  useEffect(() => {
    if (!open || count !== null) return;
    const supabase = createClient();
    (async () => {
      // referred_by points at MY profile id, but we don't know it from
      // referralCode alone — look up our own id via the code.
      const { data: me } = await supabase
        .from("profiles")
        .select("id")
        .eq("referral_code", referralCode)
        .maybeSingle<{ id: string }>();
      if (!me) {
        setCount(0);
        return;
      }
      const { count: n } = await supabase
        .from("profiles")
        .select("id", { count: "exact", head: true })
        .eq("referred_by", me.id);
      setCount(n ?? 0);
    })();
  }, [open, count, referralCode]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      /* clipboard blocked — fall through to native share */
    }
  };

  const share = async () => {
    if (
      typeof navigator !== "undefined" &&
      typeof navigator.share === "function"
    ) {
      try {
        await navigator.share({
          title: "+1",
          text: "Come light up rooms with me on +1.",
          url: link,
        });
        return;
      } catch {
        /* user cancelled or unsupported — fall back to copy */
      }
    }
    void copy();
  };

  const earned = (count ?? 0) * SPARKS_RULES.referral_inviter;

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="w-full flex justify-between items-center py-4 cursor-pointer text-sm bg-transparent border-0 text-left"
        style={{
          borderBottom: "1px solid rgba(255,255,255,0.04)",
          color: "#CCC",
          fontFamily: "var(--font-body)",
        }}
      >
        <span className="flex items-center gap-2">
          <span style={{ color: "#F5C242" }}>✦</span>
          Invite Friends
          <span
            className="text-[10px] uppercase tracking-[1.5px] ml-1 px-1.5 py-0.5 rounded"
            style={{
              color: "#F0C97A",
              background: "rgba(245,194,66,0.08)",
              border: "1px solid rgba(245,194,66,0.25)",
              fontFamily: "var(--font-mono)",
            }}
          >
            +{SPARKS_RULES.referral_inviter}
          </span>
        </span>
        <span style={{ color: "#666" }}>{open ? "↓" : "→"}</span>
      </button>

      {open && (
        <div
          className="px-1 py-4"
          style={{
            borderBottom: "1px solid rgba(255,255,255,0.04)",
            animation: "slideUp 0.3s ease-out",
          }}
        >
          <p className="text-[13px]" style={{ color: "#CCC" }}>
            Send your link. They get{" "}
            <span style={{ color: "#F5C242" }}>
              {SPARKS_RULES.referral_invitee} sparks
            </span>{" "}
            to start. You earn{" "}
            <span style={{ color: "#F5C242" }}>
              {SPARKS_RULES.referral_inviter} sparks
            </span>{" "}
            the moment they claim a handle.
          </p>

          <div
            className="mt-3 rounded-xl p-3 flex items-center gap-2"
            style={{
              background: "rgba(255,255,255,0.04)",
              border: "1px solid rgba(255,255,255,0.06)",
            }}
          >
            <code
              className="flex-1 text-[12px] truncate"
              style={{ color: "#F0C97A", fontFamily: "var(--font-mono)" }}
            >
              {link}
            </code>
            <button
              type="button"
              onClick={copy}
              className="text-[11px] uppercase tracking-wider px-2.5 py-1 rounded-lg cursor-pointer flex-shrink-0"
              style={{
                background: copied
                  ? "rgba(16,185,129,0.15)"
                  : "rgba(168,85,247,0.15)",
                color: copied ? "#34D399" : "#D8B4FE",
                border: `1px solid ${
                  copied ? "rgba(16,185,129,0.4)" : "rgba(168,85,247,0.4)"
                }`,
                fontFamily: "var(--font-mono)",
              }}
            >
              {copied ? "Copied!" : "Copy"}
            </button>
          </div>

          <button
            type="button"
            onClick={share}
            className="w-full mt-3 py-3 rounded-xl text-sm font-semibold cursor-pointer"
            style={{
              background: "linear-gradient(135deg, #A855F7, #EC4899)",
              border: "none",
              color: "#fff",
              fontFamily: "var(--font-body)",
            }}
          >
            ✦ Share my link
          </button>

          <div
            className="mt-4 flex items-center justify-between text-[12px]"
            style={{ fontFamily: "var(--font-mono)", color: "#888" }}
          >
            <span>
              {count === null
                ? "…"
                : `${count} friend${count === 1 ? "" : "s"} joined via you`}
            </span>
            {count !== null && (
              <span style={{ color: "#F0C97A" }}>
                +{earned.toLocaleString()} sparks
              </span>
            )}
          </div>
        </div>
      )}
    </>
  );
}
