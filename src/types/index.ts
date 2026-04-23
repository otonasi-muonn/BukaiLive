export type MaterialType = "text" | "image";

export type SessionRow = {
  id: string;
  title: string;
  admin_token_hash: string;
  current_material_id: string | null;
  is_active: boolean;
  created_at: string;
  expires_at: string;
};

export type MaterialRow = {
  id: string;
  session_id: string;
  type: MaterialType;
  title: string | null;
  body: string | null;
  image_path: string | null;
  display_order: number;
  created_at: string;
};

export type CommentRow = {
  id: string;
  session_id: string;
  material_id: string | null;
  display_name: string;
  body: string;
  created_at: string;
};

export type RealtimePayload<T> = {
  new: T | null;
  old: T | null;
};

export type RateLimitEventKey = "comment_post" | "session_create";
export type SecurityEventType = "admin_token_failed" | "comment_rate_limited" | "session_rate_limited";

