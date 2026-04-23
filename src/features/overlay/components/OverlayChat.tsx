"use client";

import { useMemo } from "react";
import { useRealtimeComments } from "@/features/comment/hooks/useRealtimeComments";
import type { CommentRow } from "@/types";

type OverlayChatProps = {
  sessionId: string;
  initialComments: CommentRow[];
};

function formatTime(iso: string) {
  const date = new Date(iso);
  return `${date.getHours().toString().padStart(2, "0")}:${date
    .getMinutes()
    .toString()
    .padStart(2, "0")}`;
}

export function OverlayChat({ sessionId, initialComments }: OverlayChatProps) {
  const { comments, sessionEnded } = useRealtimeComments({ initialComments, sessionId });
  const latest = useMemo(() => comments.slice(-25), [comments]);

  return (
    <div className="overlay-scroll h-screen w-screen overflow-hidden bg-transparent p-6">
      <div className="mx-auto flex h-full max-w-3xl flex-col justify-end gap-3">
        {sessionEnded ? (
          <div className="mb-2 rounded-md border border-red-400/40 bg-red-500/70 px-4 py-2 text-center text-sm text-white">
            セッションは終了しました
          </div>
        ) : null}
        {latest.map((comment) => (
          <article
            key={comment.id}
            className="animate-[fadeIn_220ms_ease-out] rounded-md border border-white/20 bg-black/60 px-4 py-3 text-white shadow-md backdrop-blur-[1px]"
          >
            <header className="flex items-center justify-between gap-3 text-xs text-white/75">
              <span className="font-semibold text-white">{comment.display_name}</span>
              <span>{formatTime(comment.created_at)}</span>
            </header>
            <p className="mt-1 text-lg leading-relaxed">{comment.body}</p>
          </article>
        ))}
      </div>

      <style jsx>{`
        @keyframes fadeIn {
          from {
            opacity: 0;
            transform: translateY(8px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
      `}</style>
    </div>
  );
}

