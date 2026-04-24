"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ConnectionStatusBanner } from "@/components/shared/ConnectionStatusBanner";
import { CommentModerator } from "@/features/panel/components/CommentModerator";
import { EndSessionModal } from "@/features/panel/components/EndSessionModal";
import { MaterialComposer } from "@/features/panel/components/MaterialComposer";
import { MaterialHistoryPanel } from "@/features/panel/components/MaterialHistoryPanel";
import { QrPanel } from "@/features/panel/components/QrPanel";
import { useRealtimeComments } from "@/features/comment/hooks/useRealtimeComments";
import { useRealtimeCurrentMaterial } from "@/features/material/hooks/useRealtimeCurrentMaterial";
import { MaterialViewer } from "@/features/audience/components/MaterialViewer";
import type { CommentRow, MaterialRow } from "@/types";

type AdminPanelClientProps = {
  sessionId: string;
  sessionTitle: string;
  audienceUrl: string;
  overlayUrl: string;
  initialComments: CommentRow[];
  initialCurrentMaterial: MaterialRow | null;
  initialMaterialHistory: MaterialRow[];
};

const HISTORY_MAX = 20;

export function AdminPanelClient({
  sessionId,
  sessionTitle,
  audienceUrl,
  overlayUrl,
  initialComments,
  initialCurrentMaterial,
  initialMaterialHistory
}: AdminPanelClientProps) {
  const router = useRouter();
  const [endModalOpen, setEndModalOpen] = useState(false);
  const [sessionEndedMessage, setSessionEndedMessage] = useState<string | null>(null);
  const [materialHistory, setMaterialHistory] = useState<MaterialRow[]>(initialMaterialHistory);

  const { comments, status } = useRealtimeComments({ initialComments, sessionId });
  const { currentMaterial, setCurrentMaterial, sessionEnded } = useRealtimeCurrentMaterial({
    sessionId,
    initialMaterial: initialCurrentMaterial
  });

  const latestFirstComments = useMemo(() => [...comments].reverse(), [comments]);

  useEffect(() => {
    if (!sessionEnded) {
      return;
    }
    setSessionEndedMessage("セッションは終了しました。トップへ戻ります。");
    const timer = setTimeout(() => {
      router.replace("/");
    }, 1600);
    return () => clearTimeout(timer);
  }, [router, sessionEnded]);

  const appendToHistory = (material: MaterialRow) => {
    setMaterialHistory((prev) => {
      const filtered = prev.filter((item) => item.id !== material.id);
      return [material, ...filtered].slice(0, HISTORY_MAX);
    });
    setCurrentMaterial(material);
  };

  const endSession = async () => {
    const response = await fetch(`/api/sessions/${sessionId}`, { method: "DELETE" });
    if (!response.ok) {
      const json = (await response.json()) as { error?: string };
      throw new Error(json.error ?? "セッション終了に失敗しました");
    }
    router.replace("/");
  };

  return (
    <>
      <ConnectionStatusBanner status={status} />
      <main className="min-h-screen bg-slate-100 p-4 md:p-6">
        <div className="mx-auto grid w-full max-w-7xl gap-4 md:grid-cols-[1.2fr_1fr_1fr]">
          <section className="space-y-4">
            <header className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
              <p className="text-xs text-slate-500">配信者パネル（PC 推奨）</p>
              <h1 className="text-xl font-bold text-slate-900">{sessionTitle}</h1>
              {sessionEndedMessage ? (
                <p className="mt-2 text-sm text-red-600">{sessionEndedMessage}</p>
              ) : null}
            </header>

            <MaterialComposer sessionId={sessionId} onPublished={appendToHistory} />

            <section className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
              <h2 className="text-lg font-semibold text-slate-900">現在の配布内容（プレビュー）</h2>
              <p className="mt-1 text-xs text-slate-500">聴衆スマホに表示されている内容と同じです。</p>
              <div className="mt-3">
                <MaterialViewer material={currentMaterial} />
              </div>
            </section>

            <MaterialHistoryPanel
              sessionId={sessionId}
              history={materialHistory}
              currentMaterialId={currentMaterial?.id ?? null}
              onRepublished={appendToHistory}
            />
          </section>

          <section className="space-y-4">
            <QrPanel audienceUrl={audienceUrl} overlayUrl={overlayUrl} />

            <section className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
              <h2 className="text-lg font-semibold text-slate-900">セッション操作</h2>
              <p className="mt-1 text-sm text-slate-600">
                終了すると全データ（コメント・資料・画像）を削除します。
              </p>
              <button
                type="button"
                onClick={() => setEndModalOpen(true)}
                className="mt-3 rounded bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700"
              >
                セッション終了
              </button>
            </section>
          </section>

          <CommentModerator sessionId={sessionId} comments={latestFirstComments} />
        </div>
      </main>

      <EndSessionModal
        open={endModalOpen}
        sessionTitle={sessionTitle}
        onCancel={() => setEndModalOpen(false)}
        onConfirm={endSession}
      />
    </>
  );
}
