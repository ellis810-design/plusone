export const CATEGORIES = [
  { id: "all", label: "All", emoji: "✨" },
  { id: "networking", label: "Networking", emoji: "🤝" },
  { id: "dinner", label: "Dinner", emoji: "🍽️" },
  { id: "wedding", label: "Wedding", emoji: "💒" },
  { id: "concert", label: "Concert", emoji: "🎵" },
  { id: "sports", label: "Sports", emoji: "🏟️" },
  { id: "gala", label: "Gala", emoji: "🥂" },
  { id: "conference", label: "Conference", emoji: "🎤" },
  { id: "party", label: "Party", emoji: "🎉" },
] as const;

export const GRADIENT_THEMES = [
  "linear-gradient(135deg, #FF6B6B 0%, #FF8E53 50%, #FEC163 100%)",
  "linear-gradient(135deg, #A855F7 0%, #EC4899 50%, #F43F5E 100%)",
  "linear-gradient(135deg, #06B6D4 0%, #3B82F6 50%, #8B5CF6 100%)",
  "linear-gradient(135deg, #10B981 0%, #34D399 50%, #6EE7B7 100%)",
  "linear-gradient(135deg, #F59E0B 0%, #EF4444 50%, #DC2626 100%)",
  "linear-gradient(135deg, #8B5CF6 0%, #06B6D4 50%, #10B981 100%)",
  "linear-gradient(135deg, #EC4899 0%, #A855F7 50%, #6366F1 100%)",
  "linear-gradient(135deg, #F97316 0%, #FACC15 50%, #A3E635 100%)",
] as const;

export const VIBE_OPTIONS = [
  "🥂 Open Bar",
  "🍷 Wine Pairing",
  "🎵 Live Music",
  "💃 Dancing",
  "🤝 Networking",
  "📸 Photo Ops",
  "🍽️ Fine Dining",
  "💎 Exclusive",
  "🌃 Rooftop",
  "🎤 Speakers",
  "🏀 Courtside",
  "🔥 Sold Out",
] as const;
