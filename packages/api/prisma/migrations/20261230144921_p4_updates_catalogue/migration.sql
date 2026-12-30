-- CreateEnum
CREATE TYPE "UpdateClassification" AS ENUM ('SecurityUpdates', 'CriticalUpdates', 'FeaturePacks', 'ServicePacks', 'Tools', 'UpdateRollups', 'Updates', 'Drivers');

-- CreateEnum
CREATE TYPE "UpdateSeverity" AS ENUM ('Critical', 'Important', 'Moderate', 'Low');

-- CreateEnum
CREATE TYPE "UpdateState" AS ENUM ('Unknown', 'Required', 'Installed', 'Failed');

-- CreateTable
CREATE TABLE "Update" (
    "id" TEXT NOT NULL,
    "kbArticleId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "classification" "UpdateClassification" NOT NULL,
    "severity" "UpdateSeverity" NOT NULL,
    "releaseDate" TIMESTAMP(3) NOT NULL,
    "sizeBytes" INTEGER NOT NULL DEFAULT 0,
    "isSuperseded" BOOLEAN NOT NULL DEFAULT false,
    "synced" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Update_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UpdateGroup" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "UpdateGroup_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UpdateGroupMember" (
    "id" TEXT NOT NULL,
    "groupId" TEXT NOT NULL,
    "updateId" TEXT NOT NULL,

    CONSTRAINT "UpdateGroupMember_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AutomaticDeploymentRule" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "classifications" "UpdateClassification"[],
    "severities" "UpdateSeverity"[],
    "maxAgeDays" INTEGER NOT NULL DEFAULT 30,
    "targetCollectionId" TEXT,
    "autoDeploy" BOOLEAN NOT NULL DEFAULT false,
    "lastRunAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AutomaticDeploymentRule_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MaintenanceWindow" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "collectionId" TEXT NOT NULL,
    "dayOfWeek" INTEGER,
    "startHour" INTEGER NOT NULL,
    "durationMins" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MaintenanceWindow_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DeviceUpdateState" (
    "id" TEXT NOT NULL,
    "deviceId" TEXT NOT NULL,
    "updateId" TEXT NOT NULL,
    "state" "UpdateState" NOT NULL DEFAULT 'Unknown',
    "lastScanAt" TIMESTAMP(3),

    CONSTRAINT "DeviceUpdateState_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Update_kbArticleId_key" ON "Update"("kbArticleId");

-- CreateIndex
CREATE UNIQUE INDEX "UpdateGroup_name_key" ON "UpdateGroup"("name");

-- CreateIndex
CREATE UNIQUE INDEX "UpdateGroupMember_groupId_updateId_key" ON "UpdateGroupMember"("groupId", "updateId");

-- CreateIndex
CREATE UNIQUE INDEX "AutomaticDeploymentRule_name_key" ON "AutomaticDeploymentRule"("name");

-- CreateIndex
CREATE UNIQUE INDEX "DeviceUpdateState_deviceId_updateId_key" ON "DeviceUpdateState"("deviceId", "updateId");

-- AddForeignKey
ALTER TABLE "UpdateGroupMember" ADD CONSTRAINT "UpdateGroupMember_groupId_fkey" FOREIGN KEY ("groupId") REFERENCES "UpdateGroup"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UpdateGroupMember" ADD CONSTRAINT "UpdateGroupMember_updateId_fkey" FOREIGN KEY ("updateId") REFERENCES "Update"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DeviceUpdateState" ADD CONSTRAINT "DeviceUpdateState_deviceId_fkey" FOREIGN KEY ("deviceId") REFERENCES "Device"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DeviceUpdateState" ADD CONSTRAINT "DeviceUpdateState_updateId_fkey" FOREIGN KEY ("updateId") REFERENCES "Update"("id") ON DELETE CASCADE ON UPDATE CASCADE;
