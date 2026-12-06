
import { Module } from '@nestjs/common';
import { PrismaModule } from '../../../prisma/prisma.module';

import { FriendsController } from './friends.controller';
import { FriendsService } from './friends.service';

import { ChatRealtimeModule } from '../chat/chat-realtime.module';

@Module({
  imports: [PrismaModule, ChatRealtimeModule],

  controllers: [FriendsController],
  providers: [FriendsService],
  exports: [FriendsService],
})
export class FriendsModule {}
