import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Res,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from "@nestjs/common";
import { UsersService } from "./users.service";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";
import { UpdateUserDto } from "./dto/updateUser.dto";

import { FileInterceptor } from "@nestjs/platform-express";
import { memoryStorage } from "multer";
import type { Response } from "express";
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

  // @Get("me/avatar")
  // async getAvatar(@CurrentUser("userId") userId: string, @Res() res: Response) {
  //   const avatar = await this.usersService.getAvatar(userId);

  //   res.setHeader("Content-Type", avatar.mimeType);
  //   res.setHeader("Cache-Control", "private, no-store");

  //   return res.send(avatar.data);
  // }

  // @Get(":userId/avatar")
  // async getUserAvatar(@Param("userId") userId: string, @Res() res: Response) {
  //   const avatar = await this.usersService.getAvatar(userId);

  //   res.set("Content-Type", avatar.mimeType);
  //   res.set("Cache-Control", "private, no-cache");
  //   return res.send(avatar.data);
  // }

  @Delete("me")
  deleteAccount(@CurrentUser("userId") userId: string) {
    return this.usersService.deleteAccount(userId);
  }

  @Delete("me/avatar")
  deleteAvatar(@CurrentUser("userId") userId: string) {
    return this.usersService.deleteAvatar(userId);
  }
}
