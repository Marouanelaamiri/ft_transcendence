import { DocumentModule } from "../documents/document.module";
import { Module } from "@nestjs/common";
import { PrismaModule } from "../../../prisma/prisma.module";
import { WorkspaceController } from "./workspace.controller";
import { WorkspaceService } from "./services/workspace.service";
import { PermissionsModule } from "../permissions/permissions.module";
import { InvitationService } from "./services/invitation.service";
import { MembershipService } from "./services/membership.service";
import { MailModule } from "../mail/mail.module";

@Module({
  imports: [PrismaModule, PermissionsModule, DocumentModule, MailModule],
  controllers: [WorkspaceController],
  providers: [WorkspaceService, InvitationService, MembershipService,],
})
export class WorkspaceModule {}
