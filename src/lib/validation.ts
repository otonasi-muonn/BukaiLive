import { z } from "zod";
import {
  MAX_COMMENT_LENGTH,
  MAX_DISPLAY_NAME_LENGTH,
  MAX_IMAGE_FILE_SIZE,
  MAX_SESSION_TITLE_LENGTH
} from "@/lib/constants";

export const createSessionSchema = z.object({
  title: z.string().trim().min(1).max(MAX_SESSION_TITLE_LENGTH)
});

export const publishMaterialSchema = z
  .object({
    type: z.enum(["text", "image"]),
    title: z.string().trim().max(MAX_SESSION_TITLE_LENGTH).optional(),
    body: z.string().trim().max(5000).optional(),
    imagePath: z.string().trim().max(500).optional()
  })
  .superRefine((data, ctx) => {
    if (data.type === "text" && !data.body) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Text material requires body"
      });
    }
    if (data.type === "image" && !data.imagePath) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Image material requires imagePath"
      });
    }
  });

export const postCommentSchema = z.object({
  displayName: z.string().trim().min(1).max(MAX_DISPLAY_NAME_LENGTH),
  body: z.string().trim().min(1).max(MAX_COMMENT_LENGTH),
  materialId: z.string().uuid().nullable().optional()
});

export const createMaterialUploadUrlSchema = z.object({
  filename: z.string().trim().min(1).max(255),
  contentType: z
    .string()
    .trim()
    .min(1)
    .max(120)
    .regex(/^image\//, "Only image contentType is allowed"),
  size: z.number().int().min(1).max(MAX_IMAGE_FILE_SIZE)
});

