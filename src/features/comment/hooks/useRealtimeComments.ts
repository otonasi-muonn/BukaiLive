"use client";

import { useEffect, useState } from "react";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import type { CommentRow } from "@/types";

type UseRealtimeCommentsOptions = {
  initialComments: CommentRow[];
  sessionId: string;
};

export function useRealtimeComments({ initialComments, sessionId }: UseRealtimeCommentsOptions) {
  const [comments, setComments] = useState<CommentRow[]>(initialComments);
  const [sessionEnded, setSessionEnded] = useState(false);

  useEffect(() => {
    setComments(initialComments);
    setSessionEnded(false);
  }, [initialComments]);

  useEffect(() => {
    const supabase = getSupabaseBrowserClient();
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
        (payload) => {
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
        (payload) => {
          const oldRow = payload.old as { id: string };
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
        (payload) => {
          const next = payload.new as { is_active: boolean };
          if (next.is_active === false) {
            setSessionEnded(true);
            setComments([]);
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
          setComments([]);
        }
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [sessionId]);

  return { comments, setComments, sessionEnded };
}

