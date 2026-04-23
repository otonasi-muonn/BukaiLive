import { getAdminCookie } from "@/lib/cookies";
import { hashIp } from "@/lib/ip";
import { recordSecurityEvent } from "@/lib/rate-limit";
import { verifyAdminToken } from "@/lib/crypto";
import { getSessionById } from "@/features/session/api";

export async function assertAdminSession(sessionId: string, action: string, ip?: string) {
  const session = await getSessionById(sessionId);
  if (!session || !session.is_active) {
    return { ok: false as const, status: 404, message: "Session not found" };
  }

  const token = await getAdminCookie(sessionId);
  if (!token || !verifyAdminToken(token, session.admin_token_hash)) {
    if (ip) {
      await recordSecurityEvent({
        eventType: "admin_token_failed",
        sessionId,
        ipHash: hashIp(ip),
        action
      });
    }
    return { ok: false as const, status: 403, message: "Admin token is invalid" };
  }

  return { ok: true as const, session };
}

export async function canAccessAdminSession(sessionId: string): Promise<boolean> {
  const session = await getSessionById(sessionId);
  if (!session || !session.is_active) {
    return false;
  }

  const token = await getAdminCookie(sessionId);
  if (!token) {
    return false;
  }

  return verifyAdminToken(token, session.admin_token_hash);
}

