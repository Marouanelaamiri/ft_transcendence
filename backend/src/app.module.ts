import { Module } from '@nestjs/common';
import { DocumentModule } from './modules/documents/document.module';
import { WorkspaceModule } from './modules/workspace/workspace.module';

@Module({
  imports: [
    DocumentModule,
    WorkspaceModule,
  ],
  controllers: [],
  providers: [],
})
export class AppModule {}