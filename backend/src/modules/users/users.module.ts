import { Module } from "@nestjs/common";
import { PrismaModule } from "prisma/prisma.module";
import { UsersController } from "./users.controller";
import { UsersService } from "./users.service";
import { ThrottlerModule } from "@nestjs/throttler";

@Module({
  imports: [
    PrismaModule,
    ThrottlerModule.forRoot([
      {
        ttl: 60000,
        limit: 10,
      },
    ]),
  ],
  controllers: [UsersController],
  providers: [UsersService],
})
export class UsersModule {}
