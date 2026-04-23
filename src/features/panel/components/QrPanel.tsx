"use client";

import { useEffect, useMemo, useState } from "react";
import QRCode from "qrcode";

type QrPanelProps = {
  audienceUrl: string;
  overlayUrl: string;
};

export function QrPanel({ audienceUrl, overlayUrl }: QrPanelProps) {
  const [copied, setCopied] = useState<string | null>(null);
  const [qrImageUrl, setQrImageUrl] = useState<string>("");
  const qrDataOptions = useMemo(() => ({ margin: 1, width: 240 }), []);

  useEffect(() => {
    let alive = true;
    void QRCode.toDataURL(audienceUrl, qrDataOptions)
      .then((value) => {
        if (alive) {
          setQrImageUrl(value);
        }
      })
      .catch(() => {
        if (alive) {
          setQrImageUrl("");
        }
      });
    return () => {
      alive = false;
    };
  }, [audienceUrl, qrDataOptions]);

  const copy = async (value: string, key: string) => {
    await navigator.clipboard.writeText(value);
    setCopied(key);
    setTimeout(() => setCopied(null), 1500);
  };

  return (
    <section className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
      <h2 className="text-lg font-semibold text-slate-900">共有リンク</h2>
      <div className="mt-4 space-y-4 text-sm">
        <div className="flex flex-col items-start gap-2">
          <p className="font-medium text-slate-700">聴衆用 QR</p>
          {qrImageUrl ? (
            <img src={qrImageUrl} alt="Audience QR code" className="h-52 w-52 rounded border border-slate-200" />
          ) : (
            <p className="text-slate-500">QR生成中...</p>
          )}
        </div>

        <div>
          <p className="font-medium text-slate-700">聴衆 URL</p>
          <div className="mt-1 flex items-center gap-2">
            <code className="flex-1 overflow-x-auto rounded bg-slate-100 px-2 py-1 text-xs">{audienceUrl}</code>
            <button
              type="button"
              onClick={() => void copy(audienceUrl, "audience")}
              className="rounded bg-slate-900 px-3 py-1 text-xs font-semibold text-white"
            >
              コピー
            </button>
          </div>
        </div>

        <div>
          <p className="font-medium text-slate-700">OBS オーバーレイ URL</p>
          <div className="mt-1 flex items-center gap-2">
            <code className="flex-1 overflow-x-auto rounded bg-slate-100 px-2 py-1 text-xs">{overlayUrl}</code>
            <button
              type="button"
              onClick={() => void copy(overlayUrl, "overlay")}
              className="rounded bg-slate-900 px-3 py-1 text-xs font-semibold text-white"
            >
              コピー
            </button>
          </div>
        </div>

        {copied ? <p className="text-emerald-600">コピーしました</p> : null}
      </div>
    </section>
  );
}

