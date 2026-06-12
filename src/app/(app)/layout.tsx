import BottomNav from "@/components/BottomNav";
import SparksCanvas from "@/components/sparks/SparksCanvas";
import { AmbientProvider } from "@/components/sparks/AmbientContext";

export default function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <AmbientProvider>
      <div
        className="min-h-screen max-w-[430px] mx-auto relative"
        style={{
          fontFamily: "var(--font-body)",
          background: "#0A0A0F",
          color: "#FFFFFF",
        }}
      >
        <SparksCanvas count={18} mode="ambient" />
        <div className="relative z-[1] pb-[120px]">{children}</div>
        <BottomNav />
      </div>
    </AmbientProvider>
  );
}
