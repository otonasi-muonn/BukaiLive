"use client";

import { FormEvent, useState } from "react";

export function LandingClient() {
  const [title, setTitle] = useState("部会セッション");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSubmitting) {
      return;
    }

    const trimmed = title.trim();
    if (!trimmed) {
      setError("セッションタイトルを入力してください");
      return;
    }

    try {
      setIsSubmitting(true);
      setError(null);

      const response = await fetch("/api/sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: trimmed })
      });

      if (!response.ok) {
        const json = (await response.json()) as { error?: string };
        throw new Error(json.error ?? "セッション作成に失敗しました");
      }

      const json = (await response.json()) as { sessionId: string };
      window.location.href = `/admin/${json.sessionId}/panel`;
    } catch (err) {
      setError(err instanceof Error ? err.message : "セッション作成に失敗しました");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-gradient-to-br from-slate-100 to-slate-200 p-4">
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <p className="text-xs font-semibold uppercase tracking-widest text-slate-500">
          BukaiLive
        </p>
        <h1 className="mt-1 text-3xl font-bold text-slate-900">部会ライブ配信を始める</h1>
        <p className="mt-3 text-sm leading-relaxed text-slate-600">
          セッションを作成すると、聴衆用 QR、OBS オーバーレイ URL、操作パネルがまとめて発行されます。
          認証なしで参加できるので、QR を読んだら 10 秒で全員の手元に資料が届きます。
        </p>

        <form className="mt-6 space-y-4" onSubmit={submit}>
          <label className="block">
            <span className="mb-1 block text-sm text-slate-700">セッションタイトル</span>
            <input
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              maxLength={80}
              required
              placeholder="例: 2026 年 4 月 第 3 週部会"
              className="w-full rounded border border-slate-300 px-3 py-2 text-sm focus:border-slate-500 focus:outline-none focus:ring-1 focus:ring-slate-400"
            />
          </label>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full rounded-md bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-slate-800 disabled:bg-slate-400"
          >
            {isSubmitting ? "作成中..." : "セッション作成"}
          </button>
        </form>

        {error ? <p className="mt-3 text-sm text-red-600">{error}</p> : null}

        <section className="mt-8 space-y-2 border-t border-slate-100 pt-6 text-xs text-slate-500">
          <p>
            セッション作成者のブラウザには管理用 Cookie が発行されます。
            別端末では操作パネルを開けません。
          </p>
          <p>セッションデータは終了時または 24 時間後に自動削除されます。</p>
        </section>
      </div>
    </main>
  );
}
