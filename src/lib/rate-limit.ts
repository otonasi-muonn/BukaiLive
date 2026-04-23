import { getSupabaseServerClient } from "@/lib/supabase/server";
import type { RateLimitEventKey, SecurityEventType } from "@/types";

export async function isRateLimited(args: {
  ipHash: string;
  sessionId?: string;
  eventKey: RateLimitEventKey;
  windowSeconds: number;
  maxCount: number;
}): Promise<boolean> {
  const supabase = getSupabaseServerClient();
  const since = new Date(Date.now() - args.windowSeconds * 1000).toISOString();

  let query = supabase
    .from("rate_limit_events")
    .select("id", { count: "exact", head: true })
    .eq("event_key", args.eventKey)
    .eq("ip_hash", args.ipHash)
    .gte("created_at", since);

  if (args.sessionId) {
    query = query.eq("session_id", args.sessionId);
  }

  const { count, error } = await query;
  if (error) {
    throw new Error(`Rate limit read failed: ${error.message}`);
  }

  return (count ?? 0) >= args.maxCount;
}

export async function registerRateLimitEvent(args: {
  ipHash: string;
  sessionId?: string;
  eventKey: RateLimitEventKey;
}) {
  const supabase = getSupabaseServerClient();
  const { error } = await supabase.from("rate_limit_events").insert({
    event_key: args.eventKey,
    session_id: args.sessionId ?? null,
    ip_hash: args.ipHash
  });
  if (error) {
    throw new Error(`Rate limit write failed: ${error.message}`);
  }
}

export async function recordSecurityEvent(args: {
  eventType: SecurityEventType;
  sessionId?: string;
  ipHash: string;
  action: string;
}) {
  const supabase = getSupabaseServerClient();
  const { error } = await supabase.from("security_events").insert({
    event_type: args.eventType,
    session_id: args.sessionId ?? null,
    ip_hash: args.ipHash,
    action: args.action
  });

  if (error) {
    throw new Error(`Security event insert failed: ${error.message}`);
  }
}

