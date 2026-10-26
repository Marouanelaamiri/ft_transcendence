import { DocumentModule } from '../documents/document.module';
import { Module } from '@nestjs/common';
import { PrismaModule  } from '../../../prisma/prisma.module';
import { WorkspaceController } from './workspace.controller';
import { WorkspaceService } from './workspace.service';
import { PermissionsModule } from '../permissions/permissions.module';

@Module({
  imports: [
    PrismaModule,
    PermissionsModule,
    DocumentModule,
  ],
  controllers: [WorkspaceController],
  providers: [WorkspaceService],
})
export class WorkspaceModule {}
