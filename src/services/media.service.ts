import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { prisma } from "@/lib/prisma";
import { logAudit } from "@/services/audit.service";
import { AuthUser } from "@/types/auth.schema";
import {
  ALLOWED_IMAGE_MIME_TYPES,
  AllowedImageMimeType,
  MAX_IMAGE_SIZE_BYTES,
  MediaUploadMetadataInput,
  UploadedMediaResult,
} from "@/types/media.schema";

export class MediaUploadError extends Error {
  statusCode: number;
  code: string;

  constructor(code: string, message: string, statusCode: number) {
    super(message);
    this.name = "MediaUploadError";
    this.code = code;
    this.statusCode = statusCode;
  }
}

const MIME_TO_EXTENSION: Record<AllowedImageMimeType, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
};

const PUBLIC_UPLOADS_ROOT = path.resolve(process.cwd(), "public", "uploads");

/**
 * Inspects file header magic bytes to determine the actual image format,
 * preventing spoofed file extensions or Content-Type headers.
 */
export function detectImageMimeFromMagicBytes(
  buffer: Buffer
): AllowedImageMimeType | null {
  // JPEG: FF D8 FF
  if (
    buffer.length >= 3 &&
    buffer[0] === 0xff &&
    buffer[1] === 0xd8 &&
    buffer[2] === 0xff
  ) {
    return "image/jpeg";
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer.length >= 8 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return "image/png";
  }

  // WEBP: "RIFF" .... "WEBP"
  if (
    buffer.length >= 12 &&
    buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
    buffer.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return "image/webp";
  }

  // GIF: "GIF87a" or "GIF89a"
  if (buffer.length >= 6) {
    const header = buffer.subarray(0, 6).toString("ascii");
    if (header === "GIF87a" || header === "GIF89a") {
      return "image/gif";
    }
  }

  return null;
}

/**
 * Validates an uploaded image file (size, declared MIME, magic bytes),
 * persists it to local storage under public/uploads/, creates a Media record,
 * and records an AuditLog entry.
 */
export async function uploadValidatedImage(
  file: File | null,
  metadata: MediaUploadMetadataInput,
  actor: AuthUser,
  reqMeta?: { ip?: string; userAgent?: string }
): Promise<UploadedMediaResult> {
  if (!file || typeof file.arrayBuffer !== "function") {
    throw new MediaUploadError(
      "MISSING_FILE",
      "An image file is required in the 'file' field",
      400
    );
  }

  if (file.size === 0) {
    throw new MediaUploadError(
      "EMPTY_FILE",
      "Uploaded image file is empty (0 bytes)",
      400
    );
  }

  if (file.size > MAX_IMAGE_SIZE_BYTES) {
    throw new MediaUploadError(
      "FILE_TOO_LARGE",
      `Image file exceeds maximum allowed size of ${MAX_IMAGE_SIZE_BYTES / (1024 * 1024)} MB`,
      413
    );
  }

  const declaredMime = file.type as AllowedImageMimeType;
  if (!ALLOWED_IMAGE_MIME_TYPES.includes(declaredMime)) {
    throw new MediaUploadError(
      "UNSUPPORTED_MEDIA_TYPE",
      `Unsupported image MIME type. Allowed: ${ALLOWED_IMAGE_MIME_TYPES.join(", ")}`,
      415
    );
  }

  const buffer = Buffer.from(await file.arrayBuffer());

  if (buffer.length === 0) {
    throw new MediaUploadError(
      "EMPTY_FILE",
      "Uploaded image file is empty (0 bytes)",
      400
    );
  }

  if (buffer.length > MAX_IMAGE_SIZE_BYTES) {
    throw new MediaUploadError(
      "FILE_TOO_LARGE",
      `Image file exceeds maximum allowed size of ${MAX_IMAGE_SIZE_BYTES / (1024 * 1024)} MB`,
      413
    );
  }

  const detectedMime = detectImageMimeFromMagicBytes(buffer);
  if (!detectedMime || detectedMime !== declaredMime) {
    throw new MediaUploadError(
      "UNSUPPORTED_MEDIA_TYPE",
      "File content does not match a valid image header for the declared MIME type",
      415
    );
  }

  const ext = MIME_TO_EXTENSION[detectedMime];
  const now = new Date();
  const yearMonth = `${now.getUTCFullYear()}-${String(
    now.getUTCMonth() + 1
  ).padStart(2, "0")}`;

  const safeFilename = `${crypto.randomUUID()}.${ext}`;
  const pathSegments = metadata.folder
    ? [metadata.folder, yearMonth, safeFilename]
    : [yearMonth, safeFilename];

  const targetDir = path.resolve(
    PUBLIC_UPLOADS_ROOT,
    ...pathSegments.slice(0, -1)
  );
  const targetFile = path.resolve(PUBLIC_UPLOADS_ROOT, ...pathSegments);

  // Path traversal defense-in-depth
  if (!targetFile.startsWith(`${PUBLIC_UPLOADS_ROOT}${path.sep}`)) {
    throw new MediaUploadError(
      "INVALID_PATH",
      "Invalid upload storage path",
      400
    );
  }

  await fs.mkdir(targetDir, { recursive: true });
  await fs.writeFile(targetFile, buffer);

  const relativeStorageKey = pathSegments.join("/");
  const publicUrl = `/uploads/${relativeStorageKey}`;

  let createdMedia;
  try {
    createdMedia = await prisma.media.create({
      data: {
        url: publicUrl,
        type: detectedMime,
        title: metadata.altText || null,
        publicId: relativeStorageKey,
        uploaderId: actor.id,
        albumId: metadata.albumId || undefined,
      },
      select: {
        id: true,
        url: true,
        type: true,
        title: true,
        createdAt: true,
      },
    });
  } catch (dbErr) {
    // Best-effort cleanup of written file if DB persistence fails
    await fs.unlink(targetFile).catch(() => {});
    throw dbErr;
  }

  await logAudit({
    actorId: actor.id,
    action: "MEDIA_UPLOADED",
    entity: "Media",
    entityId: createdMedia.id,
    after: {
      id: createdMedia.id,
      url: createdMedia.url,
      mimeType: detectedMime,
      sizeBytes: buffer.length,
      altText: createdMedia.title,
    },
    ip: reqMeta?.ip,
    userAgent: reqMeta?.userAgent,
  });

  return {
    id: createdMedia.id,
    url: createdMedia.url,
    mimeType: detectedMime,
    sizeBytes: buffer.length,
    altText: createdMedia.title,
    createdAt: createdMedia.createdAt,
  };
}
