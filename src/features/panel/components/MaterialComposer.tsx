"use client";

import { ChangeEvent, FormEvent, useState } from "react";
import { MATERIAL_BUCKET } from "@/lib/constants";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import type { MaterialRow } from "@/types";

type MaterialComposerProps = {
  sessionId: string;
  onPublished: (material: MaterialRow) => Promise<void> | void;
};

type MaterialType = "text" | "image";

export function MaterialComposer({ sessionId, onPublished }: MaterialComposerProps) {
  const [type, setType] = useState<MaterialType>("text");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [imagePath, setImagePath] = useState("");
  const [imagePublicUrl, setImagePublicUrl] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const onImageChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }

    setError(null);
    setMessage(null);
    setIsUploadingImage(true);

    try {
      const response = await fetch(`/api/sessions/${sessionId}/materials/upload-url`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          filename: file.name,
          contentType: file.type || "application/octet-stream",
          size: file.size
        })
      });

      if (!response.ok) {
        const json = (await response.json()) as { error?: string };
        throw new Error(json.error ?? "画像アップロードに失敗しました");
      }

      const json = (await response.json()) as {
        imagePath: string;
        uploadToken: string;
        publicUrl: string;
      };

      const supabase = getSupabaseBrowserClient();
      const { error: uploadError } = await supabase.storage
        .from(MATERIAL_BUCKET)
        .uploadToSignedUrl(json.imagePath, json.uploadToken, file);

      if (uploadError) {
        throw new Error(uploadError.message);
      }

      setImagePath(json.imagePath);
      setImagePublicUrl(json.publicUrl);
      setMessage("画像をアップロードしました");
    } catch (err) {
      setError(err instanceof Error ? err.message : "画像アップロードに失敗しました");
      setImagePath("");
      setImagePublicUrl("");
    } finally {
      setIsUploadingImage(false);
      event.target.value = "";
    }
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSubmitting || isUploadingImage) {
      return;
    }

    setIsSubmitting(true);
    setError(null);
    setMessage(null);

    try {
      const response = await fetch(`/api/sessions/${sessionId}/materials`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type,
          title: title.trim() || undefined,
          body: type === "text" ? body.trim() : undefined,
          imagePath: type === "image" ? imagePath.trim() : undefined
        })
      });

      if (!response.ok) {
        const json = (await response.json()) as { error?: string };
        throw new Error(json.error ?? "資料の配布に失敗しました");
      }

      setMessage("配布しました");
      if (type === "text") {
        setBody("");
      } else {
        setImagePath("");
        setImagePublicUrl("");
      }

      const json = (await response.json()) as { material: MaterialRow };
      await onPublished(json.material);
    } catch (err) {
      setError(err instanceof Error ? err.message : "資料配布に失敗しました");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
      <h2 className="text-lg font-semibold text-slate-900">資料配布</h2>

      <form className="mt-4 space-y-3" onSubmit={submit}>
        <div className="flex items-center gap-3 text-sm">
          <label className="flex items-center gap-1">
            <input
              type="radio"
              name="materialType"
              checked={type === "text"}
              onChange={() => {
                setType("text");
                setImagePath("");
                setImagePublicUrl("");
                setMessage(null);
                setError(null);
              }}
            />
            テキスト
          </label>
          <label className="flex items-center gap-1">
            <input
              type="radio"
              name="materialType"
              checked={type === "image"}
              onChange={() => {
                setType("image");
                setBody("");
                setMessage(null);
                setError(null);
              }}
            />
            画像
          </label>
        </div>

        <div>
          <label className="mb-1 block text-sm text-slate-600" htmlFor="material-title">
            タイトル（任意）
          </label>
          <input
            id="material-title"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            maxLength={80}
            className="w-full rounded border border-slate-300 px-3 py-2 text-sm"
          />
        </div>

        {type === "text" ? (
          <div>
            <label className="mb-1 block text-sm text-slate-600" htmlFor="material-body">
              本文
            </label>
            <textarea
              id="material-body"
              value={body}
              onChange={(event) => setBody(event.target.value)}
              rows={5}
              maxLength={5000}
              className="w-full rounded border border-slate-300 px-3 py-2 text-sm"
              required
            />
          </div>
        ) : (
          <div className="space-y-2">
            <label className="mb-1 block text-sm text-slate-600" htmlFor="material-image-file">
              画像ファイル
            </label>
            <input
              id="material-image-file"
              type="file"
              accept="image/*"
              onChange={(event) => void onImageChange(event)}
              className="w-full rounded border border-slate-300 px-3 py-2 text-sm"
              disabled={isUploadingImage}
            />
            {isUploadingImage ? <p className="text-xs text-slate-500">アップロード中...</p> : null}
            {imagePublicUrl ? (
              <img
                src={imagePublicUrl}
                alt="uploaded material preview"
                className="max-h-64 w-full rounded border border-slate-200 object-contain"
              />
            ) : null}
          </div>
        )}

        <button
          type="submit"
          disabled={isSubmitting || isUploadingImage || (type === "image" && !imagePath)}
          className="rounded bg-slate-900 px-4 py-2 text-sm font-semibold text-white disabled:bg-slate-400"
        >
          この内容を配布
        </button>
      </form>

      {error ? <p className="mt-2 text-sm text-red-600">{error}</p> : null}
      {message ? <p className="mt-2 text-sm text-emerald-600">{message}</p> : null}
    </section>
  );
}

