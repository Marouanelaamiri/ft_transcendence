import { Module } from '@nestjs/common';
import { PrismaModule } from '../../../prisma/prisma.module';
import { PermissionsService } from './permissions.service';
import { AdminGuard } from './admin.guard';
import { MemberGuard } from './member.guard';
import { SuperAdminGuard } from './super-admin.guard';

@Module({
    imports: [PrismaModule],
    providers: [
        PermissionsService,
        AdminGuard,
        MemberGuard,
        SuperAdminGuard,
    ],
    exports: [
        PermissionsService,
        AdminGuard,
        MemberGuard,
        SuperAdminGuard,
    ]
})
export class PermissionsModule {}