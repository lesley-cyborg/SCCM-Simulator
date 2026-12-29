-- AlterTable
ALTER TABLE "Device" ADD COLUMN     "agentOffline" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "pushAccessDenied" BOOLEAN NOT NULL DEFAULT false;
