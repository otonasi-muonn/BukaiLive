export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type MaterialType = "text" | "image";
export type ReactionType = "clap" | "sparkle" | "party" | "heart";
export type SecurityEventType = "admin_token_failed" | "comment_rate_limited" | "session_rate_limited";
export type RateLimitEventKey = "comment_post" | "session_create";

type TableSchema<Row, Insert, Update> = {
  Row: Row;
  Insert: Insert;
  Update: Update;
  Relationships: [];
};

export type Database = {
  public: {
    Tables: {
      sessions: TableSchema<
        {
          id: string;
          title: string;
          admin_token_hash: string;
          current_material_id: string | null;
          is_active: boolean;
          created_at: string;
          expires_at: string;
        },
        {
          id?: string;
          title: string;
          admin_token_hash: string;
          current_material_id?: string | null;
          is_active?: boolean;
          created_at?: string;
          expires_at: string;
        },
        {
          id?: string;
          title?: string;
          admin_token_hash?: string;
          current_material_id?: string | null;
          is_active?: boolean;
          created_at?: string;
          expires_at?: string;
        }
      >;
      materials: TableSchema<
        {
          id: string;
          session_id: string;
          type: MaterialType;
          title: string | null;
          body: string | null;
          image_path: string | null;
          display_order: number;
          created_at: string;
        },
        {
          id?: string;
          session_id: string;
          type: MaterialType;
          title?: string | null;
          body?: string | null;
          image_path?: string | null;
          display_order?: number;
          created_at?: string;
        },
        {
          id?: string;
          session_id?: string;
          type?: MaterialType;
          title?: string | null;
          body?: string | null;
          image_path?: string | null;
          display_order?: number;
          created_at?: string;
        }
      >;
      comments: TableSchema<
        {
          id: string;
          session_id: string;
          material_id: string | null;
          display_name: string;
          body: string;
          created_at: string;
        },
        {
          id?: string;
          session_id: string;
          material_id?: string | null;
          display_name: string;
          body: string;
          created_at?: string;
        },
        {
          id?: string;
          session_id?: string;
          material_id?: string | null;
          display_name?: string;
          body?: string;
          created_at?: string;
        }
      >;
      reactions: TableSchema<
        {
          id: string;
          session_id: string;
          reaction_type: ReactionType;
          count: number;
          updated_at: string;
        },
        {
          id?: string;
          session_id: string;
          reaction_type: ReactionType;
          count?: number;
          updated_at?: string;
        },
        {
          id?: string;
          session_id?: string;
          reaction_type?: ReactionType;
          count?: number;
          updated_at?: string;
        }
      >;
      security_events: TableSchema<
        {
          id: string;
          event_type: SecurityEventType;
          session_id: string | null;
          ip_hash: string;
          action: string;
          created_at: string;
        },
        {
          id?: string;
          event_type: SecurityEventType;
          session_id?: string | null;
          ip_hash: string;
          action: string;
          created_at?: string;
        },
        {
          id?: string;
          event_type?: SecurityEventType;
          session_id?: string | null;
          ip_hash?: string;
          action?: string;
          created_at?: string;
        }
      >;
      rate_limit_events: TableSchema<
        {
          id: string;
          event_key: RateLimitEventKey;
          session_id: string | null;
          ip_hash: string;
          created_at: string;
        },
        {
          id?: string;
          event_key: RateLimitEventKey;
          session_id?: string | null;
          ip_hash: string;
          created_at?: string;
        },
        {
          id?: string;
          event_key?: RateLimitEventKey;
          session_id?: string | null;
          ip_hash?: string;
          created_at?: string;
        }
      >;
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
  storage: {
    Tables: {
      buckets: TableSchema<
        {
          id: string;
          name: string;
          owner: string | null;
          created_at: string | null;
          updated_at: string | null;
          public: boolean | null;
        },
        {
          id: string;
          name: string;
          owner?: string | null;
          created_at?: string | null;
          updated_at?: string | null;
          public?: boolean | null;
        },
        {
          id?: string;
          name?: string;
          owner?: string | null;
          created_at?: string | null;
          updated_at?: string | null;
          public?: boolean | null;
        }
      >;
      objects: TableSchema<
        {
          id: string;
          bucket_id: string | null;
          name: string | null;
          owner: string | null;
          created_at: string | null;
          updated_at: string | null;
          metadata: Json | null;
          path_tokens: string[] | null;
          version: string | null;
          owner_id: string | null;
          user_metadata: Json | null;
          last_accessed_at: string | null;
        },
        {
          id?: string;
          bucket_id?: string | null;
          name?: string | null;
          owner?: string | null;
          created_at?: string | null;
          updated_at?: string | null;
          metadata?: Json | null;
          path_tokens?: string[] | null;
          version?: string | null;
          owner_id?: string | null;
          user_metadata?: Json | null;
          last_accessed_at?: string | null;
        },
        {
          id?: string;
          bucket_id?: string | null;
          name?: string | null;
          owner?: string | null;
          created_at?: string | null;
          updated_at?: string | null;
          metadata?: Json | null;
          path_tokens?: string[] | null;
          version?: string | null;
          owner_id?: string | null;
          user_metadata?: Json | null;
          last_accessed_at?: string | null;
        }
      >;
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};

