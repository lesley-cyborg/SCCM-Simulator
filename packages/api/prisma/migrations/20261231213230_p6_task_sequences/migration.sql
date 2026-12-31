-- CreateTable
CREATE TABLE "BootImage" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "version" TEXT NOT NULL,
    "sizeBytes" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "BootImage_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "OsImage" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "version" TEXT NOT NULL,
    "sizeBytes" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "OsImage_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TaskSequence" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "bootImageId" TEXT NOT NULL,
    "osImageId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TaskSequence_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TaskSequenceStep" (
    "id" TEXT NOT NULL,
    "taskSequenceId" TEXT NOT NULL,
    "order" INTEGER NOT NULL,
    "stepType" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "continueOnError" BOOLEAN NOT NULL DEFAULT false,
    "condition" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TaskSequenceStep_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TaskSequenceDeployment" (
    "id" TEXT NOT NULL,
    "taskSequenceId" TEXT NOT NULL,
    "collectionId" TEXT NOT NULL,
    "pxePassword" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TaskSequenceDeployment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TaskSequenceRun" (
    "id" TEXT NOT NULL,
    "taskSequenceId" TEXT NOT NULL,
    "deviceId" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "variables" JSONB NOT NULL DEFAULT '{}',
    "currentStep" INTEGER NOT NULL DEFAULT 0,
    "startedAt" TIMESTAMP(3),
    "completedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TaskSequenceRun_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "BootImage_name_key" ON "BootImage"("name");

-- CreateIndex
CREATE UNIQUE INDEX "OsImage_name_key" ON "OsImage"("name");

-- CreateIndex
CREATE UNIQUE INDEX "TaskSequence_name_key" ON "TaskSequence"("name");

-- CreateIndex
CREATE UNIQUE INDEX "TaskSequenceStep_taskSequenceId_order_key" ON "TaskSequenceStep"("taskSequenceId", "order");

-- CreateIndex
CREATE UNIQUE INDEX "TaskSequenceDeployment_taskSequenceId_collectionId_key" ON "TaskSequenceDeployment"("taskSequenceId", "collectionId");

-- CreateIndex
CREATE UNIQUE INDEX "TaskSequenceRun_taskSequenceId_deviceId_key" ON "TaskSequenceRun"("taskSequenceId", "deviceId");

-- AddForeignKey
ALTER TABLE "TaskSequence" ADD CONSTRAINT "TaskSequence_bootImageId_fkey" FOREIGN KEY ("bootImageId") REFERENCES "BootImage"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TaskSequence" ADD CONSTRAINT "TaskSequence_osImageId_fkey" FOREIGN KEY ("osImageId") REFERENCES "OsImage"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TaskSequenceStep" ADD CONSTRAINT "TaskSequenceStep_taskSequenceId_fkey" FOREIGN KEY ("taskSequenceId") REFERENCES "TaskSequence"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TaskSequenceDeployment" ADD CONSTRAINT "TaskSequenceDeployment_taskSequenceId_fkey" FOREIGN KEY ("taskSequenceId") REFERENCES "TaskSequence"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TaskSequenceDeployment" ADD CONSTRAINT "TaskSequenceDeployment_collectionId_fkey" FOREIGN KEY ("collectionId") REFERENCES "Collection"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TaskSequenceRun" ADD CONSTRAINT "TaskSequenceRun_taskSequenceId_fkey" FOREIGN KEY ("taskSequenceId") REFERENCES "TaskSequence"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TaskSequenceRun" ADD CONSTRAINT "TaskSequenceRun_deviceId_fkey" FOREIGN KEY ("deviceId") REFERENCES "Device"("id") ON DELETE CASCADE ON UPDATE CASCADE;
