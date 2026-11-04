import {
  Body,
  Controller,
  Delete,
  Get,
  Patch,
  Post,
  Req,
  Res,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from "@nestjs/common";
import { UsersService } from "./users.service";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";
import type { Request } from "express";
import { UpdateUserDto } from "./dto/updateUser.dto";
import { FileInterceptor } from "@nestjs/platform-express";
import { memoryStorage } from "multer";
import type { Response } from "express";
@Controller("users")
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @UseGuards(JwtAuthGuard)
  @Get("me")
  getMe(@Req() req: Request) {
    const user = req.user as { userId: string };
    return this.usersService.findUserByID(user.userId);
  }

  @UseGuards(JwtAuthGuard)
  @Patch("me")
  updateUser(@Req() req: Request, @Body() dto: UpdateUserDto) {
    const user = req.user as { userId: string };
    return this.usersService.updateUserProfile(user.userId, dto);
  }

  @UseGuards(JwtAuthGuard)
  @Post("me/avatar")
  @UseInterceptors(
    FileInterceptor("avatar", {
      storage: memoryStorage(),
      limits: { fileSize: 2 * 1024 * 1024 },
    }),
  )
  uploadAvatar(@Req() req: Request, @UploadedFile() file: Express.Multer.File) {
    const user = req.user as { userId: string };
    return this.usersService.uploadAvatar(user.userId, file);
  }

  @UseGuards(JwtAuthGuard)
  @Get("me/avatar")
  async getAvatar(@Req() req: Request, @Res() res: Response) {
    const user = req.user as { userId: string };
    const avatar = await this.usersService.getAvatar(user.userId);

    res.setHeader("Content-Type", avatar.mimeType);
    res.setHeader("Content-Length", avatar.data.length);
    res.setHeader("Cache-Control", "private, no-store");

    return res.send(avatar.data);
  }

  @UseGuards(JwtAuthGuard)
  @Delete("me/avatar")
  deleteAvatar(@Req() req: Request) {
    const user = req.user as { userId: string };
    return this.usersService.deleteAvatar(user.userId);
  }
}
