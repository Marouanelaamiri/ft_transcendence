import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { RealtimeGateway } from './realtime.gateway';

@Module({
  imports: [],
  controllers: [AppController],
  providers: [RealtimeGateway],
})
export class AppModule {}
	