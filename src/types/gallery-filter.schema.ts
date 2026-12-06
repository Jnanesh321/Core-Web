
import { z } from "zod";

export const galleryFilterSchema = z.object({
  eventSlug: z.string().trim().optional(),
  category: z.string().trim().optional(),
  cursor: z.string().trim().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(50).default(12),
});

export type GalleryFilter = z.infer<
  typeof galleryFilterSchema
>;
