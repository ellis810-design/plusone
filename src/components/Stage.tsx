// Brand-consistent placeholder used by pages that are stubbed for
// rebuild on a later sprint day. Keeps the app feeling alive while
// matter.js + flows come online.

interface StageProps {
  glyph: string;
  title: string;
  blurb: string;
  rebuildsOn: string; // e.g. "Day 4"
}

export default function Stage({ glyph, title, blurb, rebuildsOn }: StageProps) {
  return (
    <div className="px-6 pt-20 pb-24 min-h-screen flex flex-col items-center justify-center text-center relative">
      {/* Vignette behind the text so sparks dim into the background and
          foreground copy stays readable. */}
      <div
        aria-hidden
        className="absolute pointer-events-none"
        style={{
          inset: "0 0 0 0",
          background:
            "radial-gradient(ellipse at center, rgba(10,10,15,0.78) 0%, rgba(10,10,15,0.55) 30%, rgba(10,10,15,0) 65%)",
          zIndex: 0,
        }}
      />
      <div
        className="text-6xl mb-5 relative"
        style={{
          filter: "drop-shadow(0 0 24px rgba(245, 194, 66, 0.45))",
          animation: "pulse 3s ease-in-out infinite",
        }}
      >
        {glyph}
      </div>
      <h1
        className="text-[28px] font-extrabold mb-2 relative"
        style={{
          fontFamily: "var(--font-display)",
          background: "linear-gradient(135deg, #A855F7, #EC4899, #F5C242)",
          WebkitBackgroundClip: "text",
          WebkitTextFillColor: "transparent",
        }}
      >
        {title}
      </h1>
      <p
        className="text-sm leading-relaxed max-w-[300px] relative"
        style={{ color: "#CCC" }}
      >
        {blurb}
      </p>
      <span
        className="mt-6 text-[11px] uppercase tracking-[2px] px-3 py-1 rounded-full relative"
        style={{
          fontFamily: "var(--font-mono)",
          color: "#F5C242",
          background: "rgba(245,194,66,0.08)",
          border: "1px solid rgba(245,194,66,0.2)",
        }}
      >
        Lights up · {rebuildsOn}
      </span>
    </div>
  );
}
