import {
  Controller,
  Get,
  Param,
  Body,
  Patch,
  UseGuards,
  Delete,
} from "@nestjs/common";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";
import { SuperAdminGuard } from "../permissions/super-admin.guard";
import { AdminService } from "./admin.service";
import { CurrentUser } from "src/common/decorators/current-user.decorator";
import { BanUserDto } from "./dto/ban-user.dto";
import { ChangeMemberRoleDto } from "../workspace/dto/change-member-role.dto";
import { SuspendWorkspaceDto } from "./dto/suspend-workspace.dto";

@Controller("admin")
@UseGuards(JwtAuthGuard, SuperAdminGuard)
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @Get("test")
  test() {
    return {
      message: "Super Admin access granted",
    };
  }

  @Get("users")
  getUsers() {
    return this.adminService.getUsers();
  }

  @Get("users/:id")
  getUserById(@Param("id") userId: string) {
    return this.adminService.getUserById(userId);
  }

  @Patch("users/:id/ban")
  banUser(
    @CurrentUser("userId") actorId: string,
    @Param("id") userId: string,
    @Body() dto: BanUserDto,
  ) {
    return this.adminService.banUser(actorId, userId, dto.reason);
  }

  @Patch("users/:id/unban")
  unBanUser(
    @CurrentUser("userId") actorId: string,
    @Param("id") userId: string,
  ) {
    return this.adminService.unBanUser(actorId, userId);
  }

  @Get("workspaces")
  getWorkspace() {
    return this.adminService.getWorkspaces();
  }

  @Get("workspaces/:id")
  getWorkspaceById(@Param("id") workspaceId: string) {
    return this.adminService.getWorkspaceById(workspaceId);
  }

  @Patch("workspaces/:workspaceId/members/:userId/role")
  changeMemberRole(
    @Param("workspaceId") workspaceId: string,
    @Param("userId") userId: string,
    @Body() dto: ChangeMemberRoleDto,
    @CurrentUser("userId") actorId: string,
  ) {
    return this.adminService.changeMemberRole(
      workspaceId,
      userId,
      dto.role,
      actorId,
    );
  }

  @Patch("workspaces/:id/suspend")
  suspendWorkspaces(
    @CurrentUser("userId") actorId: string,
    @Param("id") workspaceId: string,
    @Body() dto: SuspendWorkspaceDto,
  ) {
    return this.adminService.suspendWorkspace(actorId, workspaceId, dto.reason);
  }

  @Patch("workspaces/:id/restore")
  restoreWorkspace(
    @CurrentUser("userId") actorId: string,
    @Param("id") workspaceId: string,
  ) {
    return this.adminService.restoreWorkspace(actorId, workspaceId);
  }

  @Delete("workspaces/:id")
  deleteWorkspace(
    @CurrentUser("userId") actorId: string,
    @Param("id") workspaceId: string,
  ) {
    return this.adminService.deleteWorkspace(actorId, workspaceId);
  }

  @Get("audit-logs")
  getAuditLogs() {
    return this.adminService.getAuditLogs();
  }

  @Delete("users/:id")
  deleteUser(
    @CurrentUser("userId") actorId: string,
    @Param("id") userId: string,
  ) {
    return this.adminService.deleteUser(actorId, userId);
  }
}
