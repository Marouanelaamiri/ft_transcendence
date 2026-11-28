import { Module } from '@nestjs/common';

import { PrismaModule } from '../../../prisma/prisma.module';

import { NotificationsController } from './notifications.controller';
import { NotificationsService } from './notifications.service';
import { NotificationsGateway } from './notifications.gateway';

import { WsJwtAuthGuard } from '../documents/guards/ws-jwt-auth.guard';

@Module({
  imports: [PrismaModule],

  controllers: [NotificationsController],

  providers: [NotificationsService, NotificationsGateway, WsJwtAuthGuard],

  exports: [NotificationsService, NotificationsGateway],
})
export class NotificationsModule {}
