/*
  Warnings:

  - You are about to drop the column `banReason` on the `User` table. All the data in the column will be lost.
  - You are about to drop the column `bannedAt` on the `User` table. All the data in the column will be lost.
  - You are about to drop the column `deletedAt` on the `User` table. All the data in the column will be lost.
  - You are about to drop the column `globalRole` on the `User` table. All the data in the column will be lost.
  - You are about to drop the column `status` on the `User` table. All the data in the column will be lost.
  - You are about to drop the column `status` on the `Workspace` table. All the data in the column will be lost.
  - You are about to drop the column `suspendedAt` on the `Workspace` table. All the data in the column will be lost.
  - You are about to drop the column `suspensionReason` on the `Workspace` table. All the data in the column will be lost.
  - You are about to drop the `AdminAuditLog` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE "AdminAuditLog" DROP CONSTRAINT "AdminAuditLog_adminId_fkey";

-- DropForeignKey
ALTER TABLE "Document" DROP CONSTRAINT "Document_workspaceId_fkey";

-- AlterTable
ALTER TABLE "User" DROP COLUMN "banReason",
DROP COLUMN "bannedAt",
DROP COLUMN "deletedAt",
DROP COLUMN "globalRole",
DROP COLUMN "status";

-- AlterTable
ALTER TABLE "Workspace" DROP COLUMN "status",
DROP COLUMN "suspendedAt",
DROP COLUMN "suspensionReason";

-- DropTable
DROP TABLE "AdminAuditLog";

-- DropEnum
DROP TYPE "AdminAction";

-- DropEnum
DROP TYPE "AdminTargetType";

-- DropEnum
DROP TYPE "GlobalRole";

-- DropEnum
DROP TYPE "UserStatus";

-- DropEnum
DROP TYPE "WorkspaceStatus";

-- AddForeignKey
ALTER TABLE "Document" ADD CONSTRAINT "Document_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
