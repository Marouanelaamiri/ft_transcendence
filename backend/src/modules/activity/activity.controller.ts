import { Controller, Get, Req, UseGuards } from "@nestjs/common";
import { ActivityService } from "./activity.service";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";
import { CurrentUser } from "src/common/decorators/current-user.decorator";

@Controller("activity")
export class ActivityController {
  constructor(private readonly activityService: ActivityService) {}

  @UseGuards(JwtAuthGuard)
  @Get("me")
  getActivities(@CurrentUser("userId") userId: string) {
    return this.activityService.getActivities(userId);
  }
}
