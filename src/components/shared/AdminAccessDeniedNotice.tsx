type AdminAccessDeniedNoticeProps = {
  title?: string;
};

export function AdminAccessDeniedNotice({
  title = "配信者権限が必要です"
}: AdminAccessDeniedNoticeProps) {
  return (
    <div className="mx-auto max-w-xl rounded-lg border border-amber-200 bg-white p-8 text-center shadow-sm">
      <h1 className="text-2xl font-bold text-slate-900">{title}</h1>
      <p className="mt-3 text-sm text-slate-600">
        この画面はセッション作成時に発行された管理用Cookieがある端末だけ表示できます。
      </p>
    </div>
  );
}

