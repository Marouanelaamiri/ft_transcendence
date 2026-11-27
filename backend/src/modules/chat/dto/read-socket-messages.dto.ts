
import { IsUUID } from 'class-validator';

export class ReadSocketMessagesDto {
  @IsUUID()
  conversationId!: string;
}
