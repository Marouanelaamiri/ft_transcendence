/*
  Warnings:

  - The primary key for the `AdminAuditLog` table will be changed. If it partially fails, the table could be left without primary key constraint.

*/
-- AlterTable
ALTER TABLE "AdminAuditLog" DROP CONSTRAINT "AdminAuditLog_pkey",
ADD CONSTRAINT "AdminAuditLog_pkey" PRIMARY KEY ("id");
