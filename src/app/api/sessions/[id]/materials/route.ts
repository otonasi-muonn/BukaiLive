import { NextRequest } from "next/server";
import { assertAdminSession } from "@/features/auth/admin";
import { publishMaterial } from "@/features/material/api";
import { badRequest, forbidden, internalError, notFound, created } from "@/lib/http";
import { getClientIp } from "@/lib/ip";
import { publishMaterialSchema } from "@/lib/validation";

type RouteParams = {
  params: Promise<{ id: string }>;
};

export async function POST(request: NextRequest, context: RouteParams) {
  try {
    const { id: sessionId } = await context.params;
    const auth = await assertAdminSession(sessionId, "material.publish", getClientIp(request));
    if (!auth.ok) {
      if (auth.status === 404) {
        return notFound(auth.message);
      }
      return forbidden(auth.message);
    }

    const json = await request.json();
    const parsed = publishMaterialSchema.safeParse(json);
    if (!parsed.success) {
      return badRequest(parsed.error.issues[0]?.message ?? "Invalid request");
    }

    const material = await publishMaterial({
      sessionId,
      type: parsed.data.type,
      title: parsed.data.title,
      body: parsed.data.body,
      imagePath: parsed.data.imagePath
    });

    return created({ material });
  } catch (error) {
    return internalError(error instanceof Error ? error.message : "Failed to publish material");
  }
}

