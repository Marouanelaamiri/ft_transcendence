import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { Role } from '@prisma/client';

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
        });

        return membership?.role ?? null;
    }

    // check if user is admin or not
    async isAdmin(userId: string, orgId: string){
        const role = await this.getUserRole(userId, orgId);
        return role === Role.ADMIN;
    }


    // Returns true if the user can edit the workspace.
    async canEditWorkspace (userId: string, orgId: string){
        return this.isAdmin(userId, orgId);
    }

    async canReadWorkspace(userId: string, orgId: string){
        const role = await this.getUserRole(userId, orgId);

        return role != null;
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
                orgId: true,
            },
        });
        if (!document)
            return false;

        return this.canReadWorkspace(userId, document.orgId);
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
                orgId: true,
            },
        });
        if (!document)
            return false;

        const role = await this.getUserRole(userId, document.orgId);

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
                orgId: true,
            },
        });

        if (!document)
                return false;
        
        return this.isAdmin(userId, document.orgId);
    }

    async canCreateDocument(
        userId: string,
        orgId: string,
    ){
        const role = await this.getUserRole(userId, orgId);

        return role === Role.ADMIN || role === Role.EDITOR;
    }
}