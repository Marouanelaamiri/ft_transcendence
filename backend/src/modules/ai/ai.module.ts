import { Module } from '@nestjs/common';
import { AiService } from './ai.service';

@Module({
  providers: [AiService],
  exports: [AiService], // Export the AiService so it can be used in other modules
})
export class AiModule {}