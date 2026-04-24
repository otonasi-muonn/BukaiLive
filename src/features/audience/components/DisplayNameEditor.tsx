"use client";

import { FormEvent, useEffect, useState } from "react";
import { MAX_DISPLAY_NAME_LENGTH } from "@/lib/constants";

type DisplayNameEditorProps = {
  open: boolean;
  initialValue: string;
  onClose: () => void;
  onSave: (value: string) => void;
};

/**
 * D-1: 表示名は「設定アイコンで変更可」。
 * 聴衆画面の歯車アイコンから呼び出される表示名変更モーダル。
 */
export function DisplayNameEditor({ open, initialValue, onClose, onSave }: DisplayNameEditorProps) {
  const [value, setValue] = useState(initialValue);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setValue(initialValue);
      setError(null);
    }
  }, [open, initialValue]);

  if (!open) {
    return null;
  }

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = value.trim();
    if (!trimmed) {
      setError("表示名を入力してください");
      return;
    }
    if (trimmed.length > MAX_DISPLAY_NAME_LENGTH) {
      setError(`表示名は ${MAX_DISPLAY_NAME_LENGTH} 文字以内で入力してください`);
      return;
    }
    onSave(trimmed);
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4"
    >
      <div className="w-full max-w-sm rounded-lg bg-white p-5 shadow-xl">
        <h2 className="text-lg font-semibold text-slate-900">表示名を変更</h2>
        <p className="mt-1 text-xs text-slate-500">
          このデバイスに保存され、次回以降も自動で利用されます。
        </p>

        <form className="mt-4 space-y-3" onSubmit={submit}>
          <input
            value={value}
            onChange={(event) => setValue(event.target.value)}
            maxLength={MAX_DISPLAY_NAME_LENGTH}
            className="w-full rounded border border-slate-300 px-3 py-2 text-sm"
            autoFocus
          />
          {error ? <p className="text-sm text-red-600">{error}</p> : null}

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded border border-slate-300 px-3 py-2 text-sm text-slate-700 hover:bg-slate-100"
            >
              キャンセル
            </button>
            <button
              type="submit"
              className="rounded bg-slate-900 px-3 py-2 text-sm font-semibold text-white"
            >
              保存
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
