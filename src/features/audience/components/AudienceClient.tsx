"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { CommentInput } from "@/features/comment/components/CommentInput";
import { CommentList } from "@/features/comment/components/CommentList";
import { useRealtimeComments } from "@/features/comment/hooks/useRealtimeComments";
import { useRealtimeCurrentMaterial } from "@/features/material/hooks/useRealtimeCurrentMaterial";
import { DisplayNameModal } from "@/features/audience/components/DisplayNameModal";
import { MaterialViewer } from "@/features/audience/components/MaterialViewer";
import type { CommentRow, MaterialRow } from "@/types";

const DISPLAY_NAME_STORAGE_KEY = "bukai-live-display-name";

type AudienceClientProps = {
  sessionId: string;
  sessionTitle: string;
  initialComments: CommentRow[];
  initialCurrentMaterial: MaterialRow | null;
};

export function AudienceClient({
  sessionId,
  sessionTitle,
  initialComments,
  initialCurrentMaterial
}: AudienceClientProps) {
  const router = useRouter();
  const [displayName, setDisplayName] = useState("");
  const [sessionEndedMessage, setSessionEndedMessage] = useState<string | null>(null);

  useEffect(() => {
    const saved = localStorage.getItem(DISPLAY_NAME_STORAGE_KEY);
    if (saved) {
      setDisplayName(saved);
    }
  }, []);

  const { comments, sessionEnded } = useRealtimeComments({
    initialComments,
    sessionId
  });
  const { currentMaterial } = useRealtimeCurrentMaterial({
    sessionId,
    initialMaterial: initialCurrentMaterial
  });

  const latestComments = useMemo(() => [...comments].slice(-80), [comments]);

  useEffect(() => {
    if (!sessionEnded) {
      return;
    }
    setSessionEndedMessage("セッションは終了しました。トップに戻ります。");
    const timer = setTimeout(() => {
      router.replace("/");
    }, 1600);
    return () => clearTimeout(timer);
  }, [router, sessionEnded]);

  const saveDisplayName = (value: string) => {
    localStorage.setItem(DISPLAY_NAME_STORAGE_KEY, value);
    setDisplayName(value);
  };

  const post = async (body: string) => {
    const response = await fetch(`/api/sessions/${sessionId}/comments`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        displayName,
        body,
        materialId: currentMaterial?.id ?? null
      })
    });

    if (!response.ok) {
      const json = (await response.json()) as { error?: string };
      throw new Error(json.error ?? "コメント投稿に失敗しました");
    }
  };

  return (
    <>
      {!displayName ? <DisplayNameModal onSave={saveDisplayName} /> : null}
      <main className="mx-auto min-h-screen w-full max-w-2xl space-y-4 bg-slate-100 p-4 pb-28">
        <header className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-xs text-slate-500">聴衆画面</p>
          <h1 className="text-xl font-bold text-slate-900">{sessionTitle}</h1>
          <p className="mt-1 text-xs text-slate-500">表示名: {displayName || "未設定"}</p>
          {sessionEndedMessage ? <p className="mt-2 text-sm text-red-600">{sessionEndedMessage}</p> : null}
        </header>

        <MaterialViewer material={currentMaterial} />

        <section className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
          <h2 className="mb-3 text-lg font-semibold text-slate-900">コメント</h2>
          <CommentList comments={latestComments} emptyText="まだコメントがありません" />
        </section>
      </main>

      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white p-3 shadow-[0_-6px_20px_rgba(15,23,42,0.08)]">
        <div className="mx-auto w-full max-w-2xl">
          <CommentInput onSubmit={post} />
        </div>
      </div>
    </>
  );
}

