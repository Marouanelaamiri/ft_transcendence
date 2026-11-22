import { Module } from '@nestjs/common';
import { PrismaModule } from '../../../prisma/prisma.module';
import { ChatController } from './chat.controller';
import { ChatService } from './chat.service';
import { ChatGateway } from './chat.gateway';
import { WsJwtAuthGuard } from '../documents/guards/ws-jwt-auth.guard';
import { NotificationsModule } from '../notifications/notifications.module';
import { ChatRealtimeService } from './chat-realtime.service';

@Module({
  imports: [PrismaModule, NotificationsModule],
  controllers: [ChatController],
  providers: [ChatService, ChatGateway, WsJwtAuthGuard, ChatRealtimeService],
  exports: [ChatService],
})
export class ChatModule {}
