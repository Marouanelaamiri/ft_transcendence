import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from "@nestjs/common";
import { PermissionsService } from "./permissions.service";

// import { CURRENT_USER_ID } from "../workspace/constants/current-user";

//[START] aykassim : the user  from Request
import { Request } from "express";
interface AuthenticatedRequest extends Request {
  user: {
    userId: string;
    email: string;
  };
  params: {
    id: string;
  };
}
// [END]

@Injectable()
export class AdminGuard implements CanActivate {
  constructor(private readonly permissionsService: PermissionsService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    console.log("admin guard invited, askour ......");
    //[START] aykassim
    // change this :
    // const request = context.switchToHttp().getRequest();
    // const userId = CURRENT_USER_ID;
    // const workspaceId = request.params.id;
    // to :
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const userId = request.user.userId;
    const workspaceId = request.params.id;
    //[END]

    const isAdmin = await this.permissionsService.isAdmin(userId, workspaceId);

    console.log("ADMIN GUARD DEBUG: ", {
      userId,
      workspaceId,
      isAdmin,
    });

    if (!isAdmin) {
      throw new ForbiddenException("admin permission is required 1");
    }
    return true;
  }
}
