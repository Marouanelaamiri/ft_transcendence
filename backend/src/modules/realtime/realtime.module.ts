import { Module } from '@nestjs/common';
import { RealtimeGateway } from './realtime.gateway';

@Module({
  imports: [], // Injects database capability into this module scope
  providers: [RealtimeGateway],
})
export class RealtimeModule {}

