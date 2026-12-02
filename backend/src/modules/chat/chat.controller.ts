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

import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CreateConversationDto } from './dto/create-conversation.dto';
import { SendMessageDto } from './dto/send-message.dto';
import { GetMessagesDto } from './dto/get-messages.dto';
import { ConversationsService } from './services/conversations.service';
import { MessageService } from './services/message.service';
import { CurrentUser } from 'src/common/decorators/current-user.decorator';

@Controller('chat')
@UseGuards(JwtAuthGuard)
export class ChatController {
  constructor(
    private readonly convertService: ConversationsService,
    private readonly msgService: MessageService,
  ) {}

  // POST /chat/conversations
  @Post('conversations')
  createConversation(
    @CurrentUser('userId') userId: string,
    @Body() dto: CreateConversationDto,
  ) {
    return this.convertService.createConversation(userId, dto.otherUserId);
  }

  // GET /chat/conversations
  @Get('conversations')
  getConversations(@CurrentUser('userId') userId: string) {
    return this.convertService.getConversations(userId);
  }

  @Post('conversations/:conversationId/messages')
  sendMessage(
    @CurrentUser('userId') userId: string,
    @Param('conversationId', ParseUUIDPipe) conversationId: string,
    @Body(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
      }),
    )
    dto: SendMessageDto,
  ) {
    return this.msgService.sendMessage(userId, conversationId, dto.content);
  }

  // GET /chat/conversations/:conversationId/messages

  @Get('conversations/:conversationId/messages')
  getMessages(
    @CurrentUser('userId') userId: string,
    @Param('conversationId', ParseUUIDPipe) conversationId: string,
    @Query() query: GetMessagesDto,
  ) {
    return this.msgService.getMessages(
      userId,
      conversationId,
      query.before,
      query.limit ?? 50,
    );
  }

  // GET /chat/conversations/:conversationId/unread-count
  @Get('conversations/:conversationId/unread-count')
  getUnreadCount(
    @CurrentUser('userId') userId: string,
    @Param('conversationId', ParseUUIDPipe)
    conversationId: string,
  ) {
    return this.msgService.getUnreadCount(userId, conversationId);
  }

  // PATCH /chat/conversations/:conversationId/read
  @Patch('conversations/:conversationId/read')
  markMessagesAsRead(
    @CurrentUser('userId') userId: string,
    @Param('conversationId', ParseUUIDPipe)
    conversationId: string,
  ) {
    return this.msgService.markMessagesAsRead(userId, conversationId);
  }
}
