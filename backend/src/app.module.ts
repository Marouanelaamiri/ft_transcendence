import { Module } from '@nestjs/common';
import { DocumentModule } from'./modules/documents/document.module'; // ◄ Points to src/modules/documents/

@Module({
  imports: [
    DocumentModule, // ◄ Handles DocumentGateway & DocumentService automatically
  ],
  controllers: [],
  providers: [],
})
export class AppModule {}