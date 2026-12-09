-- AlterTable
ALTER TABLE "event_registrations" ADD COLUMN     "passCode" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "event_registrations_passCode_key" ON "event_registrations"("passCode");
