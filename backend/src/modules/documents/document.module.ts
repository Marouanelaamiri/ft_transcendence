import { Module } from '@nestjs/common';
import { DocumentGateway } from './document.gateway';
import { DocumentService } from './document.service';
import { AiService } from '../ai/ai.service'; 

@Module({
  imports: [],
  providers: [
    DocumentGateway,
    DocumentService,
    AiService,
  ],
})
export class DocumentModule {}