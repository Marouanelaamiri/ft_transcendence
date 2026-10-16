import { Module } from '@nestjs/common';
import { DocumentGateway } from './document.gateway';
import { DocumentService } from './document.service';
import { PrismaModule } from '../../../prisma/prisma.module';
import { AiModule } from '../ai/ai.module';
import { PermissionsModule } from '../permissions/permissions.module';


@Module({
  imports: [
    PrismaModule, 
    AiModule,
	PermissionsModule,
  ],
  providers: [
    DocumentGateway,
    DocumentService,
  ],
})
export class DocumentModule {}