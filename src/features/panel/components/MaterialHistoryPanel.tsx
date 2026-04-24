"use client";

import { useState } from "react";
import type { MaterialRow } from "@/types";
import { getPublicMaterialUrl } from "@/lib/storage";

type MaterialHistoryPanelProps = {
  sessionId: string;
  history: MaterialRow[];
  currentMaterialId: string | null;
  onRepublished: (material: MaterialRow) => void;
};

/**
 * カテゴリ B-3 配布履歴 / 再配布。
 * 直近の履歴を新しい順に並べ、「もう一度配布」ボタンで再送信する。
 */
export function MaterialHistoryPanel({
  sessionId,
  history,
  currentMaterialId,
  onRepublished
}: MaterialHistoryPanelProps) {
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const republish = async (material: MaterialRow) => {
    try {
      setPendingId(material.id);
      setError(null);

      const response = await fetch(`/api/sessions/${sessionId}/materials`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: material.type,
          title: material.title ?? undefined,
          body: material.type === "text" ? material.body ?? "" : undefined,
          imagePath: material.type === "image" ? material.image_path ?? "" : undefined
        })
      });

      if (!response.ok) {
        const json = (await response.json()) as { error?: string };
        throw new Error(json.error ?? "再配布に失敗しました");
      }

      const json = (await response.json()) as { material: MaterialRow };
      onRepublished(json.material);
    } catch (err) {
      setError(err instanceof Error ? err.message : "再配布に失敗しました");
    } finally {
      setPendingId(null);
    }
  };

  if (history.length === 0) {
    return (
      <section className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
        <h2 className="text-lg font-semibold text-slate-900">配布履歴</h2>
        <p className="mt-2 text-sm text-slate-500">まだ配布した資料はありません。</p>
      </section>
    );
  }

  return (
    <section className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
      <h2 className="text-lg font-semibold text-slate-900">配布履歴</h2>
      <p className="mt-1 text-xs text-slate-500">
        新しい順。もう一度見せたい資料は「再配布」で全員の画面に再反映できます。
      </p>

      <ul className="mt-3 max-h-80 space-y-2 overflow-y-auto pr-1">
        {history.map((material) => {
          const isCurrent = material.id === currentMaterialId;
          const previewUrl =
            material.type === "image" && material.image_path
              ? getPublicMaterialUrl(material.image_path)
              : null;

          return (
            <li
              key={material.id}
              className="rounded border border-slate-200 bg-slate-50 px-3 py-2 text-sm"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <p className="text-xs text-slate-500">
                    #{material.display_order + 1} / {material.type === "text" ? "テキスト" : "画像"}
                    {isCurrent ? (
                      <span className="ml-2 rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700">
                        配布中
                      </span>
                    ) : null}
                  </p>
                  {material.title ? (
                    <p className="truncate font-medium text-slate-800">{material.title}</p>
                  ) : null}
                  {material.type === "text" && material.body ? (
                    <p className="line-clamp-2 text-xs text-slate-600">{material.body}</p>
                  ) : null}
                  {previewUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={previewUrl}
                      alt={material.title ?? "配布済み画像"}
                      className="mt-1 h-16 w-24 rounded border border-slate-200 object-cover"
                    />
                  ) : null}
                </div>

                <button
                  type="button"
                  onClick={() => void republish(material)}
                  disabled={pendingId === material.id}
                  className="shrink-0 rounded bg-slate-900 px-2 py-1 text-xs font-semibold text-white disabled:bg-slate-400"
                >
                  {pendingId === material.id ? "送信中..." : "再配布"}
                </button>
              </div>
            </li>
          );
        })}
      </ul>

      {error ? <p className="mt-2 text-sm text-red-600">{error}</p> : null}
    </section>
  );
}
