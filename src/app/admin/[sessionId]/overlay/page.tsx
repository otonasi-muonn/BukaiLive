import { OverlayChat } from "@/features/overlay/components/OverlayChat";
import { listComments } from "@/features/comment/api";
import { getSessionById } from "@/features/session/api";
import { verifyOverlayKey } from "@/lib/crypto";

type PageProps = {
  params: Promise<{ sessionId: string }>;
  searchParams: Promise<{ key?: string }>;
};

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function OverlayPage({ params, searchParams }: PageProps) {
  const { sessionId } = await params;
  const { key } = await searchParams;

  if (!key || !verifyOverlayKey(sessionId, key)) {
    return (
      <main className="flex min-h-screen items-center justify-center">
        <p className="rounded bg-black/70 px-4 py-2 text-sm text-red-300">
          Invalid overlay key
        </p>
      </main>
    );
  }

  const session = await getSessionById(sessionId);
  if (!session || !session.is_active) {
    return (
      <main className="flex min-h-screen items-center justify-center">
        <p className="rounded bg-black/70 px-4 py-2 text-sm text-white/80">
          セッションは終了しています
        </p>
      </main>
    );
  }

  const initialComments = await listComments(sessionId);
  return <OverlayChat sessionId={sessionId} initialComments={initialComments} />;
}
