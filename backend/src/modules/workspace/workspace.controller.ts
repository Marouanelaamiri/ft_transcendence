import {
  Body,
  Controller,
  Param,
  Delete,
  Get,
  Patch,
  Post,
  Req,
  ParseUUIDPipe,
} from "@nestjs/common";
import { WorkspaceService } from "./workspace.service";
import { UseGuards } from "@nestjs/common";
import { AdminGuard } from "../permissions/admin.guard";
import { MemberGuard } from "../permissions/member.guard";
import { InviteMemberDto } from "./dto/invite-member-dto";
import { ChangeMemberRoleDto } from "./dto/change-member-role.dto";
import { CreateWorkspaceDto } from "./dto/create-workspace.dto";
import { UpdateWorkspaceDto } from "./dto/update-workspace.dto";

// import { CURRENT_USER_ID } from "./constants/current-user";

//[START] aykassim
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";
import { Request } from "express";

interface AuthenticatedRequest extends Request {
  user: {
    userId: string;
    email: string;
  };
}
//[END]

@Controller("workspace")
export class WorkspaceController {
  constructor(private readonly workspaceService: WorkspaceService) {}


  @UseGuards(JwtAuthGuard)
  @Get("invitations/:token/eligibility")
    checkInvitationRecipient(
        @Param("token", new ParseUUIDPipe()) token: string,
        @Req() req: AuthenticatedRequest
    ){
        return this.workspaceService.checkInvitationRecipient(token, req.user.userId);
    }

  //  [START] change this
  //   @Get()
  //   getWorkspaces() {
  //     return this.workspaceService.getWorkspaces(//CURRENT_USER_ID);
  //   }
  //  to :
  // @UseGuards(JwtAuthGuard) this JwtAuthGuard is a guard  tell the nestjs to run
  // JWT authentication guard before calling the controller method
  @UseGuards(JwtAuthGuard)
  @Get()
  getWorkspaces(@Req() req: AuthenticatedRequest) {
    return this.workspaceService.getWorkspaces(req.user.userId);
  }
  /// [end]

  //   @UseGuards(MemberGuard)
  @UseGuards(JwtAuthGuard, MemberGuard)
  @Get(":id")
  getWorkspace(@Param("id") id: string) {
    return this.workspaceService.getWorkspace(id);
  }

  //  [START] change this
  //   @Post()
  //   createWorkspace(@Body() body: CreateWorkspaceDto) {
  //     return this.workspaceService.createWorkspace(
  //       body.name,
  //       body.icon,
  //       CURRENT_USER_ID,
  //     );
  //   }
  // to
  @UseGuards(JwtAuthGuard)
  @Post()
  createWorkspace(
    @Body() body: CreateWorkspaceDto,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.workspaceService.createWorkspace(
      body.name,
      body.icon,
      req.user.userId,
    );
  }
  //[END]

  //   @UseGuards(AdminGuard)
  @UseGuards(JwtAuthGuard, AdminGuard)
  @Patch(":id")
  updateWorkspace(@Param("id") id: string, @Body() body: UpdateWorkspaceDto) {
    return this.workspaceService.updateWorkspace(id, body.name);
  }

  //   @UseGuards(AdminGuard)
  @UseGuards(JwtAuthGuard, AdminGuard)
  @Delete(":id")
  deleteWorkspace(@Param("id") id: string) {
    return this.workspaceService.deleteWorkspace(id);
  }

  //   @UseGuards(MemberGuard)
  @UseGuards(JwtAuthGuard, MemberGuard)
  @Get(":id/members")
  getMembers(@Param("id") id: string) {
    return this.workspaceService.getMemebers(id);
  }

  //   @UseGuards(AdminGuard)
  @UseGuards(JwtAuthGuard, AdminGuard)
  @Delete(":id/members/:userId")
  removeMember(
    @Param("id") id: string, 
    @Param("userId") userId: string,
    @Req() req: AuthenticatedRequest
  ) {
    return this.workspaceService.removeMember(id, userId, req.user.userId);
  }

  //   @UseGuards(AdminGuard)
  @UseGuards(JwtAuthGuard, AdminGuard)
  @Patch(":id/members/:userId/role")
  changeMemberRole(
    @Param("id") id: string,
    @Param("userId") userId: string,
    @Body() body: ChangeMemberRoleDto,
    @Req() req: AuthenticatedRequest
  ) {
    return this.workspaceService.changeMemberRole(id, userId, body.role, req.user.userId);
  }

  //   @UseGuards(AdminGuard)
  @UseGuards(JwtAuthGuard, AdminGuard)
  @Post(":id/invitations")
  inviteMember(
    @Param("id") id: string, 
    @Body() body: InviteMemberDto,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.workspaceService.inviteMember(id, body.email, body.role, req.user.userId);
  }

  @Get("invitations/:token/preview")
  getInvitationPreview(@Param("token", new ParseUUIDPipe()) token: string) {
    return this.workspaceService.getInvitationPreview(token);
  }

  @UseGuards(JwtAuthGuard)
  @Post("invitations/:token/decline")
  declineInvitation(
    @Param("token", new ParseUUIDPipe()) token: string,
    @Req() req: AuthenticatedRequest
) {
    return this.workspaceService.declineInvitation(token, req.user.userId);
  }


@UseGuards(JwtAuthGuard)
  @Post("invitations/:token/accept")
  acceptInvitation(
    @Param("token", new ParseUUIDPipe()) token: string,
    @Req() req: AuthenticatedRequest
) {
    return this.workspaceService.acceptInvitation(token, req.user.userId);
  }

  //   @UseGuards(AdminGuard)
  @UseGuards(JwtAuthGuard, AdminGuard)
  @Get(":id/invitations")
  getPendingInvitations(@Param("id") id: string) {
    return this.workspaceService.getPendingInvitations(id);
  }

  //   @UseGuards(AdminGuard)
  @UseGuards(JwtAuthGuard, AdminGuard)
  @Delete(":id/invitations/:invitationId")
  cancelInvitation(
    @Param("id") id: string,
    @Param("invitationId", new ParseUUIDPipe()) invitationId: string,
  ) {
    return this.workspaceService.cancelInvitation(id, invitationId);
  }
}
