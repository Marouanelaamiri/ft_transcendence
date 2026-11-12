
import {
  Controller,
  Get,
  Post,
  Query,
  Req,
  Body,
  UseGuards,
} from '@nestjs/common';

import type { Request } from 'express';

import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { FriendsService } from './friends.service';
import { SendFriendRequestDto } from './dto/send-friend-request.dto';

@Controller('friends')
@UseGuards(JwtAuthGuard)
export class FriendsController {
  constructor(
    private readonly friendsService: FriendsService,
  ) {}

  // GET /friends/search?q=ah
  @Get('search')
  searchUsers(
    @Req() req: Request,
    @Query('q') q?: string,
  ) {
    const user = req.user as { userId: string };

    return this.friendsService.searchUsers(
      user.userId,
      q,
    );
  }

  // POST /friends/requests
  @Post('requests')
  sendFriendRequest(
    @Req() req: Request,
    @Body() dto: SendFriendRequestDto,
  ) {
    const user = req.user as { userId: string };

    return this.friendsService.sendFriendRequest(
      user.userId,
      dto.receiverId,
    );
  }
}
