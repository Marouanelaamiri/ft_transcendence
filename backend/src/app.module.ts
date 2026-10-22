import { Module } from '@nestjs/common';
import { DocumentModule } from './modules/documents/document.module';
import { WorkspaceModule } from './modules/workspace/workspace.module';
import { AuthModule } from './auth/auth.module';

@Module({
  imports: [
    DocumentModule,
    WorkspaceModule,
    AuthModule,
  ],
  controllers: [],
  providers: [],
})
export class AppModule {}