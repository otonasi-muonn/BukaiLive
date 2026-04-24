"use client";

import { useEffect, useState } from "react";

type EndSessionModalProps = {
  open: boolean;
  sessionTitle: string;
  onCancel: () => void;
  onConfirm: () => Promise<void> | void;
};

/**
 * S-05 セッション終了確認モーダル。
 * ドキュメント通り「全データが破棄される」旨を明示し、二重クリックを防ぐ。
 */
export function EndSessionModal({ open, sessionTitle, onCancel, onConfirm }: EndSessionModalProps) {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) {
      setError(null);
      setSubmitting(false);
    }
  }, [open]);

  if (!open) {
    return null;
  }

  const handleConfirm = async () => {
    try {
      setSubmitting(true);
      setError(null);
      await onConfirm();
    } catch (err) {
      setError(err instanceof Error ? err.message : "セッション終了に失敗しました");
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="end-session-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/70 p-4"
    >
      <div className="w-full max-w-md rounded-lg bg-white p-6 shadow-xl">
        <h2 id="end-session-title" className="text-lg font-semibold text-slate-900">
          セッションを終了しますか？
        </h2>
        <p className="mt-2 text-sm text-slate-600">
          セッション「{sessionTitle}」と、配布資料・コメント・アップロード画像は全て削除されます。
          この操作は取り消せません。
        </p>

        {error ? <p className="mt-3 text-sm text-red-600">{error}</p> : null}

        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            disabled={submitting}
            className="rounded border border-slate-300 px-4 py-2 text-sm text-slate-700 hover:bg-slate-100 disabled:opacity-50"
          >
            キャンセル
          </button>
          <button
            type="button"
            onClick={() => void handleConfirm()}
            disabled={submitting}
            className="rounded bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:bg-red-300"
          >
            {submitting ? "終了中..." : "終了して削除"}
          </button>
        </div>
      </div>
    </div>
  );
}
