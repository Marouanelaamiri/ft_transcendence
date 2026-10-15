import { Module } from '@nestjs/common';
import { PrismaModule } from '../../../prisma/prisma.module';
import { PermissionsService } from './permissions.service';
import { AdminGuard } from './admin.guard';
import { MemberGuard } from './member.guard';

@Module({
    imports: [PrismaModule],
    providers: [
        PermissionsService,
        AdminGuard,
        MemberGuard,
    ],
    exports: [
        PermissionsService,
        AdminGuard,
        MemberGuard,
    ]
})
export class PermissionsModule {}