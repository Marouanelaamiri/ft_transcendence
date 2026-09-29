import { Injectable, NotFoundException } from '@nestjs/common';
import { Role } from '@prisma/client';
import { PrismaService }  from '../../../prisma/prisma.service';

@Injectable()
export class WorkspaceService {
    constructor(private readonly prisma:PrismaService,){}
    async getWorkspaces (){
        return this.prisma.organization.findMany();
    }

    async getWorkspace(id: string){
        const workspace = await this.prisma.organization.findUnique({
            where: {
                id,
            }
        });

        if (!workspace){
            throw new NotFoundException('Workspace not found');
        }

        return workspace;
    }

    async createWorkspace(name: string, userId: string) {
        return this.prisma.$transaction(async (tx)=> {
            const workspace = await tx.organization.create({
                data: {
                    name,
                },
            });
            await tx.membership.create({
                data: {
                    userId,
                    orgId: workspace.id,
                    role: Role.ADMIN,
                },
            });
            return workspace;
        });
    }

    async updateWorkspace(id: string, name: string) {
        await this.getWorkspace(id);

        return this.prisma.organization.update({
            where: {id,},
            data: {name,},
        });
    }

    async deleteWorkspace(id: string) {
        await this.getWorkspace(id);

        return this.prisma.organization.delete({
             where: {
                id,
            }
        });
    }
}