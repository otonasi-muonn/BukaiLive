import { MATERIAL_HISTORY_LIMIT } from "@/lib/constants";
import { getSupabaseServerClient } from "@/lib/supabase/server";
import type { MaterialRow } from "@/types";

export async function getMaterialHistory(sessionId: string): Promise<MaterialRow[]> {
  const supabase = getSupabaseServerClient();
  const { data, error } = await supabase
    .from("materials")
    .select("id, session_id, type, title, body, image_path, display_order, created_at")
    .eq("session_id", sessionId)
    .order("display_order", { ascending: false })
    .limit(MATERIAL_HISTORY_LIMIT);

  if (error) {
    throw new Error(`Failed to read materials: ${error.message}`);
  }
  return (data ?? []) as MaterialRow[];
}

export async function getCurrentMaterial(sessionId: string): Promise<MaterialRow | null> {
  const supabase = getSupabaseServerClient();
  const { data: session, error: sessionError } = await supabase
    .from("sessions")
    .select("current_material_id")
    .eq("id", sessionId)
    .maybeSingle();
  if (sessionError) {
    throw new Error(`Failed to load session current material: ${sessionError.message}`);
  }
  if (!session?.current_material_id) {
    return null;
  }

  const { data, error } = await supabase
    .from("materials")
    .select("id, session_id, type, title, body, image_path, display_order, created_at")
    .eq("id", session.current_material_id)
    .maybeSingle();

  if (error) {
    throw new Error(`Failed to load current material: ${error.message}`);
  }
  return (data ?? null) as MaterialRow | null;
}

export async function publishMaterial(args: {
  sessionId: string;
  type: "text" | "image";
  title?: string;
  body?: string;
  imagePath?: string;
}): Promise<MaterialRow> {
  const supabase = getSupabaseServerClient();
  const { data: session, error: sessionError } = await supabase
    .from("sessions")
    .select("id, is_active")
    .eq("id", args.sessionId)
    .maybeSingle();

  if (sessionError) {
    throw new Error(`Failed to load session: ${sessionError.message}`);
  }
  if (!session || !session.is_active) {
    throw new Error("Session not found or inactive");
  }

  const { data: latest, error: latestError } = await supabase
    .from("materials")
    .select("display_order")
    .eq("session_id", args.sessionId)
    .order("display_order", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (latestError) {
    throw new Error(`Failed to read display order: ${latestError.message}`);
  }

  const nextOrder = (latest?.display_order ?? -1) + 1;

  const { data: material, error: insertError } = await supabase
    .from("materials")
    .insert({
      session_id: args.sessionId,
      type: args.type,
      title: args.title ?? null,
      body: args.body ?? null,
      image_path: args.imagePath ?? null,
      display_order: nextOrder
    })
    .select("id, session_id, type, title, body, image_path, display_order, created_at")
    .single();

  if (insertError || !material) {
    throw new Error(`Failed to insert material: ${insertError?.message ?? "unknown"}`);
  }

  const { error: updateError } = await supabase
    .from("sessions")
    .update({ current_material_id: material.id })
    .eq("id", args.sessionId);

  if (updateError) {
    throw new Error(`Failed to update current material: ${updateError.message}`);
  }

  return material as MaterialRow;
}

