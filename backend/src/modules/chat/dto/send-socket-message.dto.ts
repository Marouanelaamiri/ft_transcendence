
import { IsUUID, IsString, IsNotEmpty, MaxLength } from 'class-validator';

export class SendSocketMessageDto {
  @IsUUID()
  conversationId!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(2000)
  content!: string;
}
