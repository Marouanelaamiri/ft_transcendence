import { Module } from '@nestjs/common';
import { DocumentGateway } from './document.gateway';
import { DocumentService } from './document.service';

@Module({
  providers: [DocumentGateway, DocumentService],
  exports: [DocumentService],
})
export class DocumentModule {}
