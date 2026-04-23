import { NextRequest } from "next/server";
import { assertAdminSession } from "@/features/auth/admin";
import { deleteCommentById, getCommentById } from "@/features/comment/api";
import { badRequest, forbidden, internalError, notFound, ok } from "@/lib/http";
import { getClientIp } from "@/lib/ip";

type RouteParams = {
  params: Promise<{ id: string }>;
};

export async function DELETE(request: NextRequest, context: RouteParams) {
  try {
    const sessionId = request.nextUrl.searchParams.get("sessionId");
    if (!sessionId) {
      return badRequest("sessionId query is required");
    }

    const auth = await assertAdminSession(sessionId, "comment.delete", getClientIp(request));
    if (!auth.ok) {
      if (auth.status === 404) {
        return notFound(auth.message);
      }
      return forbidden(auth.message);
    }

    const { id: commentId } = await context.params;
    const comment = await getCommentById(commentId);
    if (!comment) {
      return notFound("Comment not found");
    }

    if (comment.session_id !== sessionId) {
      return forbidden("Comment does not belong to this session");
    }

    await deleteCommentById(commentId, sessionId);
    return ok({ success: true });
  } catch (error) {
    return internalError(error instanceof Error ? error.message : "Failed to delete comment");
  }
}

