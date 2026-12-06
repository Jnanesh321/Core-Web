-- AlterTable
ALTER TABLE "achievements" ADD COLUMN     "eventId" TEXT,
ADD COLUMN     "level" TEXT,
ADD COLUMN     "projectId" TEXT,
ADD COLUMN     "proofPublic" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "public" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "type" TEXT;

-- AlterTable
ALTER TABLE "albums" ADD COLUMN     "category" TEXT,
ADD COLUMN     "date" TIMESTAMP(3),
ADD COLUMN     "status" "ApprovalStatus" NOT NULL DEFAULT 'DRAFT';

-- AlterTable
ALTER TABLE "media" ADD COLUMN     "altText" TEXT,
ADD COLUMN     "caption" TEXT,
ADD COLUMN     "status" "ApprovalStatus" NOT NULL DEFAULT 'DRAFT',
ADD COLUMN     "thumbnailUrl" TEXT;

-- AddForeignKey
ALTER TABLE "achievements" ADD CONSTRAINT "achievements_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "events"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "achievements" ADD CONSTRAINT "achievements_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "projects"("id") ON DELETE SET NULL ON UPDATE CASCADE;
