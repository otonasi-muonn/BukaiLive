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

/**
 * カテゴリ B: 資料配布（テキスト・画像）。
 * 画像は Supabase Storage の signed upload URL 経由で直接アップロードし、
 * 資料レコードは /api/sessions/[id]/materials に POST する。
 */
export function MaterialComposer({ sessionId, onPublished }: MaterialComposerProps) {
  const [type, setType] = useState<MaterialType>("text");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [caption, setCaption] = useState("");
  const [imagePath, setImagePath] = useState("");
  const [imagePublicUrl, setImagePublicUrl] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const resetFeedback = () => {
    setError(null);
    setMessage(null);
  };

  const onImageChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }

    resetFeedback();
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
        .uploadToSignedUrl(json.imagePath, json.uploadToken, file, {
          contentType: file.type || "application/octet-stream"
        });

      if (uploadError) {
        throw new Error(uploadError.message);
      }

      setImagePath(json.imagePath);
      setImagePublicUrl(json.publicUrl);
      setMessage("画像をアップロードしました。『この内容を配布』で全員に配信できます。");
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
    resetFeedback();

    try {
      const response = await fetch(`/api/sessions/${sessionId}/materials`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type,
          title: title.trim() || undefined,
          body: type === "text" ? body.trim() : caption.trim() || undefined,
          imagePath: type === "image" ? imagePath.trim() : undefined
        })
      });

      if (!response.ok) {
        const json = (await response.json()) as { error?: string };
        throw new Error(json.error ?? "資料の配布に失敗しました");
      }

      setMessage("全員の画面に配布しました");
      setTitle("");
      if (type === "text") {
        setBody("");
      } else {
        setImagePath("");
        setImagePublicUrl("");
        setCaption("");
      }

      const json = (await response.json()) as { material: MaterialRow };
      await onPublished(json.material);
    } catch (err) {
      setError(err instanceof Error ? err.message : "資料配布に失敗しました");
    } finally {
      setIsSubmitting(false);
    }
  };

  const switchType = (next: MaterialType) => {
    setType(next);
    resetFeedback();
    if (next === "text") {
      setImagePath("");
      setImagePublicUrl("");
      setCaption("");
    } else {
      setBody("");
    }
  };

  const canSubmit =
    !isSubmitting &&
    !isUploadingImage &&
    ((type === "text" && body.trim().length > 0) || (type === "image" && imagePath.length > 0));

  return (
    <section className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
      <h2 className="text-lg font-semibold text-slate-900">資料配布</h2>
      <p className="mt-1 text-xs text-slate-500">
        テキストまたは画像を全聴衆のスマホに即時反映します。
      </p>

      <form className="mt-4 space-y-3" onSubmit={submit}>
        <div className="flex items-center gap-3 text-sm">
          <label className="flex items-center gap-1">
            <input
              type="radio"
              name="materialType"
              checked={type === "text"}
              onChange={() => switchType("text")}
            />
            テキスト
          </label>
          <label className="flex items-center gap-1">
            <input
              type="radio"
              name="materialType"
              checked={type === "image"}
              onChange={() => switchType("image")}
            />
            画像
          </label>
        </div>

        <div>
          <label className="mb-1 block text-sm text-slate-600" htmlFor="material-title">
            タイトル（任意・最大80文字）
          </label>
          <input
            id="material-title"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            maxLength={80}
            className="w-full rounded border border-slate-300 px-3 py-2 text-sm"
            placeholder="例: 受賞作品紹介"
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
              placeholder="ここに配布したい文章を入力"
              required
            />
          </div>
        ) : (
          <div className="space-y-2">
            <label className="block text-sm text-slate-600" htmlFor="material-image-file">
              画像ファイル（画像形式のみ）
            </label>
            <input
              id="material-image-file"
              type="file"
              accept="image/*"
              onChange={(event) => void onImageChange(event)}
              className="block w-full text-sm"
              disabled={isUploadingImage}
            />
            {isUploadingImage ? <p className="text-xs text-slate-500">アップロード中...</p> : null}
            {imagePublicUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={imagePublicUrl}
                alt="アップロード済みプレビュー"
                className="max-h-64 w-full rounded border border-slate-200 object-contain"
              />
            ) : null}

            <label className="mt-2 block text-sm text-slate-600" htmlFor="material-caption">
              キャプション（任意）
            </label>
            <input
              id="material-caption"
              value={caption}
              onChange={(event) => setCaption(event.target.value)}
              maxLength={200}
              className="w-full rounded border border-slate-300 px-3 py-2 text-sm"
              placeholder="画像に添えるひとこと"
            />
          </div>
        )}

        <button
          type="submit"
          disabled={!canSubmit}
          className="rounded bg-slate-900 px-4 py-2 text-sm font-semibold text-white disabled:bg-slate-400"
        >
          {isSubmitting ? "配布中..." : "この内容を配布"}
        </button>
      </form>

      {error ? <p className="mt-2 text-sm text-red-600">{error}</p> : null}
      {message ? <p className="mt-2 text-sm text-emerald-600">{message}</p> : null}
    </section>
  );
}
