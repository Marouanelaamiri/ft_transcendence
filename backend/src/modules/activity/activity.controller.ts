import { Controller, Get, Req, UseGuards } from "@nestjs/common";
import { ActivityService } from "./activity.service";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";
import { Request } from "express";

@Controller("activity")
export class ActivityController {
  constructor(private readonly activityService: ActivityService) {}

  @UseGuards(JwtAuthGuard)
  @Get("me")
  getActivities(@Req() req: Request) {
    const user = req.user as { userId: string };
    return this.activityService.getActivities(user.userId);
  }
}
