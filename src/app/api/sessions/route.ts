import { NextRequest } from "next/server";
import { createSessionRecord } from "@/features/session/api";
import { setAdminCookie } from "@/lib/cookies";
import { generateAdminToken } from "@/lib/crypto";
import { created, badRequest, tooManyRequests, internalError } from "@/lib/http";
import { getClientIp, hashIp } from "@/lib/ip";
import { isRateLimited, recordSecurityEvent, registerRateLimitEvent } from "@/lib/rate-limit";
import { createSessionSchema } from "@/lib/validation";
import { createOverlayKey } from "@/lib/crypto";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = createSessionSchema.safeParse(body);
    if (!parsed.success) {
      return badRequest(parsed.error.issues[0]?.message ?? "Invalid request");
    }

    const ipHash = hashIp(getClientIp(request));
    const limited = await isRateLimited({
      ipHash,
      eventKey: "session_create",
      windowSeconds: 60 * 60,
      maxCount: 5
    });

    if (limited) {
      await recordSecurityEvent({
        eventType: "session_rate_limited",
        ipHash,
        action: "session.create"
      });
      return tooManyRequests("Too many sessions created from this IP");
    }

    const token = generateAdminToken();
    const session = await createSessionRecord({
      title: parsed.data.title,
      rawAdminToken: token
    });

    await setAdminCookie(session.id, token);
    await registerRateLimitEvent({
      ipHash,
      eventKey: "session_create"
    });

    return created({
      sessionId: session.id,
      title: session.title,
      expiresAt: session.expires_at,
      overlayKey: createOverlayKey(session.id)
    });
  } catch (error) {
    return internalError(error instanceof Error ? error.message : "Failed to create session");
  }
}

