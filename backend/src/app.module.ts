import { Module } from "@nestjs/common";
import { DocumentModule } from "./modules/documents/document.module";
import { WorkspaceModule } from "./modules/workspace/workspace.module";
import { AuthModule } from "./modules/auth/auth.module";
import { ConfigModule } from "@nestjs/config";
import { UsersModule } from "./modules/users/users.module";
import { ActivityModule } from "./modules/activity/activity.module";
import { FriendsModule } from './modules/friends/friends.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    DocumentModule,
    WorkspaceModule,
    AuthModule,
    UsersModule,
    ActivityModule,
    FriendsModule,
  ],
  controllers: [],
  providers: [],
})
export class AppModule {}
