import { MATERIAL_BUCKET } from "@/lib/constants";

function trimTrailingSlash(value: string) {
  return value.endsWith("/") ? value.slice(0, -1) : value;
}

export function getPublicMaterialUrl(path: string): string {
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!base) {
    return path;
  }
  const normalized = path.startsWith("/") ? path.slice(1) : path;
  return `${trimTrailingSlash(base)}/storage/v1/object/public/${MATERIAL_BUCKET}/${normalized}`;
}

