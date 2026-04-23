import { NextRequest } from "next/server";
import { assertAdminSession } from "@/features/auth/admin";
import { deleteSession } from "@/features/session/api";
import { clearAdminCookie } from "@/lib/cookies";
import { forbidden, internalError, notFound, ok } from "@/lib/http";
import { getClientIp } from "@/lib/ip";

type RouteParams = {
  params: Promise<{ id: string }>;
};

export async function DELETE(request: NextRequest, context: RouteParams) {
  try {
    const { id: sessionId } = await context.params;
    const auth = await assertAdminSession(sessionId, "session.delete", getClientIp(request));

    if (!auth.ok) {
      if (auth.status === 404) {
        return notFound(auth.message);
      }
      return forbidden(auth.message);
    }

    await deleteSession(sessionId);
    await clearAdminCookie(sessionId);
    return ok({ success: true });
  } catch (error) {
    return internalError(error instanceof Error ? error.message : "Failed to delete session");
  }
}

