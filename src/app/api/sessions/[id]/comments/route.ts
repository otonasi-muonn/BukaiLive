import { NextRequest } from "next/server";
import { getSessionById } from "@/features/session/api";
import { postComment } from "@/features/comment/api";
import { badRequest, internalError, notFound, tooManyRequests, created } from "@/lib/http";
import { getClientIp, hashIp } from "@/lib/ip";
import { isRateLimited, recordSecurityEvent, registerRateLimitEvent } from "@/lib/rate-limit";
import { postCommentSchema } from "@/lib/validation";

type RouteParams = {
  params: Promise<{ id: string }>;
};

export async function POST(request: NextRequest, context: RouteParams) {
  try {
    const { id: sessionId } = await context.params;
    const session = await getSessionById(sessionId);
    if (!session || !session.is_active) {
      return notFound("Session not found");
    }

    const parsed = postCommentSchema.safeParse(await request.json());
    if (!parsed.success) {
      return badRequest(parsed.error.issues[0]?.message ?? "Invalid request");
    }

    const ipHash = hashIp(getClientIp(request));
    const limited = await isRateLimited({
      ipHash,
      sessionId,
      eventKey: "comment_post",
      windowSeconds: 1,
      maxCount: 1
    });

    if (limited) {
      await recordSecurityEvent({
        eventType: "comment_rate_limited",
        sessionId,
        ipHash,
        action: "comment.post"
      });
      return tooManyRequests("送りすぎです。1秒待ってから再送してください。");
    }

    const comment = await postComment({
      sessionId,
      displayName: parsed.data.displayName,
      body: parsed.data.body,
      materialId: parsed.data.materialId ?? null
    });

    await registerRateLimitEvent({
      ipHash,
      sessionId,
      eventKey: "comment_post"
    });

    return created({ comment });
  } catch (error) {
    return internalError(error instanceof Error ? error.message : "Failed to post comment");
  }
}

