import { Module } from '@nestjs/common';
import { RealtimeGateway } from './realtime.gateway'; // Verify your exact path [cite: 43]

@Module({
  imports: [],
  controllers: [],
  providers: [RealtimeGateway], // ◄ REGISTER IT HERE
})
export class AppModule {}