"use client";

import type { RealtimeStatus } from "@/features/comment/hooks/useRealtimeComments";

type ConnectionStatusBannerProps = {
  status: RealtimeStatus;
  /**
   * true の場合、エラー時にリロードを促すメッセージも表示する。
   * 画面フロー 9️⃣（接続切断・再接続）の「3 分後も失敗 → リロード推奨」に対応。
   */
  suggestReloadOnError?: boolean;
};

export function ConnectionStatusBanner({
  status,
  suggestReloadOnError = true
}: ConnectionStatusBannerProps) {
  if (status === "connected") {
    return null;
  }

  const label = (() => {
    switch (status) {
      case "connecting":
        return "リアルタイム接続を確立しています...";
      case "reconnecting":
        return "再接続中... しばらくお待ちください";
      case "error":
      default:
        return suggestReloadOnError
          ? "接続エラーが発生しました。ページをリロードしてください"
          : "接続エラーが発生しました";
    }
  })();

  const tone = status === "error" ? "bg-red-600" : "bg-amber-500";

  return (
    <div
      role="status"
      aria-live="polite"
      className={`fixed inset-x-0 top-0 z-[60] flex justify-center px-4 pt-2`}
    >
      <div
        className={`rounded-full ${tone} px-4 py-1.5 text-xs font-medium text-white shadow-lg`}
      >
        {label}
      </div>
    </div>
  );
}
