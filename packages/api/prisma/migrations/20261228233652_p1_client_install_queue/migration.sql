/*
  Warnings:

  - Added the required column `file` to the `LogEntry` table without a default value. This is not possible if the table is not empty.
  - Added the required column `severity` to the `LogEntry` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "Device" ADD COLUMN     "clientInstalledAt" TIMESTAMP(3),
ADD COLUMN     "clientPushRequestedAt" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "LogEntry" ADD COLUMN     "file" TEXT NOT NULL,
ADD COLUMN     "severity" INTEGER NOT NULL;
