
import {
  Controller,
  Get,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';

import type { Request } from 'express';

import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { FriendsService } from './friends.service';

@Controller('friends')
@UseGuards(JwtAuthGuard)
export class FriendsController {
  constructor(
    private readonly friendsService: FriendsService,
  ) {}

  @Get('search')
  searchUsers(
    @Req() req: Request,
    @Query('q') q?: string,
  ) {
    const user = req.user as { userId: string };
    return this.friendsService.searchUsers(user.userId, q);
  }
}
