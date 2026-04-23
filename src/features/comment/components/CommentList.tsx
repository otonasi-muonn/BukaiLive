import type { CommentRow } from "@/types";

type CommentListProps = {
  comments: CommentRow[];
  onDelete?: (commentId: string) => void;
  emptyText?: string;
};

function formatTime(iso: string) {
  const date = new Date(iso);
  return `${date.getHours().toString().padStart(2, "0")}:${date
    .getMinutes()
    .toString()
    .padStart(2, "0")}`;
}

export function CommentList({ comments, onDelete, emptyText = "コメントはまだありません" }: CommentListProps) {
  if (comments.length === 0) {
    return <p className="text-sm text-slate-500">{emptyText}</p>;
  }

  return (
    <ul className="space-y-2">
      {comments.map((comment) => (
        <li
          key={comment.id}
          className="rounded border border-slate-200 bg-white px-3 py-2 text-sm shadow-sm"
        >
          <div className="flex items-center justify-between gap-2">
            <p className="font-semibold text-slate-800">{comment.display_name}</p>
            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-400">{formatTime(comment.created_at)}</span>
              {onDelete ? (
                <button
                  type="button"
                  className="rounded bg-red-50 px-2 py-1 text-xs text-red-600 hover:bg-red-100"
                  onClick={() => onDelete(comment.id)}
                >
                  削除
                </button>
              ) : null}
            </div>
          </div>
          <p className="mt-1 whitespace-pre-wrap text-slate-700">{comment.body}</p>
        </li>
      ))}
    </ul>
  );
}

