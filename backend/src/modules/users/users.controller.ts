import {
  Body,
  Controller,
  Delete,
  Get,
  Patch,
  Post,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from "@nestjs/common";
import { UsersService } from "./users.service";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";
import { UpdateUserDto } from "./dto/updateUser.dto";

import { FileInterceptor } from "@nestjs/platform-express";
import { memoryStorage } from "multer";
import { CurrentUser } from "src/common/decorators/current-user.decorator";
import { Throttle, ThrottlerGuard } from "@nestjs/throttler";

@Controller("users")
@UseGuards(JwtAuthGuard)
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get("me")
  getMe(@CurrentUser("userId") userId: string) {
    return this.usersService.findUserByID(userId);
  }

  @Patch("me")
  updateUser(
    @CurrentUser("userId") userId: string,
    @Body() dto: UpdateUserDto,
  ) {
    return this.usersService.updateUserProfile(userId, dto);
  }

  @Post("me/avatar")
  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @UseInterceptors(
    FileInterceptor("avatar", {
      storage: memoryStorage(),
      limits: { fileSize: 2 * 1024 * 1024 },
    }),
  )
  uploadAvatar(
    @CurrentUser("userId") userId: string,
    @UploadedFile() file: Express.Multer.File,
  ) {
    return this.usersService.uploadAvatar(userId, file);
  }

  @Delete("me")
  deleteAccount(@CurrentUser("userId") userId: string) {
    return this.usersService.deleteAccount(userId);
  }

  @Delete("me/avatar")
  deleteAvatar(@CurrentUser("userId") userId: string) {
    return this.usersService.deleteAvatar(userId);
  }
}
