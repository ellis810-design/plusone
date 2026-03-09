"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { CATEGORIES, GRADIENT_THEMES, VIBE_OPTIONS } from "@/lib/constants";

export default function PostPage() {
  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState({
    title: "",
    date: "",
    time: "",
    location: "",
    category: "",
    dressCode: "",
    description: "",
    note: "",
    vibes: [] as string[],
  });
  const [posted, setPosted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const router = useRouter();
  const supabase = createClient();

  const toggleVibe = (vibe: string) => {
    setFormData((prev) => ({
      ...prev,
      vibes: prev.vibes.includes(vibe)
        ? prev.vibes.filter((v) => v !== vibe)
        : [...prev.vibes, vibe],
    }));
  };

  const handlePost = async () => {
    setSubmitting(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { setSubmitting(false); return; }

    const { error } = await supabase.from("events").insert({
      host_id: user.id,
      title: formData.title,
      event_date: formData.date,
      event_time: formData.time,
      location_name: formData.location,
      category: formData.category || "networking",
      dress_code: formData.dressCode || "Casual",
      description: formData.description,
      plus_one_note: formData.note,
      vibes: formData.vibes,
      gradient_index: Math.floor(Math.random() * GRADIENT_THEMES.length),
      status: "active",
    });

    setSubmitting(false);
    if (!error) setPosted(true);
  };

  if (posted) {
    return (
      <div className="flex flex-col items-center justify-center px-10 min-h-[80vh]">
        <div className="text-center animate-bounce-in">
          <div className="text-7xl mb-4">🎉</div>
          <h2 className="text-[28px] font-extrabold" style={{ fontFamily: "var(--font-display)" }}>
            +1 Posted!
          </h2>
          <p className="text-[15px] leading-relaxed mt-3" style={{ color: "#AAA" }}>
            Your invite is now live. We&apos;ll notify you when someone wants to claim your +1.
          </p>
          <button
            onClick={() => router.push("/")}
            className="mt-8 px-8 py-3.5 rounded-2xl font-semibold text-base cursor-pointer"
            style={{
              background: "linear-gradient(135deg, #A855F7, #EC4899)",
              border: "none",
              color: "#fff",
              fontFamily: "var(--font-body)",
            }}
          >
            Back to Discover
          </button>
        </div>
      </div>
    );
  }

  const InputField = ({
    label, icon, placeholder, field, multiline,
  }: {
    label: string; icon: string; placeholder: string; field: keyof typeof formData; multiline?: boolean;
  }) => (
    <div className="mb-4">
      <label className="block text-xs uppercase tracking-wider mb-2" style={{ color: "#888" }}>
        {icon} {label}
      </label>
      {multiline ? (
        <textarea
          placeholder={placeholder}
          value={formData[field] as string}
          onChange={(e) => setFormData((prev) => ({ ...prev, [field]: e.target.value }))}
          rows={3}
          className="w-full p-3.5 rounded-[14px] text-sm outline-none resize-none"
          style={{
            background: "rgba(255,255,255,0.04)",
            border: "1px solid rgba(255,255,255,0.08)",
            color: "#fff",
            fontFamily: "var(--font-body)",
          }}
          onFocus={(e) => (e.target.style.borderColor = "rgba(168,85,247,0.4)")}
          onBlur={(e) => (e.target.style.borderColor = "rgba(255,255,255,0.08)")}
        />
      ) : (
        <input
          type={field === "date" ? "date" : "text"}
          placeholder={placeholder}
          value={formData[field] as string}
          onChange={(e) => setFormData((prev) => ({ ...prev, [field]: e.target.value }))}
          className="w-full p-3.5 rounded-[14px] text-sm outline-none"
          style={{
            background: "rgba(255,255,255,0.04)",
            border: "1px solid rgba(255,255,255,0.08)",
            color: "#fff",
            fontFamily: "var(--font-body)",
          }}
          onFocus={(e) => (e.target.style.borderColor = "rgba(168,85,247,0.4)")}
          onBlur={(e) => (e.target.style.borderColor = "rgba(255,255,255,0.08)")}
        />
      )}
    </div>
  );

  return (
    <div className="px-5 pt-14 pb-5">
      {/* Header */}
      <div className="flex items-center gap-4 mb-8">
        <button
          onClick={() => router.push("/")}
          className="flex items-center justify-center cursor-pointer"
          style={{
            background: "rgba(255,255,255,0.06)",
            border: "none",
            color: "#fff",
            width: 40,
            height: 40,
            borderRadius: "50%",
            fontSize: 18,
          }}
        >
          ←
        </button>
        <div>
          <h2 className="text-2xl font-extrabold" style={{ fontFamily: "var(--font-display)" }}>
            Share a +1
          </h2>
          <p className="text-[13px] mt-0.5" style={{ color: "#888" }}>
            Give someone access to an amazing experience
          </p>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="flex gap-2 mb-8">
        {[1, 2, 3].map((s) => (
          <div
            key={s}
            className="flex-1 h-1 rounded-sm transition-all duration-300"
            style={{
              background: s <= step
                ? "linear-gradient(135deg, #A855F7, #EC4899)"
                : "rgba(255,255,255,0.08)",
            }}
          />
        ))}
      </div>

      {/* Step 1 */}
      {step === 1 && (
        <div style={{ animation: "slideUp 0.4s ease-out" }}>
          <InputField label="Event Name" icon="🎪" placeholder="e.g., Atlanta Tech Gala 2026" field="title" />
          <div className="grid grid-cols-2 gap-3">
            <InputField label="Date" icon="📅" placeholder="YYYY-MM-DD" field="date" />
            <InputField label="Time" icon="🕐" placeholder="7:00 PM" field="time" />
          </div>
          <InputField label="Location" icon="📍" placeholder="The Gathering Spot, Atlanta" field="location" />

          <div className="mb-4">
            <label className="block text-xs uppercase tracking-wider mb-2" style={{ color: "#888" }}>
              🏷️ Category
            </label>
            <div className="flex flex-wrap gap-2">
              {CATEGORIES.filter((c) => c.id !== "all").map((cat) => (
                <button
                  key={cat.id}
                  onClick={() => setFormData((prev) => ({ ...prev, category: cat.id }))}
                  className="text-[13px] cursor-pointer"
                  style={{
                    background: formData.category === cat.id
                      ? "linear-gradient(135deg, #A855F7, #EC4899)"
                      : "rgba(255,255,255,0.06)",
                    border: "none",
                    padding: "8px 14px",
                    borderRadius: 14,
                    color: formData.category === cat.id ? "#fff" : "#999",
                    fontFamily: "var(--font-body)",
                  }}
                >
                  {cat.emoji} {cat.label}
                </button>
              ))}
            </div>
          </div>

          <button
            onClick={() => setStep(2)}
            className="w-full p-4 rounded-2xl mt-4 font-semibold text-base cursor-pointer"
            style={{
              background: "linear-gradient(135deg, #A855F7, #EC4899)",
              border: "none",
              color: "#fff",
              fontFamily: "var(--font-body)",
            }}
          >
            Continue →
          </button>
        </div>
      )}

      {/* Step 2 */}
      {step === 2 && (
        <div style={{ animation: "slideUp 0.4s ease-out" }}>
          <InputField label="Dress Code" icon="👔" placeholder="Black Tie Optional, Smart Casual..." field="dressCode" />
          <InputField label="Event Description" icon="📝" placeholder="Tell people what makes this event special..." field="description" multiline />

          <div className="mb-4">
            <label className="block text-xs uppercase tracking-wider mb-2" style={{ color: "#888" }}>
              ✨ Select the Vibes
            </label>
            <div className="flex flex-wrap gap-2">
              {VIBE_OPTIONS.map((vibe) => (
                <button
                  key={vibe}
                  onClick={() => toggleVibe(vibe)}
                  className="text-[13px] cursor-pointer transition-all duration-200"
                  style={{
                    background: formData.vibes.includes(vibe)
                      ? "rgba(168,85,247,0.2)"
                      : "rgba(255,255,255,0.04)",
                    border: formData.vibes.includes(vibe)
                      ? "1px solid rgba(168,85,247,0.4)"
                      : "1px solid rgba(255,255,255,0.08)",
                    padding: "8px 14px",
                    borderRadius: 14,
                    color: formData.vibes.includes(vibe) ? "#D8B4FE" : "#999",
                    fontFamily: "var(--font-body)",
                  }}
                >
                  {vibe}
                </button>
              ))}
            </div>
          </div>

          <div className="flex gap-3 mt-6">
            <button
              onClick={() => setStep(1)}
              className="flex-1 p-4 rounded-2xl text-base cursor-pointer"
              style={{ background: "rgba(255,255,255,0.06)", border: "none", color: "#fff", fontFamily: "var(--font-body)" }}
            >
              ← Back
            </button>
            <button
              onClick={() => setStep(3)}
              className="flex-[2] p-4 rounded-2xl text-base font-semibold cursor-pointer"
              style={{ background: "linear-gradient(135deg, #A855F7, #EC4899)", border: "none", color: "#fff", fontFamily: "var(--font-body)" }}
            >
              Continue →
            </button>
          </div>
        </div>
      )}

      {/* Step 3 */}
      {step === 3 && (
        <div style={{ animation: "slideUp 0.4s ease-out" }}>
          <div
            className="p-5 rounded-2xl mb-6"
            style={{ background: "rgba(168,85,247,0.08)", border: "1px solid rgba(168,85,247,0.15)" }}
          >
            <span className="text-[32px] block mb-2">💬</span>
            <h3 className="text-base font-bold mb-1">Why are you sharing this +1?</h3>
            <p className="text-[13px] leading-relaxed" style={{ color: "#AAA" }}>
              This personal note helps people connect with you and your invite. Be real — it works!
            </p>
          </div>

          <InputField label="Your Note" icon="✍️" placeholder="e.g., My friend canceled last minute and this is too good to waste..." field="note" multiline />

          {/* Preview */}
          <div className="mt-2 mb-6">
            <label className="block text-xs uppercase tracking-wider mb-3" style={{ color: "#888" }}>
              👀 Preview
            </label>
            <div className="rounded-2xl overflow-hidden" style={{ border: "1px solid rgba(255,255,255,0.08)" }}>
              <div
                className="p-4 relative overflow-hidden"
                style={{ background: GRADIENT_THEMES[Math.floor(Math.random() * GRADIENT_THEMES.length)] }}
              >
                <div className="absolute" style={{ top: -20, right: -20, width: 80, height: 80, borderRadius: "50%", background: "rgba(255,255,255,0.1)" }} />
                <span className="text-xs" style={{ background: "rgba(0,0,0,0.3)", padding: "3px 10px", borderRadius: 12 }}>
                  {CATEGORIES.find((c) => c.id === formData.category)?.emoji || "✨"}{" "}
                  {formData.category || "category"}
                </span>
                <h4 className="text-lg mt-2" style={{ fontFamily: "var(--font-display)" }}>
                  {formData.title || "Event Name"}
                </h4>
                <div className="text-xs mt-1.5 opacity-90">
                  📅 {formData.date || "Date"} · 🕐 {formData.time || "Time"}
                </div>
              </div>
              <div className="p-4" style={{ background: "rgba(20,20,30,0.95)" }}>
                <p className="text-[13px] italic" style={{ color: "#AAA" }}>
                  &ldquo;{formData.note || "Your note will appear here..."}&rdquo;
                </p>
              </div>
            </div>
          </div>

          <div className="flex gap-3">
            <button
              onClick={() => setStep(2)}
              className="flex-1 p-4 rounded-2xl text-base cursor-pointer"
              style={{ background: "rgba(255,255,255,0.06)", border: "none", color: "#fff", fontFamily: "var(--font-body)" }}
            >
              ← Back
            </button>
            <button
              onClick={handlePost}
              disabled={submitting}
              className="flex-[2] p-4 rounded-2xl text-base font-semibold cursor-pointer disabled:opacity-50"
              style={{
                background: "linear-gradient(135deg, #A855F7, #EC4899)",
                border: "none",
                color: "#fff",
                fontFamily: "var(--font-body)",
                boxShadow: "0 8px 30px rgba(168,85,247,0.4)",
              }}
            >
              {submitting ? "✨ Posting..." : "🎟️ Post Your +1"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
