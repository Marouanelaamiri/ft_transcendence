import { Body, Controller, Param, Delete, Get, Patch, Post, ParseUUIDPipe } from '@nestjs/common';
import { WorkspaceService } from './workspace.service';
import { UseGuards } from '@nestjs/common';
import { AdminGuard } from '../permissions/admin.guard';
import { MemberGuard } from '../permissions/member.guard';
import { InviteMemberDto } from './dto/invite-member-dto';
import { ChangeMemberRoleDto } from './dto/change-member-role.dto';
import { CreateWorkspaceDto } from './dto/create-workspace.dto';
import { UpdateWorkspaceDto } from './dto/update-workspace.dto';
import { Role } from '@prisma/client';

import { CURRENT_USER_ID } from './constants/current-user';


@Controller('workspace')
export class WorkspaceController {
    constructor(
        private readonly workspaceService: WorkspaceService,
    ) { }

    @Get()
    getWorkspaces() {
        return this.workspaceService.getWorkspaces(CURRENT_USER_ID);
    }

    @UseGuards(MemberGuard)
    @Get(':id')
    getWorkspace(
        @Param('id') id: string,
    ) {
        return this.workspaceService.getWorkspace(id);
    }

    @Post()
    createWorkspace(
        @Body() body: CreateWorkspaceDto,
    ) {
        return this.workspaceService.createWorkspace(body.name, body.icon, CURRENT_USER_ID);
    }

    @UseGuards(AdminGuard)
    @Patch(':id')
    updateWorkspace(
        @Param('id') id: string,
        @Body() body: UpdateWorkspaceDto,
    ) {
        return this.workspaceService.updateWorkspace(id, body.name);
    }

    @UseGuards(AdminGuard)
    @Delete(':id')
    deleteWorkspace(
        @Param('id') id: string,
    ) {
        return this.workspaceService.deleteWorkspace(id);
    }

    @UseGuards(MemberGuard)
    @Get(':id/members')
    getMembers(
        @Param('id') id: string,
    ) {
        return this.workspaceService.getMemebers(id);
    }

    @UseGuards(AdminGuard)
    @Delete(':id/members/:userId')
    removeMember(
        @Param('id') id: string,
        @Param('userId') userId: string,
    ) {
        return this.workspaceService.removeMember(id, userId);
    }

    @UseGuards(AdminGuard)
    @Patch(':id/members/:userId/role')
    changeMemberRole(
        @Param('id') id: string,
        @Param('userId') userId: string,
        @Body() body: ChangeMemberRoleDto,
    ) {
        return this.workspaceService.changeMemberRole(id, userId, body.role);
    }

    @UseGuards(AdminGuard)
    @Post(':id/invitations')
    inviteMember(
        @Param('id') id: string,
        @Body() body: InviteMemberDto,
    ) {
        return this.workspaceService.inviteMember(id, body.email, body.role);
    }

    @Get("invitations/:token/preview")
    getInvitationPreview(
        @Param('token', new ParseUUIDPipe()) token: string, 
    ){
        return this.workspaceService.getInvitationPreview(token);
    }

    @Post('invitations/:token/decline')
    declineInvitation(
        @Param('token', new ParseUUIDPipe()) token: string,
    ){
        return this.workspaceService.diclineInvitation(token);
    }

    @Post('invitations/:token/accept')
    acceptInvitation(
        @Param('token', new ParseUUIDPipe()) token: string,
    ) {
        return this.workspaceService.acceptInvitation(token);
    }

    @UseGuards(AdminGuard)
    @Get(':id/invitations')
    getPendingInvitations(
        @Param('id') id: string,
    ) {
        return this.workspaceService.getPendingInvitations(id);
    }

    @UseGuards(AdminGuard)
    @Delete(':id/invitations/:invitationId')
    cancelInvitation(
        @Param('id') id: string,
        @Param('invitationId', new ParseUUIDPipe()) invitationId: string,
    ) {
        return this.workspaceService.cancelInvitation(id, invitationId);
    }

}