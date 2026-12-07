import { Module } from '@nestjs/common';
import { AiService } from './ai.service';
import { ModerationService } from './moderation.service';

@Module({
  providers: [AiService, ModerationService],
  exports: [AiService , ModerationService],
})
export class AiModule {}