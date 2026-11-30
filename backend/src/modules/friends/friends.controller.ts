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
  Delete,
} from '@nestjs/common';

import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { FriendsService } from './friends.service';
import { SendFriendRequestDto } from './dto/send-friend-request.dto';
import { CurrentUser } from 'src/common/decorators/current-user.decorator';

@Controller('friends')
@UseGuards(JwtAuthGuard)
export class FriendsController {
  constructor(private readonly friendsService: FriendsService) {}

  // Search users
  @Get('search')
  searchUsers(@CurrentUser('userId') userId: string, @Query('q') q?: string) {
    return this.friendsService.searchUsers(userId, q);
  }

  // Send friend request
  @Post('requests')
  sendFriendRequest(
    @CurrentUser('userId') userId: string,
    @Body() dto: SendFriendRequestDto,
  ) {
    return this.friendsService.sendFriendRequest(userId, dto.receiverId);
  }

  // Get received pending request
  @Get('requests')
  getReceivedRequests(@CurrentUser('userId') userId: string) {
    return this.friendsService.getReceivedRequests(userId);
  }

  // Accept request
  @Patch('requests/:id/accept')
  acceptFriendRequest(
    @CurrentUser('userId') userId: string,
    @Param('id', ParseUUIDPipe) requestId: string,
  ) {
    return this.friendsService.acceptFriendRequest(userId, requestId);
  }

  // Reject request
  @Patch('requests/:id/reject')
  rejectFriendRequest(
    @CurrentUser('userId') userId: string,
    @Param('id', ParseUUIDPipe) requestId: string,
  ) {
    return this.friendsService.rejectFriendRequest(userId, requestId);
  }

  // Get friends list
  @Get()
  getFriends(@CurrentUser('userId') userId: string) {
    return this.friendsService.getFriends(userId);
  }

  // delete friends
  @Delete(':friendUserId')
  removeFriend(
    @CurrentUser('userId') userId: string,
    @Param('friendUserId', ParseUUIDPipe) friendUserId: string,
  ) {
    return this.friendsService.removeFriend(userId, friendUserId);
  }

  // friends requested
  @Get('requests/sent')
  getSentRequests(@CurrentUser('userId') userId: string) {
    return this.friendsService.getSentRequests(userId);
  }
}
