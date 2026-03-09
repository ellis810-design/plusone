export default function TrustBadge({ score }: { score: number }) {
  const color =
    score >= 4.8 ? "#10B981" : score >= 4.5 ? "#F59E0B" : "#EF4444";

  return (
    <span
      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-xl text-xs font-semibold"
      style={{ background: `${color}20`, color }}
    >
      ★ {score}
    </span>
  );
}
