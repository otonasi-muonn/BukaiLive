import { getPublicMaterialUrl } from "@/lib/storage";
import type { MaterialRow } from "@/types";

type MaterialViewerProps = {
  material: MaterialRow | null;
};

export function MaterialViewer({ material }: MaterialViewerProps) {
  if (!material) {
    return (
      <section className="rounded-lg border border-dashed border-slate-300 bg-slate-50 p-6 text-center text-slate-600">
        配信者が資料を配布するまでお待ちください
      </section>
    );
  }

  if (material.type === "text") {
    return (
      <section className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
        {material.title ? <h2 className="text-lg font-semibold text-slate-900">{material.title}</h2> : null}
        <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-slate-700">{material.body}</p>
      </section>
    );
  }

  const imageUrl = material.image_path ? getPublicMaterialUrl(material.image_path) : "";
  return (
    <section className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
      {material.title ? <h2 className="text-lg font-semibold text-slate-900">{material.title}</h2> : null}
      {imageUrl ? (
        <div className="mt-2 overflow-hidden rounded border border-slate-200">
          <img src={imageUrl} alt={material.title ?? "配布画像"} className="h-auto w-full" />
        </div>
      ) : null}
      {material.body ? <p className="mt-2 text-sm text-slate-700">{material.body}</p> : null}
    </section>
  );
}

