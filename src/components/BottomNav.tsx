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
        className="bg-transparent border-none cursor-pointer flex flex-col items-center gap-1 transition-all duration-200"
        style={{
          opacity: isActive ? 1 : 0.55,
          transform: isActive ? "translateY(-2px)" : "none",
        }}
      >
        <span
          className="text-[20px]"
          style={{
            color: isActive ? "#F5C242" : "#CCC",
            textShadow: isActive
              ? "0 0 12px rgba(245,194,66,0.65)"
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
      className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[430px] flex items-center justify-around z-50"
      style={{
        background: "rgba(10,10,15,0.95)",
        backdropFilter: "blur(20px)",
        borderTop: "1px solid rgba(255,255,255,0.06)",
        padding: "8px 16px 28px",
      }}
    >
      {LEFT_ITEMS.map(renderItem)}

      <button
        key="post"
        onClick={() => router.push("/post")}
        aria-label="Create"
        className="cursor-pointer flex items-center justify-center transition-transform duration-200 hover:scale-110"
        style={{
          width: 56,
          height: 56,
          borderRadius: "50%",
          background: "linear-gradient(135deg, #A855F7, #EC4899)",
          border: "none",
          color: "#fff",
          fontSize: 28,
          fontWeight: 700,
          boxShadow: "0 4px 22px rgba(168,85,247,0.45)",
          marginTop: -20,
        }}
      >
        +
      </button>

      {RIGHT_ITEMS.map(renderItem)}
    </div>
  );
}
