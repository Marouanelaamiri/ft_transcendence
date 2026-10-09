import { Body, Controller, Param, Delete, Get, Patch, Post } from '@nestjs/common';
import { WorkspaceService } from './workspace.service';
import { Role } from '@prisma/client'

@Controller('workspace')
export class WorkspaceController {
    constructor (
        private readonly workspaceService : WorkspaceService,
    ) {}

    @Get()
    getWorkspaces () {
        return this.workspaceService.getWorkspaces();
    }

    @Get(':id')
    getWorkspace(
        @Param('id') id: string,
    ){
        return this.workspaceService.getWorkspace(id);
    }

    @Post()
    createWorkspace(
        @Body() body: { name : string },
    ) {
        return this.workspaceService.createWorkspace(body.name, 'user-p1');        
    }

    @Patch(':id')
    updateWorkspace(
        @Param('id') id: string,
        @Body() body: { name: string },
    ){
        return this.workspaceService.updateWorkspace(id, body.name);
    }

    @Delete(':id')
    deleteWorkspace(
        @Param('id') id: string,
    ){
        return this.workspaceService.deleteWorkspace(id);
    }

    @Get(':id/members')
    getMembers(
        @Param('id') id: string,
    ){
        return this.workspaceService.getMemebers(id);
    }

    @Delete(':id/members/:userId')
    removeMember(
        @Param('id') id: string,
        @Param('userId') userId: string,
    ){
        return this.workspaceService.removeMember(id, userId);
    }

    @Patch(':id/members/:userId/role')
    changeMemberRole(
        @Param('id') id: string,
        @Param('userId') userId: string,
        @Body('role') role: Role,
    ){
        return  this.workspaceService.changeMemberRole(id, userId, role);
    }

    @Post(':id/invitations')
    inviteMember(
        @Param('id') id: string,
        @Body('email') email: string,
        @Body('role') role: Role,
    ){
        return this.workspaceService.inviteMember(id, email, role);
    }

    @Post('invitations/:token/accept')
    acceptInvitation(
        @Param('token') token: string,
    ){
        return this.workspaceService.acceptInvitation(token);
    }
}