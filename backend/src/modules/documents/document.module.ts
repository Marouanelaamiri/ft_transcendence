import { Module } from '@nestjs/common';
import { DocumentController } from './document.controller';
import { DocumentGateway } from './document.gateway';
import { DocumentService } from './document.service';
import { PrismaModule } from '../../../prisma/prisma.module';
import { AiModule } from '../ai/ai.module';
import { PermissionsModule } from '../permissions/permissions.module';


@Module({
  imports: [PrismaModule,AiModule,PermissionsModule,],
  controllers: [DocumentController],
  providers: [DocumentGateway,DocumentService,],
})
export class DocumentModule {}