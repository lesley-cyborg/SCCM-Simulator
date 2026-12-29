/*
  Warnings:

  - A unique constraint covering the columns `[name]` on the table `Application` will be added. If there are existing duplicate values, this will fail.
  - Made the column `applicationId` on table `Deployment` required. This step will fail if there are existing NULL values in that column.
  - Changed the type of `purpose` on the `Deployment` table. No cast exists, the column would be dropped and recreated, which cannot be done if there is data, since the column is required.
  - Changed the type of `detectionRule` on the `DeploymentType` table. No cast exists, the column would be dropped and recreated, which cannot be done if there is data, since the column is required.

*/
-- CreateEnum
CREATE TYPE "DeploymentPurpose" AS ENUM ('AVAILABLE', 'REQUIRED');

-- CreateEnum
CREATE TYPE "DeploymentUserNotification" AS ENUM ('DISPLAY_ALL', 'DISPLAY_SOFTWARE_CENTER_ONLY', 'HIDE_ALL');

-- CreateEnum
CREATE TYPE "DistributionStatus" AS ENUM ('PENDING', 'DISTRIBUTING', 'DISTRIBUTED', 'FAILED');

-- DropForeignKey
ALTER TABLE "Deployment" DROP CONSTRAINT "Deployment_applicationId_fkey";

-- AlterTable
ALTER TABLE "Content" ADD COLUMN     "sizeBytes" INTEGER NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE "Deployment" ADD COLUMN     "availableDate" TIMESTAMP(3),
ADD COLUMN     "userNotification" "DeploymentUserNotification" NOT NULL DEFAULT 'DISPLAY_SOFTWARE_CENTER_ONLY',
ALTER COLUMN "applicationId" SET NOT NULL,
DROP COLUMN "purpose",
ADD COLUMN     "purpose" "DeploymentPurpose" NOT NULL;

-- AlterTable
ALTER TABLE "DeploymentType" ADD COLUMN     "requirements" JSONB,
DROP COLUMN "detectionRule",
ADD COLUMN     "detectionRule" JSONB NOT NULL;

-- CreateTable
CREATE TABLE "DistributionPointContent" (
    "id" TEXT NOT NULL,
    "contentId" TEXT NOT NULL,
    "siteSystemId" INTEGER NOT NULL,
    "status" "DistributionStatus" NOT NULL DEFAULT 'PENDING',
    "progress" INTEGER NOT NULL DEFAULT 0,
    "lastUpdated" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DistributionPointContent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "InstalledApp" (
    "id" TEXT NOT NULL,
    "deviceId" TEXT NOT NULL,
    "applicationId" TEXT NOT NULL,
    "deploymentTypeId" TEXT NOT NULL,
    "version" TEXT NOT NULL,
    "installDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "InstalledApp_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "DistributionPointContent_contentId_siteSystemId_key" ON "DistributionPointContent"("contentId", "siteSystemId");

-- CreateIndex
CREATE UNIQUE INDEX "InstalledApp_deviceId_deploymentTypeId_key" ON "InstalledApp"("deviceId", "deploymentTypeId");

-- CreateIndex
CREATE UNIQUE INDEX "Application_name_key" ON "Application"("name");

-- AddForeignKey
ALTER TABLE "DistributionPointContent" ADD CONSTRAINT "DistributionPointContent_contentId_fkey" FOREIGN KEY ("contentId") REFERENCES "Content"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DistributionPointContent" ADD CONSTRAINT "DistributionPointContent_siteSystemId_fkey" FOREIGN KEY ("siteSystemId") REFERENCES "SiteSystem"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InstalledApp" ADD CONSTRAINT "InstalledApp_deviceId_fkey" FOREIGN KEY ("deviceId") REFERENCES "Device"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InstalledApp" ADD CONSTRAINT "InstalledApp_applicationId_fkey" FOREIGN KEY ("applicationId") REFERENCES "Application"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InstalledApp" ADD CONSTRAINT "InstalledApp_deploymentTypeId_fkey" FOREIGN KEY ("deploymentTypeId") REFERENCES "DeploymentType"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Deployment" ADD CONSTRAINT "Deployment_applicationId_fkey" FOREIGN KEY ("applicationId") REFERENCES "Application"("id") ON DELETE CASCADE ON UPDATE CASCADE;
