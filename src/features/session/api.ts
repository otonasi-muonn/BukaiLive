import { MATERIAL_BUCKET, SESSION_TTL_HOURS } from "@/lib/constants";
import { hashAdminToken } from "@/lib/crypto";
import { getSupabaseServerClient } from "@/lib/supabase/server";
import type { SessionRow } from "@/types";

export async function createSessionRecord(args: {
  title: string;
  rawAdminToken: string;
}): Promise<Pick<SessionRow, "id" | "title" | "expires_at">> {
  const supabase = getSupabaseServerClient();
  const expiresAt = new Date(Date.now() + SESSION_TTL_HOURS * 60 * 60 * 1000).toISOString();
  const adminTokenHash = hashAdminToken(args.rawAdminToken);

  const { data, error } = await supabase
    .from("sessions")
    .insert({
      title: args.title,
      admin_token_hash: adminTokenHash,
      expires_at: expiresAt
    })
    .select("id, title, expires_at")
    .single();

  if (error || !data) {
    throw new Error(`Failed to create session: ${error?.message ?? "unknown"}`);
  }

  return data as Pick<SessionRow, "id" | "title" | "expires_at">;
}

export async function getSessionById(sessionId: string): Promise<SessionRow | null> {
  const supabase = getSupabaseServerClient();
  const { data, error } = await supabase
    .from("sessions")
    .select("id, title, admin_token_hash, is_active, current_material_id, created_at, expires_at")
    .eq("id", sessionId)
    .maybeSingle();

  if (error) {
    throw new Error(`Failed to load session: ${error.message}`);
  }

  return (data ?? null) as SessionRow | null;
}

export async function deleteSession(sessionId: string) {
  const supabase = getSupabaseServerClient();

  const { error: inactiveError } = await supabase
    .from("sessions")
    .update({ is_active: false })
    .eq("id", sessionId);
  if (inactiveError) {
    throw new Error(`Failed to mark session inactive: ${inactiveError.message}`);
  }

  // Give realtime subscribers a short window to receive is_active=false before deletion.
  await new Promise((resolve) => setTimeout(resolve, 150));

  let offset = 0;
  const targets: string[] = [];

  while (true) {
    const { data: files, error: listError } = await supabase.storage.from(MATERIAL_BUCKET).list(sessionId, {
      limit: 100,
      offset
    });

    if (listError) {
      throw new Error(`Failed to list session material files: ${listError.message}`);
    }

    const pageTargets = (files ?? [])
      .map((file) => file.name)
      .filter((name): name is string => Boolean(name))
      .map((name) => `${sessionId}/${name}`);
    targets.push(...pageTargets);

    if (!files || files.length < 100) {
      break;
    }
    offset += files.length;
  }

  if (targets.length > 0) {
    const { error: removeError } = await supabase.storage.from(MATERIAL_BUCKET).remove(targets);
    if (removeError) {
      throw new Error(`Failed to remove session material files: ${removeError.message}`);
    }
  }

  const { error } = await supabase.from("sessions").delete().eq("id", sessionId);
  if (error) {
    throw new Error(`Failed to delete session: ${error.message}`);
  }
}

