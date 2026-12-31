-- CreateTable
CREATE TABLE "DeviceFacts" (
    "id" TEXT NOT NULL,
    "deviceId" TEXT NOT NULL,
    "firewallEnabled" BOOLEAN NOT NULL DEFAULT true,
    "bitlockerEnabled" BOOLEAN NOT NULL DEFAULT false,
    "localAdminsCount" INTEGER NOT NULL DEFAULT 2,
    "lastFactScan" TIMESTAMP(3),
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DeviceFacts_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "DeviceFacts_deviceId_key" ON "DeviceFacts"("deviceId");

-- AddForeignKey
ALTER TABLE "DeviceFacts" ADD CONSTRAINT "DeviceFacts_deviceId_fkey" FOREIGN KEY ("deviceId") REFERENCES "Device"("id") ON DELETE CASCADE ON UPDATE CASCADE;
