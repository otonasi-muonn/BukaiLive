import { AdminPanelClient } from "@/features/panel/components/AdminPanelClient";
import { listComments } from "@/features/comment/api";
import { getCurrentMaterial, getMaterialHistory } from "@/features/material/api";
import { getSessionById } from "@/features/session/api";
import { SessionEndedNotice } from "@/components/shared/SessionEndedNotice";
import { AdminAccessDeniedNotice } from "@/components/shared/AdminAccessDeniedNotice";
import { createOverlayKey } from "@/lib/crypto";
import { appBaseUrl } from "@/lib/session-url";
import { canAccessAdminSession } from "@/features/auth/admin";

type PageProps = {
  params: Promise<{ sessionId: string }>;
};

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function AdminPanelPage({ params }: PageProps) {
  const { sessionId } = await params;

  const session = await getSessionById(sessionId);
  if (!session || !session.is_active) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-100 p-4">
        <SessionEndedNotice />
      </main>
    );
  }

  const canAccess = await canAccessAdminSession(sessionId);
  if (!canAccess) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-100 p-4">
        <AdminAccessDeniedNotice />
      </main>
    );
  }

  const [initialComments, initialCurrentMaterial, initialMaterialHistory] = await Promise.all([
    listComments(sessionId),
    getCurrentMaterial(sessionId),
    getMaterialHistory(sessionId)
  ]);

  const baseUrl = appBaseUrl();
  const audienceUrl = `${baseUrl}/s/${sessionId}`;
  const overlayUrl = `${baseUrl}/admin/${sessionId}/overlay?key=${createOverlayKey(sessionId)}`;

  return (
    <AdminPanelClient
      sessionId={sessionId}
      sessionTitle={session.title}
      audienceUrl={audienceUrl}
      overlayUrl={overlayUrl}
      initialComments={initialComments}
      initialCurrentMaterial={initialCurrentMaterial}
      initialMaterialHistory={initialMaterialHistory}
    />
  );
}
