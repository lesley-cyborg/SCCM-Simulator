/*
  Warnings:

  - A unique constraint covering the columns `[resourceId]` on the table `Device` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateEnum
CREATE TYPE "SiteSystemRole" AS ENUM ('MP', 'DP', 'SUP');

-- CreateEnum
CREATE TYPE "ClientState" AS ENUM ('ACTIVE', 'INACTIVE', 'NO_CLIENT');

-- AlterTable
ALTER TABLE "Device" ADD COLUMN     "clientSettingsId" INTEGER,
ADD COLUMN     "clientState" "ClientState" NOT NULL DEFAULT 'NO_CLIENT',
ADD COLUMN     "lastHeartbeatAt" TIMESTAMP(3),
ADD COLUMN     "resourceId" INTEGER;

-- CreateTable
CREATE TABLE "SiteSystem" (
    "id" SERIAL NOT NULL,
    "serverName" TEXT NOT NULL,
    "role" "SiteSystemRole" NOT NULL,

    CONSTRAINT "SiteSystem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Boundary" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "valueStart" TEXT NOT NULL,
    "valueEnd" TEXT NOT NULL,

    CONSTRAINT "Boundary_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BoundaryGroup" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,

    CONSTRAINT "BoundaryGroup_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BoundaryGroupMember" (
    "boundaryGroupId" INTEGER NOT NULL,
    "boundaryId" INTEGER NOT NULL,

    CONSTRAINT "BoundaryGroupMember_pkey" PRIMARY KEY ("boundaryGroupId","boundaryId")
);

-- CreateTable
CREATE TABLE "SiteSystemAssignment" (
    "boundaryGroupId" INTEGER NOT NULL,
    "siteSystemId" INTEGER NOT NULL,

    CONSTRAINT "SiteSystemAssignment_pkey" PRIMARY KEY ("boundaryGroupId","siteSystemId")
);

-- CreateTable
CREATE TABLE "DiscoveryMethod" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "enabled" BOOLEAN NOT NULL DEFAULT true,
    "intervalMins" INTEGER NOT NULL DEFAULT 60,
    "lastRunAt" TIMESTAMP(3),

    CONSTRAINT "DiscoveryMethod_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ClientSettingProfile" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "policyPollIntervalMins" INTEGER NOT NULL DEFAULT 60,
    "hardwareInventoryIntervalDays" INTEGER NOT NULL DEFAULT 7,
    "isDefault" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "ClientSettingProfile_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "SiteSystem_serverName_key" ON "SiteSystem"("serverName");

-- CreateIndex
CREATE UNIQUE INDEX "Boundary_name_key" ON "Boundary"("name");

-- CreateIndex
CREATE UNIQUE INDEX "BoundaryGroup_name_key" ON "BoundaryGroup"("name");

-- CreateIndex
CREATE UNIQUE INDEX "DiscoveryMethod_name_key" ON "DiscoveryMethod"("name");

-- CreateIndex
CREATE UNIQUE INDEX "ClientSettingProfile_name_key" ON "ClientSettingProfile"("name");

-- CreateIndex
CREATE UNIQUE INDEX "Device_resourceId_key" ON "Device"("resourceId");

-- AddForeignKey
ALTER TABLE "Device" ADD CONSTRAINT "Device_clientSettingsId_fkey" FOREIGN KEY ("clientSettingsId") REFERENCES "ClientSettingProfile"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BoundaryGroupMember" ADD CONSTRAINT "BoundaryGroupMember_boundaryGroupId_fkey" FOREIGN KEY ("boundaryGroupId") REFERENCES "BoundaryGroup"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BoundaryGroupMember" ADD CONSTRAINT "BoundaryGroupMember_boundaryId_fkey" FOREIGN KEY ("boundaryId") REFERENCES "Boundary"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SiteSystemAssignment" ADD CONSTRAINT "SiteSystemAssignment_boundaryGroupId_fkey" FOREIGN KEY ("boundaryGroupId") REFERENCES "BoundaryGroup"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SiteSystemAssignment" ADD CONSTRAINT "SiteSystemAssignment_siteSystemId_fkey" FOREIGN KEY ("siteSystemId") REFERENCES "SiteSystem"("id") ON DELETE CASCADE ON UPDATE CASCADE;
