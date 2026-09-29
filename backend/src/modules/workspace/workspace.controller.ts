import { Body, Controller, Param, Delete, Get, Patch, Post } from '@nestjs/common';
import { WorkspaceService } from './workspace.service';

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
}