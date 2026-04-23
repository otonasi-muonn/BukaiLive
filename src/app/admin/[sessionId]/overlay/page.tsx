import { OverlayChat } from "@/features/overlay/components/OverlayChat";
import { listComments } from "@/features/comment/api";
import { verifyOverlayKey } from "@/lib/crypto";

type PageProps = {
  params: Promise<{ sessionId: string }>;
  searchParams: Promise<{ key?: string }>;
};

export default async function OverlayPage({ params, searchParams }: PageProps) {
  const { sessionId } = await params;
  const key = (await searchParams).key;

  if (!key || !verifyOverlayKey(sessionId, key)) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-black text-white">
        <p className="text-sm text-red-300">Invalid overlay key</p>
      </main>
    );
  }

  const initialComments = await listComments(sessionId);
  return <OverlayChat sessionId={sessionId} initialComments={initialComments} />;
}

