/*
  Warnings:

  - A unique constraint covering the columns `[name]` on the table `MaintenanceWindow` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateIndex
CREATE UNIQUE INDEX "MaintenanceWindow_name_key" ON "MaintenanceWindow"("name");
