import {
    CanActivate,
    ExecutionContext,
    ForbiddenException,
    Injectable,
} from '@nestjs/common';

import { CURRENT_USER_ID } from '../workspace/constants/current-user';

import { PermissionsService } from './permissions.service';

@Injectable()
export class AdminGuard implements CanActivate {
    constructor(
        private readonly permissionsService: PermissionsService,
    ){}

    async canActivate(context: ExecutionContext,): Promise<boolean> {

         console.log("admin guard invited, askour ......");

        const request = context.switchToHttp().getRequest();
        const orgId = request.params.id;

        // waiting form auth // later will be request.user.id
        const userId = CURRENT_USER_ID;

        const isAdmin = await this.permissionsService.isAdmin(userId, orgId);

        console.log("ADMIN GUARD DEBUG: ", {
            userId,
            orgId,
            isAdmin,
        });

        if (!isAdmin){
            throw new ForbiddenException('admin permission is required 1');
        }
        return true;
    }
}