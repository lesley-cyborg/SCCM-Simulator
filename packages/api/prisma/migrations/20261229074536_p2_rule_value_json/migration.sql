/*
  Warnings:

  - Changed the type of `ruleValue` on the `CollectionRule` table. No cast exists, the column would be dropped and recreated, which cannot be done if there is data, since the column is required.

*/
-- AlterTable
ALTER TABLE "CollectionRule" DROP COLUMN "ruleValue",
ADD COLUMN     "ruleValue" JSONB NOT NULL;
