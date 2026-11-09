/*
  Warnings:

  - You are about to drop the `UserActivitySession` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE "UserActivitySession" DROP CONSTRAINT "UserActivitySession_userId_fkey";

-- DropTable
DROP TABLE "UserActivitySession";
