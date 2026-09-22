import { Module } from '@nestjs/common';
import { DocumentGateway } from './document.gateway';
import { DocumentService } from './document.service';
import { AiService } from '../ai/ai.service'; // Adjust import path as needed

@Module({
  imports: [],
  providers: [
    DocumentGateway,
    DocumentService,
    AiService, // <-- Add AiService here so NestJS can resolve it
  ],
})
export class DocumentModule {}