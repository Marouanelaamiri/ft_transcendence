import { Module } from '@nestjs/common';
import { PrismaModule } from '../../../prisma/prisma.module';

import { FriendsController } from './friends.controller';
import { FriendsService } from './friends.service';

import { NotificationsModule } from '../notifications/notifications.module';
import { ChatRealtimeModule } from '../chat/chat-realtime.module';

@Module({
  imports: [PrismaModule, NotificationsModule, ChatRealtimeModule],

  controllers: [FriendsController],
  providers: [FriendsService],
  exports: [FriendsService],
})
export class FriendsModule {}
