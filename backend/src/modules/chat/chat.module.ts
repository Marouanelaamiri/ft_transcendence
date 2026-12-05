import { Module } from '@nestjs/common';
import { PrismaModule } from '../../../prisma/prisma.module';

import { ChatController } from './chat.controller';
import { ChatGateway } from './chat.gateway';

import { WsJwtAuthGuard } from '../documents/guards/ws-jwt-auth.guard';

import { NotificationsModule } from '../notifications/notifications.module';
import { ChatRealtimeModule } from './chat-realtime.module';

import { ConversationsService } from './services/conversations.service';
import { MessageService } from './services/message.service';

import { AiModule } from '../ai/ai.module';
import { AuthModule } from '../auth/auth.module';
@Module({
  imports: [
    PrismaModule,
    NotificationsModule,
    AiModule,
    ChatRealtimeModule,
    AuthModule,
  ],

  controllers: [ChatController],

  providers: [
    ConversationsService,
    MessageService,
    ChatGateway,
    WsJwtAuthGuard,
  ],

  exports: [ConversationsService, MessageService],
})
export class ChatModule {}
