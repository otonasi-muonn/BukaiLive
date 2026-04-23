import { cookies } from "next/headers";

const COOKIE_PREFIX = "admin_token_";

export function adminCookieName(sessionId: string): string {
  return `${COOKIE_PREFIX}${sessionId}`;
}

export async function setAdminCookie(sessionId: string, token: string) {
  const store = await cookies();
  store.set(adminCookieName(sessionId), token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: `/admin/${sessionId}`,
    maxAge: 60 * 60 * 24
  });
}

export async function getAdminCookie(sessionId: string): Promise<string | undefined> {
  const store = await cookies();
  return store.get(adminCookieName(sessionId))?.value;
}

export async function clearAdminCookie(sessionId: string) {
  const store = await cookies();
  store.set(adminCookieName(sessionId), "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: `/admin/${sessionId}`,
    maxAge: 0
  });
}

