export interface Profile {
  id: string;
  full_name: string;
  avatar_initials: string | null;
  bio: string | null;
  trust_score: number;
  events_shared: number;
  events_claimed: number;
  membership_tier: "free" | "plus" | "pro";
  monthly_invites_remaining: number;
  city: string;
  created_at: string;
  updated_at: string;
}

export interface Category {
  id: string;
  label: string;
  emoji: string;
}

export interface Event {
  id: string;
  host_id: string;
  title: string;
  description: string;
  plus_one_note: string;
  category: string;
  event_date: string;
  event_time: string;
  location_name: string;
  location_address: string;
  dress_code: string;
  vibes: string[];
  gradient_index: number;
  attendees_estimate: number;
  spots_available: number;
  spots_claimed: number;
  status: "active" | "claimed" | "expired" | "cancelled";
  is_seed_data: boolean;
  created_at: string;
  updated_at: string;
  host?: Profile;
}

export interface Claim {
  id: string;
  event_id: string;
  claimer_id: string;
  host_id: string;
  message: string;
  status: "pending" | "approved" | "declined" | "cancelled";
  created_at: string;
  updated_at: string;
  event?: Event;
  claimer?: Profile;
  host?: Profile;
  messages?: Message[];
}

export interface Message {
  id: string;
  claim_id: string;
  sender_id: string;
  content: string;
  read: boolean;
  created_at: string;
}
