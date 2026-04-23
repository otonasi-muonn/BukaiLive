import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { env } from "@/lib/env";

function hashToken(raw: string): string {
  return createHash("sha256")
    .update(`${raw}:${env.adminTokenPepper()}`)
    .digest("hex");
}

export function generateAdminToken(): string {
  return randomBytes(32).toString("hex");
}

export function hashAdminToken(token: string): string {
  return hashToken(token);
}

export function verifyAdminToken(token: string, expectedHash: string): boolean {
  const tokenHash = hashToken(token);
  const a = Buffer.from(tokenHash);
  const b = Buffer.from(expectedHash);
  if (a.length !== b.length) {
    return false;
  }
  return timingSafeEqual(a, b);
}

export function createOverlayKey(sessionId: string): string {
  return createHmac("sha256", env.adminTokenPepper()).update(sessionId).digest("hex");
}

export function verifyOverlayKey(sessionId: string, key: string): boolean {
  const expected = createOverlayKey(sessionId);
  const a = Buffer.from(key);
  const b = Buffer.from(expected);
  if (a.length !== b.length) {
    return false;
  }
  return timingSafeEqual(a, b);
}

