import { Injectable } from '@nestjs/common';

@Injectable()
export class WorkspaceService {
    getWorkspaces (){
        return [
            {
                id : '1',
                name : "M First Workspace",
            },
        ];
    }
}