import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { Role, GlobalRole, UserStatus, WorkspaceStatus } from '@prisma/client';

@Injectable()
export class PermissionsService {
    constructor(
        private readonly prisma: PrismaService,
    ){}
    

    // am try to get the user role first
    // this function awnser this question : What role does this user have in this workspace?
    async getUserRole(
        userId: string,
        workspaceId: string,
    ){
        const membership = await this.prisma.membership.findUnique({
            where: {
                userId_workspaceId: {
                    userId,
                    workspaceId,
                },
            },
            select: {
                role: true,
                workspace: {
                    select: {
                        status: true,
                    },
                },
                user: {
                    select: {
                        status: true,
                    },
                },
            },
        });

        if (!membership){
            return null;
        }

        if (membership.workspace.status === WorkspaceStatus.SUSPENDED){
            return null;
        }

        if (membership.user.status !== UserStatus.ACTIVE){
            return null;
        }

        return membership.role;
    }

    // check if user is admin or not
    async isAdmin(userId: string, workspaceId: string){
        const role = await this.getUserRole(userId, workspaceId);
        return role === Role.ADMIN;
    }


    // Returns true if the user can edit the workspace.
    async canEditWorkspace (userId: string, workspaceId: string){
        return this.isAdmin(userId, workspaceId);
    }

    async canReadWorkspace(userId: string, workspaceId: string){
        const role = await this.getUserRole(userId, workspaceId);

        return role !== null;
    }

    async canReadDocument(
        userId: string,
        documentId: string,
    ){
        const document = await this.prisma.document.findUnique({
             where: {
                id: documentId,
            },
            select: {
                workspaceId: true,
            },
        });
        if (!document)
            return false;

        return this.canReadWorkspace(userId, document.workspaceId);
    }

    async canEditDocument(
        userId: string,
        documentId: string,
    ){
        const document = await this.prisma.document.findUnique({
            where: {
                id: documentId,
            },
            select: {
                workspaceId: true,
            },
        });
        if (!document)
            return false;

        const role = await this.getUserRole(userId, document.workspaceId);

        return role === Role.ADMIN || role === Role.EDITOR;
    }

    async canDeleteDocument(
        userId: string,
        documentId: string,
    ){
        const document = await this.prisma.document.findUnique({
            where: {
                id: documentId,
            },
            select: {
                workspaceId: true,
            },
        });

        if (!document)
                return false;
        
        return this.isAdmin(userId, document.workspaceId);
    }

    async canCreateDocument(
        userId: string,
        workspaceId: string,
    ){
        const role = await this.getUserRole(userId, workspaceId);

        return role === Role.ADMIN || role === Role.EDITOR;
    }

    ///[iaskour]  super admin guards

    /// check if the user is super admin 

    async isSuperAdmin(userId: string): Promise<boolean>{
        const user = await this.prisma.user.findUnique({
            where: {
                id: userId
            },
            select: {
                globalRole: true,
                status: true,
            },
        });

        if (!user){
            return false;
        }

        return user.globalRole === GlobalRole.SUPER_ADMIN && user.status === UserStatus.ACTIVE;
    }

    async isUserDeleted (userId: string){
        const deletedUser = await this.prisma.deletedUser.findUnique({
            where: {
                userId,
            }
        });
        return deletedUser !== null;
    }


    /// [end]
}