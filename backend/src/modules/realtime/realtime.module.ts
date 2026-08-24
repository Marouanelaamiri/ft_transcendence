import { Module } from '@nestjs/common';
import { RealtimeGateway } from './realtime.gateway';
import { PrismaModule } from '../prisma/prisma.module'; // Import your database container wrapper

@Module({
  imports: [PrismaModule], // Injects database capability into this module scope
  providers: [RealtimeGateway],
})
export class RealtimeModule {}