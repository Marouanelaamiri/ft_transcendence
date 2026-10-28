import { Body, Controller, Get, Patch, Req, UseGuards } from "@nestjs/common";
import { UsersService } from "./users.service";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";
import type { Request } from "express";
import { UpdateUserDto } from "./dto/updateUser.dto";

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
}
