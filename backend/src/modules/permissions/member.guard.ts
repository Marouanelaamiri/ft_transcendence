import {
    CanActivate,
    ExecutionContext,
    ForbiddenException,
    Injectable,
} from '@nestjs/common';

import { CURRENT_USER_ID  } from '../workspace/constants/current-user';

import { PermissionsService } from './permissions.service';

@Injectable()
export class MemberGuard implements CanActivate {
    constructor(
        private readonly permissionsService: PermissionsService,
    ){}

    async canActivate(context: ExecutionContext,): Promise<boolean> {
        const request = context.switchToHttp().getRequest();
        const orgId = request.params.id;

        // waiting form auth // later will be request.user.id
        const userId = CURRENT_USER_ID;

        const canRead = await this.permissionsService.canReadWorkspace(userId, orgId);

        if (!canRead){
            throw new ForbiddenException('workspace membership is required');
        }
        return true;
    }
}