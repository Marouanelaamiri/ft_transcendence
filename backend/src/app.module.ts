import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { ServeStaticModule } from "@nestjs/serve-static";

import { DocumentModule } from "./modules/documents/document.module";
import { WorkspaceModule } from "./modules/workspace/workspace.module";
import { AuthModule } from "./modules/auth/auth.module";
import { UsersModule } from "./modules/users/users.module";
import { ActivityModule } from "./modules/activity/activity.module";
import { FriendsModule } from "./modules/friends/friends.module";
import { NotificationsModule } from "./modules/notifications/notifications.module";
import { ChatModule } from "./modules/chat/chat.module";
import { AdminModule } from "./modules/admin/admin.module";
import { join } from "path";

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    // ServeStaticModule is a NestJS module that handles static file serving.
    // forRoot() configures the module with the options you provide.
    // It registers the static-file serving functionality in your application.
    ServeStaticModule.forRoot({
      // process.cwd()	Current working directory of the backend process
      // join()	Builds a proper path for the operating system
      rootPath: join(process.cwd(), "uploads", "avatars"), // Physical directory where the avatar files exist
      serveRoot: "/uploads/avatars", // serveRoot	URL prefix used to access the files
    }),
    DocumentModule,
    WorkspaceModule,
    AuthModule,
    UsersModule,
    ActivityModule,
    FriendsModule,
    NotificationsModule,
    ChatModule,
    AdminModule,
  ],
  controllers: [],
  providers: [],
})
export class AppModule {}
