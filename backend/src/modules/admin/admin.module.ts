import { Module } from '@nestjs/common';
import { AdminService } from './admin.service';
import { AdminController } from './admin.controller';
import { PermissionsModule } from '../permissions/permissions.module';
import { DocumentModule } from '../documents/document.module';
import { PrismaModule } from 'prisma/prisma.module';

@Module({
  imports: [PermissionsModule, PrismaModule, DocumentModule],
  controllers: [AdminController],
  providers: [AdminService]
})
export class AdminModule {}
