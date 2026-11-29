import { z } from "zod";

export const ALLOWED_IMAGE_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
] as const;

export type AllowedImageMimeType = (typeof ALLOWED_IMAGE_MIME_TYPES)[number];

export const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

export const mediaUploadMetadataSchema = z.object({
  altText: z
    .string()
    .trim()
    .max(200, "Alt text must be at most 200 characters")
    .optional(),
  folder: z
    .string()
    .trim()
    .regex(
      /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
      "Folder must be a lowercase alphanumeric slug"
    )
    .max(50, "Folder slug must be at most 50 characters")
    .optional(),
  albumId: z
    .string()
    .trim()
    .min(1, "Album ID cannot be empty")
    .max(64)
    .optional(),
});

export type MediaUploadMetadataInput = z.infer<typeof mediaUploadMetadataSchema>;

export interface UploadedMediaResult {
  id: string;
  url: string;
  mimeType: AllowedImageMimeType;
  sizeBytes: number;
  altText: string | null;
  createdAt: Date;
}
