"use client";

export default function AnimatedBg() {
  return (
    <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden">
      <div
        className="absolute animate-float-blob"
        style={{
          width: 300,
          height: 300,
          borderRadius: "50%",
          background:
            "radial-gradient(circle, rgba(168,85,247,0.15) 0%, transparent 70%)",
          top: -80,
          right: -100,
        }}
      />
      <div
        className="absolute"
        style={{
          width: 250,
          height: 250,
          borderRadius: "50%",
          background:
            "radial-gradient(circle, rgba(236,72,153,0.12) 0%, transparent 70%)",
          bottom: 100,
          left: -80,
          animation: "floatBlob 10s ease-in-out infinite reverse",
        }}
      />
      <div
        className="absolute"
        style={{
          width: 200,
          height: 200,
          borderRadius: "50%",
          background:
            "radial-gradient(circle, rgba(6,182,212,0.1) 0%, transparent 70%)",
          top: "40%",
          right: -60,
          animation: "floatBlob 12s ease-in-out infinite 2s",
        }}
      />
    </div>
  );
}
