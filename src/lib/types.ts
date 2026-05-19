// PlusOne v2 types — mirror supabase/schema.sql

export type EventType = "plus_one" | "host_paid";
export type EventStatus = "draft" | "active" | "filled" | "cancelled" | "completed";
export type InviteStatus =
  | "offered"
  | "requested" // user found a "looking" host and requested to be the +1
  | "accepted"
  | "declined"
  | "attended"
  | "reviewed"
  | "cancelled";
export type SparksReason =
  | "endorsement"
  | "community_post"
  | "community_like_received"
  | "community_comment"
  | "boost_purchase"
  | "event_attended"
  | "event_hosted"
  | "admin_adjustment"
  | "referral";
export type PaymentKind = "event_post" | "boost";
export type PaymentProvider = "stripe" | "apple_iap" | "google_play";
export type PaymentStatus = "pending" | "succeeded" | "failed" | "refunded";

export interface Profile {
  id: string;
  handle: string;
  display_name: string;
  avatar_url: string | null;
  bio: string | null;
  city: string | null;
  sparks_total: number;
  graces_count: number;
  aura_count: number;
  echoes_count: number;
  boost_until: string | null;
  is_looking: boolean;
  looking_event_id: string | null;
  referral_code: string;
  referred_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface PlusOneEvent {
  id: string;
  host_id: string;
  event_type: EventType;
  title: string;
  description: string | null;
  plus_one_note: string | null;
  category: string | null;
  event_date: string;
  event_time: string | null;
  location_name: string | null;
  location_address: string | null;
  dress_code: string | null;
  vibes: string[];
  gradient_index: number;
  attendees_estimate: number;
  is_paid: boolean;
  payment_id: string | null;
  status: EventStatus;
  created_at: string;
  updated_at: string;
  host?: Profile;
}

export interface Invite {
  id: string;
  event_id: string;
  inviter_id: string;
  invitee_id: string | null;
  status: InviteStatus;
  message: string | null;
  created_at: string;
  updated_at: string;
  event?: PlusOneEvent;
  inviter?: Profile;
  invitee?: Profile;
}

export interface Review {
  id: string;
  invite_id: string;
  reviewer_id: string;
  reviewee_id: string;
  sparks_awarded: number;
  gave_graces: boolean;
  gave_aura: boolean;
  gave_echoes: boolean;
  note: string | null;
  created_at: string;
}

export interface SparksLedgerEntry {
  id: string;
  profile_id: string;
  delta: number;
  reason: SparksReason;
  ref_id: string | null;
  created_at: string;
}

export interface Boost {
  id: string;
  profile_id: string;
  starts_at: string;
  ends_at: string;
  payment_id: string | null;
  created_at: string;
}

export interface Payment {
  id: string;
  profile_id: string;
  kind: PaymentKind;
  amount_cents: number;
  currency: string;
  provider: PaymentProvider;
  provider_ref: string | null;
  status: PaymentStatus;
  ref_event_id: string | null;
  ref_boost_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface Post {
  id: string;
  author_id: string;
  body: string;
  image_url: string | null;
  like_count: number;
  comment_count: number;
  created_at: string;
  author?: Profile;
  liked_by_me?: boolean;
}

export interface PostComment {
  id: string;
  post_id: string;
  author_id: string;
  body: string;
  created_at: string;
  author?: Profile;
}

export interface DmThread {
  id: string;
  user_a_id: string;
  user_b_id: string;
  last_message_at: string | null;
  created_at: string;
}

export interface DmMessage {
  id: string;
  thread_id: string;
  sender_id: string;
  body: string;
  read_at: string | null;
  created_at: string;
}

export function isBoosted(p: Pick<Profile, "boost_until"> | null | undefined): boolean {
  if (!p?.boost_until) return false;
  return new Date(p.boost_until).getTime() > Date.now();
}
