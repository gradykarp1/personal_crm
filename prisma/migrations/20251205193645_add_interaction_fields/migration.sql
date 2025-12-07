/*
  Warnings:

  - Added the required column `interactionType` to the `ContactInteraction` table without a default value. This is not possible if the table is not empty.
  - Added the required column `method` to the `ContactInteraction` table without a default value. This is not possible if the table is not empty.

*/
-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_ContactInteraction" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "contactId" TEXT NOT NULL,
    "type" TEXT,
    "method" TEXT NOT NULL,
    "interactionType" TEXT NOT NULL,
    "date" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "notes" TEXT,
    "location" TEXT,
    "companyId" TEXT,
    "jobId" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "ContactInteraction_contactId_fkey" FOREIGN KEY ("contactId") REFERENCES "Contact" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "ContactInteraction_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "ContactInteraction_jobId_fkey" FOREIGN KEY ("jobId") REFERENCES "Job" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_ContactInteraction" ("contactId", "createdAt", "date", "id", "location", "notes", "type", "updatedAt", "method", "interactionType") 
SELECT 
  "contactId", 
  "createdAt", 
  "date", 
  "id", 
  "location", 
  "notes", 
  "type", 
  "updatedAt",
  CASE 
    WHEN "type" LIKE '%email%' OR "type" = 'email' THEN 'email'
    WHEN "type" LIKE '%call%' OR "type" = 'call' OR "type" = 'phone' THEN 'phone'
    WHEN "type" LIKE '%slack%' OR "type" = 'slack' THEN 'slack'
    WHEN "type" LIKE '%sms%' OR "type" = 'sms' THEN 'sms'
    ELSE 'other'
  END as "method",
  'other' as "interactionType"
FROM "ContactInteraction";
DROP TABLE "ContactInteraction";
ALTER TABLE "new_ContactInteraction" RENAME TO "ContactInteraction";
CREATE INDEX "ContactInteraction_contactId_idx" ON "ContactInteraction"("contactId");
CREATE INDEX "ContactInteraction_date_idx" ON "ContactInteraction"("date");
CREATE INDEX "ContactInteraction_companyId_idx" ON "ContactInteraction"("companyId");
CREATE INDEX "ContactInteraction_jobId_idx" ON "ContactInteraction"("jobId");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
