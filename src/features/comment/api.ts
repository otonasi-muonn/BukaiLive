import { COMMENT_FETCH_LIMIT } from "@/lib/constants";
import { getSupabaseServerClient } from "@/lib/supabase/server";
import type { CommentRow } from "@/types";

export async function listComments(sessionId: string): Promise<CommentRow[]> {
  const supabase = getSupabaseServerClient();
  const { data, error } = await supabase
    .from("comments")
    .select("id, session_id, material_id, display_name, body, created_at")
    .eq("session_id", sessionId)
    .order("created_at", { ascending: true })
    .limit(COMMENT_FETCH_LIMIT);

  if (error) {
    throw new Error(`Failed to list comments: ${error.message}`);
  }
  return (data ?? []) as CommentRow[];
}

export async function postComment(args: {
  sessionId: string;
  displayName: string;
  body: string;
  materialId?: string | null;
}): Promise<CommentRow> {
  const supabase = getSupabaseServerClient();
  const { data, error } = await supabase
    .from("comments")
    .insert({
      session_id: args.sessionId,
      material_id: args.materialId ?? null,
      display_name: args.displayName,
      body: args.body
    })
    .select("id, session_id, material_id, display_name, body, created_at")
    .single();

  if (error || !data) {
    throw new Error(`Failed to post comment: ${error?.message ?? "unknown"}`);
  }
  return data as CommentRow;
}

export async function getCommentById(commentId: string): Promise<CommentRow | null> {
  const supabase = getSupabaseServerClient();
  const { data, error } = await supabase
    .from("comments")
    .select("id, session_id, material_id, display_name, body, created_at")
    .eq("id", commentId)
    .maybeSingle();

  if (error) {
    throw new Error(`Failed to load comment: ${error.message}`);
  }
  return (data ?? null) as CommentRow | null;
}

export async function deleteCommentById(commentId: string, sessionId: string): Promise<void> {
  const supabase = getSupabaseServerClient();
  const { error } = await supabase
    .from("comments")
    .delete()
    .eq("id", commentId)
    .eq("session_id", sessionId);

  if (error) {
    throw new Error(`Failed to delete comment: ${error.message}`);
  }
}

