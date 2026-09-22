import { Module } from '@nestjs/common';
import { DocumentModule } from'./modules/documents/document.module'; // ◄ Points to src/modules/documents/
import { WorkspaceModule } from './modules/workspace/workspace.module'; // ◄ Points to src/modules/workspace/

@Module({
  imports: [
    DocumentModule, // ◄ Handles DocumentGateway & DocumentService automatically
    WorkspaceModule, // ◄ Handles WorkspaceGateway & WorkspaceService automatically
  ],
  controllers: [],
  providers: [],
})
export class AppModule {}