
import {
  Controller,
  Get,
  Post,
  Patch,
  Query,
  Req,
  Body,
  Param,
  ParseUUIDPipe,
  UseGuards,
  Delete
} from '@nestjs/common';

import type { Request } from 'express';

import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { FriendsService } from './friends.service';
import { SendFriendRequestDto } from './dto/send-friend-request.dto';
import { CurrentUser } from 'src/common/decorators/current-user.decorator';

@Controller('friends')
@UseGuards(JwtAuthGuard)
export class FriendsController {
  constructor(
    private readonly friendsService: FriendsService,
  ) {}

  // Search users
  @Get('search')
  searchUsers(
    @CurrentUser('userId') userId: string,
    @Query('q') q?: string,
  ) {
    return this.friendsService.searchUsers(userId, q);
  }

  // Send friend request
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

  // Get received pending request
  @Get('requests')
  getReceivedRequests(@Req() req: Request) {
    const user = req.user as { userId: string };

    return this.friendsService.getReceivedRequests(
      user.userId,
    );
  }

  // Accept request
  @Patch('requests/:id/accept')
  acceptFriendRequest(
    @Req() req: Request,
    @Param('id', ParseUUIDPipe) requestId: string,
  ) {
    const user = req.user as { userId: string };

    return this.friendsService.acceptFriendRequest(
      user.userId,
      requestId,
    );
  }

  // Reject request
  @Patch('requests/:id/reject')
  rejectFriendRequest(
    @Req() req: Request,
    @Param('id', ParseUUIDPipe) requestId: string,
  ) {
    const user = req.user as { userId: string };

    return this.friendsService.rejectFriendRequest(
      user.userId,
      requestId,
    );
  }

  // Get friends list
  @Get()
  getFriends(@Req() req: Request) {
    const user = req.user as { userId: string };

    return this.friendsService.getFriends(
      user.userId,
    );
  }


  // delete friends
  @Delete(':friendUserId')
  removeFriend(
    @Req() req: Request,
    @Param('friendUserId', ParseUUIDPipe) friendUserId: string,
  ) {
    const user = req.user as { userId: string };

    return this.friendsService.removeFriend(
      user.userId,
      friendUserId,
    );
  }

}
