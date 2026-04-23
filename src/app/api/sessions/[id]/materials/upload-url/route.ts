import { randomUUID } from "node:crypto";
import { NextRequest } from "next/server";
import { getSessionById } from "@/features/session/api";
import { assertAdminSession } from "@/features/auth/admin";
import { MATERIAL_BUCKET } from "@/lib/constants";
import { badRequest, forbidden, internalError, notFound, created } from "@/lib/http";
import { getClientIp } from "@/lib/ip";
import { getSupabaseServerClient } from "@/lib/supabase/server";
import { createMaterialUploadUrlSchema } from "@/lib/validation";
import { getPublicMaterialUrl } from "@/lib/storage";

type RouteParams = {
  params: Promise<{ id: string }>;
};

function normalizeExtension(filename: string): string {
  const ext = filename.split(".").pop()?.toLowerCase() ?? "";
  if (!ext || ext.length > 10 || !/^[a-z0-9]+$/.test(ext)) {
    return "bin";
  }
  return ext;
}

export async function POST(request: NextRequest, context: RouteParams) {
  try {
    const { id: sessionId } = await context.params;
    const auth = await assertAdminSession(sessionId, "material.upload-url", getClientIp(request));
    if (!auth.ok) {
      if (auth.status === 404) {
        return notFound(auth.message);
      }
      return forbidden(auth.message);
    }

    const parsed = createMaterialUploadUrlSchema.safeParse(await request.json());
    if (!parsed.success) {
      return badRequest(parsed.error.issues[0]?.message ?? "Invalid request");
    }

    const session = await getSessionById(sessionId);
    if (!session || !session.is_active) {
      return notFound("Session not found");
    }

    const extension = normalizeExtension(parsed.data.filename);
    const imagePath = `${sessionId}/${randomUUID()}.${extension}`;
    const supabase = getSupabaseServerClient();

    const { data, error } = await supabase.storage.from(MATERIAL_BUCKET).createSignedUploadUrl(imagePath);
    if (error || !data) {
      throw new Error(error?.message ?? "Failed to create upload URL");
    }

    return created({
      imagePath,
      uploadToken: data.token,
      publicUrl: getPublicMaterialUrl(imagePath)
    });
  } catch (error) {
    return internalError(error instanceof Error ? error.message : "Failed to generate upload URL");
  }
}

