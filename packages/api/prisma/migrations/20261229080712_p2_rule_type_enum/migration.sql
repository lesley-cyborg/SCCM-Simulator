/*
  Warnings:

  - Changed the type of `ruleType` on the `CollectionRule` table. No cast exists, the column would be dropped and recreated, which cannot be done if there is data, since the column is required.

*/
-- AlterTable
-- CreateEnum (guarded: the enum may already exist from an earlier migration)
DO $$ BEGIN
  CREATE TYPE "CollectionRuleType" AS ENUM ('DIRECT', 'QUERY', 'INCLUDE', 'EXCLUDE');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Normalise any stray casing before the cast
UPDATE "CollectionRule" SET "ruleType" = UPPER("ruleType") WHERE "ruleType" <> UPPER("ruleType");

-- AlterTable: cast in place, preserving rows
ALTER TABLE "CollectionRule"
  ALTER COLUMN "ruleType" TYPE "CollectionRuleType"
  USING "ruleType"::"CollectionRuleType";