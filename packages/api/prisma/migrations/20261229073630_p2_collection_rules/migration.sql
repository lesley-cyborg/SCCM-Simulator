-- CreateEnum
CREATE TYPE "CollectionRuleType" AS ENUM ('DIRECT', 'QUERY', 'INCLUDE', 'EXCLUDE');

-- AlterTable
ALTER TABLE "Collection" ADD COLUMN     "fullEvalIntervalMins" INTEGER NOT NULL DEFAULT 1440,
ADD COLUMN     "incrementalEvalIntervalMins" INTEGER NOT NULL DEFAULT 5,
ADD COLUMN     "lastEvaluated" TIMESTAMP(3),
ADD COLUMN     "limitingCollectionId" TEXT;

-- AddForeignKey
ALTER TABLE "Collection" ADD CONSTRAINT "Collection_limitingCollectionId_fkey" FOREIGN KEY ("limitingCollectionId") REFERENCES "Collection"("id") ON DELETE SET NULL ON UPDATE CASCADE;
