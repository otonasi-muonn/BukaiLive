"use client";

import { FormEvent, useState } from "react";

type CommentInputProps = {
  onSubmit: (body: string) => Promise<void>;
  disabled?: boolean;
};

export function CommentInput({ onSubmit, disabled = false }: CommentInputProps) {
  const [value, setValue] = useState("");
  const [posting, setPosting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!value.trim() || posting || disabled) {
      return;
    }

    try {
      setPosting(true);
      setError(null);
      await onSubmit(value.trim());
      setValue("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "コメント投稿に失敗しました");
    } finally {
      setPosting(false);
    }
  };

  return (
    <form className="space-y-2" onSubmit={submit}>
      <div className="flex gap-2">
        <input
          value={value}
          onChange={(event) => setValue(event.target.value)}
          maxLength={200}
          placeholder="コメントを入力"
          className="flex-1 rounded border border-slate-300 px-3 py-2 text-sm"
          disabled={posting || disabled}
        />
        <button
          type="submit"
          disabled={posting || disabled}
          className="rounded bg-slate-900 px-4 py-2 text-sm font-semibold text-white disabled:bg-slate-400"
        >
          送信
        </button>
      </div>
      {error ? <p className="text-sm text-red-600">{error}</p> : null}
    </form>
  );
}

