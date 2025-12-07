/*
  Warnings:

  - Added the required column `recommendationsReceived` to the `PersonalProfile` table without a default value. This is not possible if the table is not empty.

*/
-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_PersonalProfile" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    "skills" TEXT NOT NULL,
    "experience" TEXT NOT NULL,
    "education" TEXT NOT NULL,
    "keywords" TEXT NOT NULL,
    "recommendationsReceived" TEXT NOT NULL,
    "embeddings" TEXT,
    "tags" TEXT NOT NULL
);
INSERT INTO "new_PersonalProfile" ("createdAt", "education", "embeddings", "experience", "id", "keywords", "skills", "tags", "updatedAt") SELECT "createdAt", "education", "embeddings", "experience", "id", "keywords", "skills", "tags", "updatedAt" FROM "PersonalProfile";
DROP TABLE "PersonalProfile";
ALTER TABLE "new_PersonalProfile" RENAME TO "PersonalProfile";
CREATE INDEX "PersonalProfile_updatedAt_idx" ON "PersonalProfile"("updatedAt");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
