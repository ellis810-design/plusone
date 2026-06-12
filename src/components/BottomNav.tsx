"use client";

import { usePathname, useRouter } from "next/navigation";

const LEFT_ITEMS = [
  { id: "/", label: "Feed", glyph: "✦" },
  { id: "/my-plus-ones", label: "+1s", glyph: "✧" },
];

const RIGHT_ITEMS = [
  { id: "/community", label: "Room", glyph: "◎" },
  { id: "/profile", label: "Me", glyph: "◐" },
];

export default function BottomNav() {
  const pathname = usePathname();
  const router = useRouter();

  const renderItem = (item: { id: string; label: string; glyph: string }) => {
    const isActive = pathname === item.id;
    return (
      <button
        key={item.id}
        onClick={() => router.push(item.id)}
        className="press bg-transparent border-none cursor-pointer flex flex-col items-center gap-1 px-3 py-1 rounded-2xl transition-all duration-300"
        style={{
          opacity: isActive ? 1 : 0.55,
          transform: isActive ? "translateY(-2px)" : "none",
        }}
      >
        <span
          className="text-[20px] transition-all duration-300"
          style={{
            color: isActive ? "#F5C242" : "#CCC",
            textShadow: isActive
              ? "0 0 14px rgba(245,194,66,0.7)"
              : "none",
          }}
        >
          {item.glyph}
        </span>
        <span
          className="text-[10px] font-semibold tracking-wider"
          style={{
            color: isActive ? "#F5C242" : "#888",
            fontFamily: "var(--font-body)",
          }}
        >
          {item.label}
        </span>
      </button>
    );
  };

  return (
    <div
      className="fixed left-1/2 -translate-x-1/2 w-full max-w-[430px] z-50 px-4 pointer-events-none"
      style={{ bottom: "calc(10px + env(safe-area-inset-bottom, 0px))" }}
    >
      <div
        className="glass-strong pointer-events-auto flex items-center justify-around rounded-[28px]"
        style={{ padding: "10px 12px" }}
      >
        {LEFT_ITEMS.map(renderItem)}

        <button
          key="post"
          onClick={() => router.push("/post")}
          aria-label="Create"
          className="press animate-glow-pulse cursor-pointer flex items-center justify-center"
          style={{
            width: 56,
            height: 56,
            borderRadius: "50%",
            background: "linear-gradient(135deg, #A855F7, #EC4899)",
            border: "none",
            color: "#fff",
            fontSize: 28,
            fontWeight: 700,
            marginTop: -26,
          }}
        >
          +
        </button>

        {RIGHT_ITEMS.map(renderItem)}
      </div>
    </div>
  );
}
