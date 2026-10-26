import { Module } from '@nestjs/common';
import { DocumentController } from './document.controller';
import { DocumentGateway } from './document.gateway';
import { DocumentService } from './document.service';
import { PrismaModule } from '../../../prisma/prisma.module';
import { AiModule } from '../ai/ai.module';
import { PermissionsModule } from '../permissions/permissions.module';
import { AuthModule } from '../auth/auth.module';
import { WsJwtAuthGuard } from './guards/ws-jwt-auth.guard';

@Module({
  imports: [
    PrismaModule,
    AiModule,
    PermissionsModule,
    AuthModule,
  ],
  controllers: [DocumentController],
  exports: [DocumentGateway],
  providers: [
    DocumentGateway,
    DocumentService,
    WsJwtAuthGuard,
  ],
})
export class DocumentModule {}
