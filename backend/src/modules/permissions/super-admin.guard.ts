import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  UnauthorizedException,
  Injectable,
} from "@nestjs/common";
import { PermissionsService } from "./permissions.service";
import { Request } from "@nestjs/common";

interface AuthenticatedRequest extends Request{
    user: {
        userId: string;
        email: string;
    }
}

@Injectable()
export class SuperAdminGuard implements CanActivate{
    constructor(private readonly permissionsService: PermissionsService,){}

    async canActivate(context: ExecutionContext) {
        const request = context.switchToHttp().getRequest<AuthenticatedRequest>();

        const userId = request.user?.userId;

        if (!userId){
            throw new UnauthorizedException();
        }

        const isSuperAdmin = await this.permissionsService.isSuperAdmin(userId);

        if (!isSuperAdmin){
            throw new ForbiddenException("Super Admin persmission is required");
        }
        return true;
    }
}
