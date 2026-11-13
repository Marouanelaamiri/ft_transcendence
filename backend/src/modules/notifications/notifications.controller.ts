
import {
  Controller,
  Get,
  Patch,
  Param,
  ParseUUIDPipe,
  Req,
  UseGuards,
} from '@nestjs/common';

import type { Request } from 'express';

import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { NotificationsService } from './notifications.service';

@Controller('notifications')
@UseGuards(JwtAuthGuard)
export class NotificationsController {
  constructor(
    private readonly notificationsService: NotificationsService,
  ) {}

  // GET /notif
  @Get()
  getNotifications(@Req() req: Request) {
    const user = req.user as { userId: string };

    return this.notificationsService.getNotifications(
      user.userId,
    );
  }

  // GET /notif/unread-count
  @Get('unread-count')
  getUnreadCount(@Req() req: Request) {
    const user = req.user as { userId: string };

    return this.notificationsService.getUnreadCount(
      user.userId,
    );
  }

  // PATCH /notif/read-all
  @Patch('read-all')
  markAllAsRead(@Req() req: Request) {
    const user = req.user as { userId: string };

    return this.notificationsService.markAllAsRead(
      user.userId,
    );
  }

  // PATCH /notif/:id/read
  @Patch(':id/read')
  markAsRead(
    @Req() req: Request,
    @Param('id', ParseUUIDPipe) notificationId: string,
  ) {
    const user = req.user as { userId: string };

    return this.notificationsService.markAsRead(
      user.userId,
      notificationId,
    );
  }
}
