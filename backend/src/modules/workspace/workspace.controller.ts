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
	private readonly mockUserId = 'user-1'; // wating for ayoub to finish auth
	constructor(
		private readonly workspaceService: WorkspaceService,
	) { }

	@Get()
	getWorkspaces() {
		return this.workspaceService.getWorkspaces(this.mockUserId);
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
		return this.workspaceService.createWorkspace(
			body.name,
			this.mockUserId,
		);
	}
	// @Post()
	// createWorkspace(
	//     @Body('name') name : string,
	// ) {
	//     return this.workspaceService.createWorkspace(name, 'user-p1');        
	// }

	@UseGuards(AdminGuard)
	@Patch(':id')
	updateWorkspace(
		@Param('id') id: string,
		@Body('name') name: string,
	) {
		return this.workspaceService.updateWorkspace(id, name);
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
		@Body('role') role: Role,
	) {
		return this.workspaceService.changeMemberRole(id, userId, role);
	}

	@UseGuards(AdminGuard)
	@Post(':id/invitations')
	inviteMember(
		@Param('id') id: string,
		@Body('email') email: string,
		@Body('role') role: Role,
	) {
		return this.workspaceService.inviteMember(id, email, role);
	}

	@Post('invitations/:token/accept')
	acceptInvitation(
		@Param('token') token: string,
	) {
		return this.workspaceService.acceptInvitation(token);
	}
}