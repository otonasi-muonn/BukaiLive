"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { CommentModerator } from "@/features/panel/components/CommentModerator";
import { MaterialComposer } from "@/features/panel/components/MaterialComposer";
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
};

export function AdminPanelClient({
  sessionId,
  sessionTitle,
  audienceUrl,
  overlayUrl,
  initialComments,
  initialCurrentMaterial
}: AdminPanelClientProps) {
  const router = useRouter();
  const [ending, setEnding] = useState(false);
  const [endingError, setEndingError] = useState<string | null>(null);
  const [sessionEndedMessage, setSessionEndedMessage] = useState<string | null>(null);

  const { comments } = useRealtimeComments({ initialComments, sessionId });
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

  const endSession = async () => {
    if (!confirm("セッションを終了するとデータは削除されます。よろしいですか？")) {
      return;
    }

    try {
      setEnding(true);
      setEndingError(null);
      const response = await fetch(`/api/sessions/${sessionId}`, { method: "DELETE" });
      if (!response.ok) {
        const json = (await response.json()) as { error?: string };
        throw new Error(json.error ?? "セッション終了に失敗しました");
      }
      router.replace("/");
    } catch (error) {
      setEndingError(error instanceof Error ? error.message : "セッション終了に失敗しました");
    } finally {
      setEnding(false);
    }
  };

  return (
    <main className="min-h-screen bg-slate-100 p-4 md:p-6">
      <div className="mx-auto grid w-full max-w-7xl gap-4 md:grid-cols-[1.2fr_1fr_1fr]">
        <section className="space-y-4">
          <header className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
            <p className="text-xs text-slate-500">配信者パネル</p>
            <h1 className="text-xl font-bold text-slate-900">{sessionTitle}</h1>
            {sessionEndedMessage ? <p className="mt-2 text-sm text-red-600">{sessionEndedMessage}</p> : null}
          </header>

          <MaterialComposer
            sessionId={sessionId}
            onPublished={(material) => {
              setCurrentMaterial(material);
            }}
          />

          <section className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
            <h2 className="text-lg font-semibold text-slate-900">現在の配布内容（プレビュー）</h2>
            <div className="mt-3">
              <MaterialViewer material={currentMaterial} />
            </div>
          </section>
        </section>

        <section className="space-y-4">
          <QrPanel audienceUrl={audienceUrl} overlayUrl={overlayUrl} />

          <section className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
            <h2 className="text-lg font-semibold text-slate-900">セッション操作</h2>
            <p className="mt-1 text-sm text-slate-600">終了すると全データが削除されます。</p>
            <button
              type="button"
              onClick={() => void endSession()}
              disabled={ending}
              className="mt-3 rounded bg-red-600 px-4 py-2 text-sm font-semibold text-white disabled:bg-red-300"
            >
              セッション終了
            </button>
            {endingError ? <p className="mt-2 text-sm text-red-600">{endingError}</p> : null}
          </section>
        </section>

        <CommentModerator sessionId={sessionId} comments={latestFirstComments} />
      </div>
    </main>
  );
}

