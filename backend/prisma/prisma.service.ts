import { Injectable, OnModuleInit, OnApplicationShutdown } from '@nestjs/common';
import { PrismaClient } from '.prisma/client';

@Injectable()
export class PrismaService
  extends PrismaClient
  implements OnModuleInit, OnApplicationShutdown
{
  async onModuleInit() {
    console.log("on module init");
    await this.$connect();
  }

  // Gracefully close connections when the application shuts down
  // All module destroy hooks flush pending document writes before this phase.
  async onApplicationShutdown() {
    console.log("on application shutdown");
    await this.$disconnect();
  }
}
