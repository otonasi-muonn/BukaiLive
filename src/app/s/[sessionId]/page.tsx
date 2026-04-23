import { AudienceClient } from "@/features/audience/components/AudienceClient";
import { listComments } from "@/features/comment/api";
import { getCurrentMaterial } from "@/features/material/api";
import { getSessionById } from "@/features/session/api";
import { SessionEndedNotice } from "@/components/shared/SessionEndedNotice";

type PageProps = {
  params: Promise<{ sessionId: string }>;
};

export default async function AudiencePage({ params }: PageProps) {
  const { sessionId } = await params;
  const session = await getSessionById(sessionId);

  if (!session || !session.is_active) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-100 p-4">
        <SessionEndedNotice />
      </main>
    );
  }

  const [initialComments, initialCurrentMaterial] = await Promise.all([
    listComments(sessionId),
    getCurrentMaterial(sessionId)
  ]);

  return (
    <AudienceClient
      sessionId={sessionId}
      sessionTitle={session.title}
      initialComments={initialComments}
      initialCurrentMaterial={initialCurrentMaterial}
    />
  );
}

