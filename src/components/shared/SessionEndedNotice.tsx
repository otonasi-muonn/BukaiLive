type SessionEndedNoticeProps = {
  title?: string;
};

export function SessionEndedNotice({ title = "セッションは終了しました" }: SessionEndedNoticeProps) {
  return (
    <div className="mx-auto max-w-xl rounded-lg border border-slate-200 bg-white p-8 text-center shadow-sm">
      <h1 className="text-2xl font-bold text-slate-900">{title}</h1>
      <p className="mt-3 text-sm text-slate-600">URLを再確認するか、配信者に最新の案内を確認してください。</p>
    </div>
  );
}

