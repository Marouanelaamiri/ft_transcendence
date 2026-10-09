import { Module } from '@nestjs/common';
import { PrismaModule } from 'prisma/prisma.module';
import { PrismaService } from 'prisma/prisma.service';
import { PermissionsService } from './permissions.service';

@Module({
    imports: [PrismaModule],
    providers: [PermissionsModule],
    exports: [PermissionsService]
})
export class PermissionsModule {}