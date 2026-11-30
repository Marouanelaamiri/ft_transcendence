
import {
  Controller,
  Get,
  Patch,
  Param,
  ParseUUIDPipe,
  Req,
  UseGuards,
} from '@nestjs/common';


import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { NotificationsService } from './notifications.service';
import { CurrentUser } from 'src/common/decorators/current-user.decorator';

@Controller('notifications')
@UseGuards(JwtAuthGuard)
export class NotificationsController {
  constructor(
    private readonly notificationsService: NotificationsService,
  ) {}

  // GET /notif
  @Get()
  getNotifications(@CurrentUser('userId') userId: string,) {

    return this.notificationsService.getNotifications(
      userId,
    );
  }

  // GET /notif/unread-count
  @Get('unread-count')
  getUnreadCount(@CurrentUser('userId') userId: string,) {

    return this.notificationsService.getUnreadCount(
      userId,
    );
  }

  // PATCH /notif/read-all
  @Patch('read-all')
  markAllAsRead(@CurrentUser('userId') userId: string,) {

    return this.notificationsService.markAllAsRead(
      userId,
    );
  }

  // PATCH /notif/:id/read
  @Patch(':id/read')
  markAsRead(
    @CurrentUser('userId') userId: string,
    @Param('id', ParseUUIDPipe) notificationId: string,
  ) {

    return this.notificationsService.markAsRead(
      userId,
      notificationId,
    );
  }
}
