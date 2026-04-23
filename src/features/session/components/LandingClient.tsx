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

    try {
      setIsSubmitting(true);
      setError(null);

      const response = await fetch("/api/sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: title.trim() })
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
    <main className="flex min-h-screen items-center justify-center bg-slate-100 p-4">
      <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h1 className="text-2xl font-bold text-slate-900">BukaiLive</h1>
        <p className="mt-2 text-sm text-slate-600">
          セッションを作成して、聴衆向けURL・OBSオーバーレイを配布できます。
        </p>

        <form className="mt-5 space-y-3" onSubmit={submit}>
          <label className="block">
            <span className="mb-1 block text-sm text-slate-600">セッションタイトル</span>
            <input
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              maxLength={80}
              required
              className="w-full rounded border border-slate-300 px-3 py-2 text-sm"
            />
          </label>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full rounded bg-slate-900 px-4 py-2 text-sm font-semibold text-white disabled:bg-slate-400"
          >
            セッション作成
          </button>
        </form>

        {error ? <p className="mt-3 text-sm text-red-600">{error}</p> : null}
      </div>
    </main>
  );
}

