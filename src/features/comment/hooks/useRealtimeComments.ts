"use client";

import { useEffect, useState } from "react";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import type { CommentRow } from "@/types";

type RealtimePayload<T = Record<string, unknown>> = {
  new: T;
  old: Partial<T>;
  eventType: "INSERT" | "UPDATE" | "DELETE";
};

type UseRealtimeCommentsOptions = {
  initialComments: CommentRow[];
  sessionId: string;
};

export type RealtimeStatus = "connecting" | "connected" | "reconnecting" | "error";

/**
 * comments テーブルの INSERT / DELETE と、親セッションの UPDATE(is_active=false) / DELETE を購読する。
 * 画面の「セッション終了」表示と「再接続中」トーストのための接続状態も返す。
 */
export function useRealtimeComments({ initialComments, sessionId }: UseRealtimeCommentsOptions) {
  const [comments, setComments] = useState<CommentRow[]>(initialComments);
  const [sessionEnded, setSessionEnded] = useState(false);
  const [status, setStatus] = useState<RealtimeStatus>("connecting");

  useEffect(() => {
    setComments(initialComments);
    setSessionEnded(false);
  }, [initialComments]);

  useEffect(() => {
    const supabase = getSupabaseBrowserClient();
    let hasConnectedOnce = false;

    const channel = supabase
      .channel(`comments:${sessionId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "comments",
          filter: `session_id=eq.${sessionId}`
        },
        (payload: RealtimePayload) => {
          const next = payload.new as CommentRow;
          setComments((prev) => {
            if (prev.some((item) => item.id === next.id)) {
              return prev;
            }
            return [...prev, next];
          });
        }
      )
      .on(
        "postgres_changes",
        {
          event: "DELETE",
          schema: "public",
          table: "comments",
          filter: `session_id=eq.${sessionId}`
        },
        (payload: RealtimePayload) => {
          const oldRow = payload.old as { id?: string };
          if (!oldRow?.id) {
            return;
          }
          setComments((prev) => prev.filter((item) => item.id !== oldRow.id));
        }
      )
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "sessions",
          filter: `id=eq.${sessionId}`
        },
        (payload: RealtimePayload) => {
          const next = payload.new as { is_active: boolean };
          if (next.is_active === false) {
            setSessionEnded(true);
          }
        }
      )
      .on(
        "postgres_changes",
        {
          event: "DELETE",
          schema: "public",
          table: "sessions",
          filter: `id=eq.${sessionId}`
        },
        () => {
          setSessionEnded(true);
        }
      )
      .subscribe((state: string) => {
        if (state === "SUBSCRIBED") {
          hasConnectedOnce = true;
          setStatus("connected");
        } else if (state === "CHANNEL_ERROR" || state === "TIMED_OUT") {
          setStatus(hasConnectedOnce ? "reconnecting" : "error");
        } else if (state === "CLOSED") {
          setStatus(hasConnectedOnce ? "reconnecting" : "connecting");
        }
      });

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [sessionId]);

  return { comments, setComments, sessionEnded, status };
}
