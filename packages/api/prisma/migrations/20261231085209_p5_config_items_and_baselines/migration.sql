-- CreateTable
CREATE TABLE "ConfigItem" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ConfigItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ConfigRule" (
    "id" TEXT NOT NULL,
    "configItemId" TEXT NOT NULL,
    "factField" TEXT NOT NULL,
    "operator" TEXT NOT NULL,
    "expectedValue" JSONB NOT NULL,
    "remediationScript" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ConfigRule_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Baseline" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "evaluationIntervalMins" INTEGER NOT NULL DEFAULT 1440,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Baseline_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BaselineConfigItem" (
    "baselineId" TEXT NOT NULL,
    "configItemId" TEXT NOT NULL,

    CONSTRAINT "BaselineConfigItem_pkey" PRIMARY KEY ("baselineId","configItemId")
);

-- CreateTable
CREATE TABLE "BaselineDeployment" (
    "id" TEXT NOT NULL,
    "baselineId" TEXT NOT NULL,
    "collectionId" TEXT NOT NULL,
    "remediationEnabled" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "BaselineDeployment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DeviceCompliance" (
    "id" TEXT NOT NULL,
    "deviceId" TEXT NOT NULL,
    "baselineId" TEXT NOT NULL,
    "configItemId" TEXT NOT NULL,
    "isCompliant" BOOLEAN NOT NULL,
    "lastEvaluated" TIMESTAMP(3) NOT NULL,
    "remediationAttempted" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "DeviceCompliance_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "ConfigItem_name_key" ON "ConfigItem"("name");

-- CreateIndex
CREATE UNIQUE INDEX "Baseline_name_key" ON "Baseline"("name");

-- CreateIndex
CREATE UNIQUE INDEX "DeviceCompliance_deviceId_baselineId_configItemId_key" ON "DeviceCompliance"("deviceId", "baselineId", "configItemId");

-- AddForeignKey
ALTER TABLE "ConfigRule" ADD CONSTRAINT "ConfigRule_configItemId_fkey" FOREIGN KEY ("configItemId") REFERENCES "ConfigItem"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BaselineConfigItem" ADD CONSTRAINT "BaselineConfigItem_baselineId_fkey" FOREIGN KEY ("baselineId") REFERENCES "Baseline"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BaselineConfigItem" ADD CONSTRAINT "BaselineConfigItem_configItemId_fkey" FOREIGN KEY ("configItemId") REFERENCES "ConfigItem"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BaselineDeployment" ADD CONSTRAINT "BaselineDeployment_baselineId_fkey" FOREIGN KEY ("baselineId") REFERENCES "Baseline"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BaselineDeployment" ADD CONSTRAINT "BaselineDeployment_collectionId_fkey" FOREIGN KEY ("collectionId") REFERENCES "Collection"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DeviceCompliance" ADD CONSTRAINT "DeviceCompliance_deviceId_fkey" FOREIGN KEY ("deviceId") REFERENCES "Device"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DeviceCompliance" ADD CONSTRAINT "DeviceCompliance_baselineId_fkey" FOREIGN KEY ("baselineId") REFERENCES "Baseline"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DeviceCompliance" ADD CONSTRAINT "DeviceCompliance_configItemId_fkey" FOREIGN KEY ("configItemId") REFERENCES "ConfigItem"("id") ON DELETE CASCADE ON UPDATE CASCADE;
