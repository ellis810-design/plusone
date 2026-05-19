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

// ---- PlusOne brand vocabulary (load-bearing) ----

export const ENDORSEMENTS = [
  {
    id: "graces",
    label: "Graces",
    glyph: "✦",
    color: "#F0C97A",
    blurb: "Good social graces",
  },
  {
    id: "aura",
    label: "Aura",
    glyph: "◎",
    color: "#A855F7",
    blurb: "Elevated the environment",
  },
  {
    id: "echoes",
    label: "Echoes",
    glyph: "◐",
    color: "#06B6D4",
    blurb: "Left a lasting impression",
  },
] as const;

export type EndorsementId = (typeof ENDORSEMENTS)[number]["id"];

// Sparks earning rules (v1). Source of truth for sparks_ledger writes.
export const SPARKS_RULES = {
  endorsement_each: 25,        // per-endorsement bonus on top of awarded sparks
  community_post: 5,
  community_like_received: 1,
  community_comment: 2,
  event_attended: 50,
  event_hosted: 25,
  review_max: 100,             // cap on reviewer-awarded sparks per event
  referral_inviter: 50,        // when a referred friend completes their profile
  referral_invitee: 25,        // join bonus for the friend who signed up via a code
} as const;

// Boost pricing (cents). Day-10 Stripe products will match these.
export const PRICING = {
  boost_3_day_cents: 999,      // $9.99 for the 3-day boost
  event_post_cents: 2900,      // $29 for a paid (host) event posting
} as const;

export const BOOST_DURATION_HOURS = 72;

// Sparks jar capacity (visual). Hitting capacity unlocks the next
// tier — different particle color, jar gradient, badge style.
// Future tiers: 1000 → 5000 → 25000.
// Tier rollout: deferred to post-launch.
export const SPARKS_JAR_CAPACITY = 1000;
