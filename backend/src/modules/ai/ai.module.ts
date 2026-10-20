import { Module } from '@nestjs/common';
import { AiService } from './ai.service';
import { ModerationService } from './moderation.service';

@Module({
  providers: [AiService, ModerationService], // Register the AiService and ModerationService as providers
  exports: [AiService , ModerationService], // Export the AiService so it can be used in other modules
})
export class AiModule {}