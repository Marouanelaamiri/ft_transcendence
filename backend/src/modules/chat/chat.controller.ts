import {
  Controller,
  Post,
  Body,
  Req,
  UseGuards,
  Get,
  Param,
  ParseUUIDPipe,
  ValidationPipe,
  Patch,
  Query,
} from '@nestjs/common';

import type { Request } from 'express';

import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CreateConversationDto } from './dto/create-conversation.dto';
import { SendMessageDto } from './dto/send-message.dto';
import { GetMessagesDto } from './dto/get-messages.dto';
import { ConversationsService } from './services/conversations.service';
import { MessageService } from './services/message.service';

@Controller('chat')
@UseGuards(JwtAuthGuard)
export class ChatController {
  constructor(
    private readonly convertService: ConversationsService,
    private readonly msgService: MessageService,

  ) {}

  // POST /chat/conversations
  @Post('conversations')
  createConversation(@Req() req: Request, @Body() dto: CreateConversationDto) {
    const user = req.user as { userId: string };

    return this.convertService.createConversation(user.userId, dto.otherUserId);
  }

  // GET /chat/conversations
  @Get('conversations')
  getConversations(@Req() req: Request) {
    const user = req.user as { userId: string };

    return this.convertService.getConversations(user.userId);
  }

  @Post('conversations/:conversationId/messages')
  sendMessage(
    @Req() req: Request,
    @Param('conversationId', ParseUUIDPipe) conversationId: string,
    @Body(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
      }),
    )
    dto: SendMessageDto,
  ) {
    const user = req.user as { userId: string };

    return this.msgService.sendMessage(
      user.userId,
      conversationId,
      dto.content,
    );
  }

  // GET /chat/conversations/:conversationId/messages

  @Get('conversations/:conversationId/messages')
  getMessages(
    @Req() req: Request,
    @Param('conversationId', ParseUUIDPipe) conversationId: string,
    @Query() query: GetMessagesDto,
  ) {
    const user = req.user as { userId: string };

    return this.msgService.getMessages(
      user.userId,
      conversationId,
      query.before,
      query.limit ?? 50,
    );
  }

  // GET /chat/conversations/:conversationId/unread-count
  @Get('conversations/:conversationId/unread-count')
  getUnreadCount(
    @Req() req: Request,
    @Param('conversationId', ParseUUIDPipe)
    conversationId: string,
  ) {
    const user = req.user as { userId: string };

    return this.msgService.getUnreadCount(user.userId, conversationId);
  }

  // PATCH /chat/conversations/:conversationId/read
  @Patch('conversations/:conversationId/read')
  markMessagesAsRead(
    @Req() req: Request,
    @Param('conversationId', ParseUUIDPipe)
    conversationId: string,
  ) {
    const user = req.user as { userId: string };

    return this.msgService.markMessagesAsRead(user.userId, conversationId);
  }
}
