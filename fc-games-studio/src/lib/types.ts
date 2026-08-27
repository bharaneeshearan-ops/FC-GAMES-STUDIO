export type PresenceStatus = "online" | "offline" | "away" | "dnd" | "invisible" | "in_game";

export type UserRole = "user" | "admin";

export interface Profile {
  id: string;
  username: string;
  avatar_url: string | null;
  status: PresenceStatus;
  status_message: string | null;
  in_game_name: string | null;
  launcher_token: string;
  theme: "pitch_black" | "dark_gray";
  upi_vpa: string | null;
  upi_payee_name: string | null;
  birth_date: string | null;
  role: UserRole;
  is_suspended: boolean;
  suspension_reason: string | null;
  created_at: string;
}

export interface SiteSettings {
  id: true;
  max_users: number;
  store_upi_vpa: string | null;
  store_upi_payee_name: string;
  updated_at: string;
}

export interface Game {
  id: string;
  owner_id: string;
  name: string;
  exe_path: string;
  cover_url: string | null;
  genre: string | null;
  notes: string | null;
  release_date: string | null;
  created_at: string;
}

export interface WishlistItem {
  id: string;
  owner_id: string;
  listing_id: string | null;
  name: string;
  release_date: string | null;
  cover_url: string | null;
  genre: string | null;
  notes: string | null;
  notify_on_release: boolean;
  created_at: string;
}

export interface LaunchEvent {
  id: string;
  game_id: string;
  owner_id: string;
  status: "started" | "ended";
  started_at: string;
  ended_at: string | null;
}

export type FriendshipStatus = "pending" | "accepted" | "declined";

export interface Friendship {
  id: string;
  requester_id: string;
  addressee_id: string;
  status: FriendshipStatus;
  created_at: string;
}

export interface Message {
  id: string;
  sender_id: string;
  recipient_id: string;
  body: string;
  read: boolean;
  created_at: string;
}

export interface Notification {
  id: string;
  user_id: string;
  type: "friend_request" | "friend_accept" | "message" | "system";
  payload: Record<string, unknown>;
  read: boolean;
  created_at: string;
}
export type AgeRating = "everyone" | "teen" | "mature" | "adults_only";

export type ListingStatus = "pending" | "approved" | "rejected";

export interface StoreListing {
  id: string;
  publisher_id: string;
  title: string;
  description: string | null;
  genre: string | null;
  price_inr: number;
  cover_url: string | null;
  screenshots: string[];
  trailer_url: string | null;
  download_url: string | null;
  release_date: string | null;
  is_published: boolean;
  status: ListingStatus;
  rejection_reason: string | null;
  age_rating: AgeRating;
  created_at: string;
  updated_at: string;
}

export type PurchaseStatus = "pending" | "paid" | "rejected";

export interface StorePurchase {
  id: string;
  listing_id: string;
  buyer_id: string;
  publisher_id: string;
  amount_inr: number;
  utr_reference: string | null;
  status: PurchaseStatus;
  reviewed_by: string | null;
  checkout_group_id: string | null;
  created_at: string;
  verified_at: string | null;
}

export interface CartItem {
  id: string;
  owner_id: string;
  listing_id: string;
  created_at: string;
  listing?: StoreListing | null;
}