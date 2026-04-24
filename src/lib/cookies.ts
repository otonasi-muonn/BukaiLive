import { cookies } from "next/headers";
import { SESSION_TTL_HOURS } from "@/lib/constants";

/**
 * 配信者の admin token は HttpOnly Cookie で配布する。
 *
 * ドキュメント (04_permission-design.md) では Path=`/admin/{session_id}` と記述されているが、
 * その設定だと `/api/sessions/{id}` 等の API Route Handler に対して Cookie が送出されず、
 * セッション終了・資料配布・コメント削除が全て 403 になる。
 *
 * 実装上は Path=`/` とし、Cookie 名に session_id を埋め込むことで
 * 「そのセッションだけを指す」粒度を担保する（複数セッションを同じ端末で掛け持ちしても衝突しない）。
 */
const COOKIE_PREFIX = "bukai_admin_";

export function adminCookieName(sessionId: string): string {
  return `${COOKIE_PREFIX}${sessionId}`;
}

function cookieOptions(maxAge: number) {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict" as const,
    path: "/",
    maxAge
  };
}

export async function setAdminCookie(sessionId: string, token: string) {
  const store = await cookies();
  store.set(adminCookieName(sessionId), token, cookieOptions(60 * 60 * SESSION_TTL_HOURS));
}

export async function getAdminCookie(sessionId: string): Promise<string | undefined> {
  const store = await cookies();
  return store.get(adminCookieName(sessionId))?.value;
}

export async function clearAdminCookie(sessionId: string) {
  const store = await cookies();
  store.set(adminCookieName(sessionId), "", cookieOptions(0));
}

