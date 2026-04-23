"use client";

import { useState } from "react";
import { CommentList } from "@/features/comment/components/CommentList";
import type { CommentRow } from "@/types";

type CommentModeratorProps = {
  sessionId: string;
  comments: CommentRow[];
};

export function CommentModerator({ sessionId, comments }: CommentModeratorProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleDelete = async (commentId: string) => {
    try {
      setIsSubmitting(true);
      setError(null);
      const response = await fetch(`/api/comments/${commentId}?sessionId=${sessionId}`, {
        method: "DELETE"
      });
      if (!response.ok) {
        const json = (await response.json()) as { error?: string };
        throw new Error(json.error ?? "コメント削除に失敗しました");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "コメント削除に失敗しました");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-lg font-semibold text-slate-900">コメントモデレーション</h2>
        {isSubmitting ? <p className="text-xs text-slate-500">処理中...</p> : null}
      </div>

      <CommentList comments={comments} onDelete={(id) => void handleDelete(id)} emptyText="コメントはまだありません" />

      {error ? <p className="mt-2 text-sm text-red-600">{error}</p> : null}
    </section>
  );
}

