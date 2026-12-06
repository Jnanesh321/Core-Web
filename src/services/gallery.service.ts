
import { ApprovalStatus, Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { GalleryFilter } from "@/types/gallery-filter.schema";

// Fields required for the public gallery list API
const galleryPublicSelect = {
  id: true,
  title: true,
  date: true,
  coverUrl: true,
  category: true,
  event: {
    select: {
      slug: true,
      title: true,
    },
  },
  _count: {
    select: {
      media: {
        where: {
          status: ApprovalStatus.PUBLISHED,
        },
      },
    },
  },
} satisfies Prisma.AlbumSelect;

type GalleryAlbum = Prisma.AlbumGetPayload<{
  select: typeof galleryPublicSelect;
}>;

// Format album records for the API response
function formatGalleryAlbum(album: GalleryAlbum) {
  return {
    id: album.id,
    title: album.title,
    date: album.date,
    coverUrl: album.coverUrl,
    photoCount: album._count.media,

    ...(album.event
      ? {
          event: {
            slug: album.event.slug,
            title: album.event.title,
          },
        }
      : {}),
  };
}

/**
 * Lists published gallery albums with optional filters
 * and cursor-based pagination.
 */
export async function listPublicGallery(query: GalleryFilter) {
  const { eventSlug, category, cursor, limit } = query;

  const where: Prisma.AlbumWhereInput = {
    status: ApprovalStatus.PUBLISHED,
  };

  // Filter albums by event slug
  if (eventSlug) {
    where.event = {
      is: {
        slug: {
          equals: eventSlug,
          mode: "insensitive",
        },
      },
    };
  }

  // Filter albums by category
  if (category) {
    where.category = {
      equals: category,
      mode: "insensitive",
    };
  }

  const albums = await prisma.album.findMany({
    where,
    take: limit + 1,

    ...(cursor
      ? {
          cursor: { id: cursor },
          skip: 1,
        }
      : {}),

    orderBy: [
      { date: "desc" },
      { createdAt: "desc" },
      { id: "desc" },
    ],

    select: galleryPublicSelect,
  });

  const hasMore = albums.length > limit;

  const items = albums
    .slice(0, limit)
    .map(formatGalleryAlbum);

  return {
    items,
    pagination: {
      limit,
      hasMore,
      nextCursor: hasMore ? items[items.length - 1].id : null,
    },
  };
}

/**
 * Gets one published album and its published media.
 * Returns null when the album does not exist or is unpublished.
 */
export async function getPublicGalleryAlbum(albumId: string) {
  const album = await prisma.album.findFirst({
    where: {
      id: albumId,
      status: ApprovalStatus.PUBLISHED,
    },

    select: {
      id: true,
      title: true,
      date: true,
      coverUrl: true,
      description: true,

      event: {
        select: {
          slug: true,
          title: true,
        },
      },

      media: {
        where: {
          status: ApprovalStatus.PUBLISHED,
        },
        orderBy: {
          createdAt: "desc",
        },
        select: {
          id: true,
          url: true,
          thumbnailUrl: true,
          caption: true,
          altText: true,
          type: true,
        },
      },
    },
  });

  if (!album) {
    return null;
  }

  return {
    id: album.id,
    title: album.title,
    date: album.date,
    coverUrl: album.coverUrl,
    description: album.description,

    ...(album.event
      ? {
          event: {
            slug: album.event.slug,
            title: album.event.title,
          },
        }
      : {}),

    media: album.media,
  };
}
