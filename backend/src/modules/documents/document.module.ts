import { Module } from '@nestjs/common';
import { DocumentGateway } from './document.gateway';
import { DocumentService } from './document.service';
import { PrismaModule } from '../../../prisma/prisma.module';
import { AiModule } from '../ai/ai.module';

@Module({
  imports: [
    PrismaModule, 
    AiModule,
  ],
  providers: [
    DocumentGateway,
    DocumentService,
  ],
})
export class DocumentModule {}