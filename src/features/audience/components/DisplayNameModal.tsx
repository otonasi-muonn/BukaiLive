"use client";

import { FormEvent, useState } from "react";

type DisplayNameModalProps = {
  onSave: (value: string) => void;
};

export function DisplayNameModal({ onSave }: DisplayNameModalProps) {
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = value.trim();
    if (!trimmed) {
      setError("表示名を入力してください");
      return;
    }
    if (trimmed.length > 30) {
      setError("表示名は30文字以内で入力してください");
      return;
    }
    onSave(trimmed);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
      <div className="w-full max-w-sm rounded-lg bg-white p-5 shadow-xl">
        <h2 className="text-lg font-semibold text-slate-900">表示名を入力</h2>
        <p className="mt-1 text-sm text-slate-600">最初の1回だけ入力します（端末に保存されます）。</p>

        <form className="mt-4 space-y-3" onSubmit={submit}>
          <input
            value={value}
            onChange={(event) => setValue(event.target.value)}
            maxLength={30}
            placeholder="例: ぶかい太郎"
            className="w-full rounded border border-slate-300 px-3 py-2 text-sm"
            autoFocus
          />
          <button
            type="submit"
            className="w-full rounded bg-slate-900 px-3 py-2 text-sm font-semibold text-white"
          >
            参加する
          </button>
        </form>

        {error ? <p className="mt-2 text-sm text-red-600">{error}</p> : null}
      </div>
    </div>
  );
}

