import AnimatedBg from "@/components/AnimatedBg";
import BottomNav from "@/components/BottomNav";

export default function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div
      className="min-h-screen max-w-[430px] mx-auto relative overflow-hidden"
      style={{
        fontFamily: "var(--font-body)",
        background: "#0A0A0F",
        color: "#FFFFFF",
      }}
    >
      <AnimatedBg />
      <div className="relative z-[1] pb-[100px]">{children}</div>
      <BottomNav />
    </div>
  );
}
