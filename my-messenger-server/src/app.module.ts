import { Module } from "@nestjs/common";
import { ConfigModule, ConfigService } from "@nestjs/config";
import { TypeOrmModule } from "@nestjs/typeorm";
import { AuthModule } from "./auth/auth.module.js";
import { ChatsModule } from "./chats/chats.module.js";
import { Chat } from "./chats/entities/chat.entity.js";
import { PrivateChat } from "./chats/entities/private-chat.entity.js";
import { UserChat } from "./chats/entities/user-chat.entity.js";
import { GroupImage } from "./groups/entities/group-image.entity.js";
import { GroupMemebr } from "./groups/entities/group-member.entity.js";
import { Group } from "./groups/entities/group.entity.js";
import { GroupsModule } from "./groups/groups.module.js";
import { Message } from "./messages/entities/message.entity.js";
import { MessagesModule } from "./messages/messages.module.js";
import { ProfileImage } from "./users/entities/profile-image.entity.js";
import { Profile } from "./users/entities/profile.entity.js";
import { User } from "./users/entities/user.entity.js";
import { UsersModule } from "./users/users.module.js";
import { EmailVerification } from "./users/entities/emai-verification.entity.js";
import { MailModule } from "./mail/mail.module.js";
import { SavedChat } from "./chats/entities/saved-chat.entity.js";

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ".env",
    }),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        type: "mysql",
        host: config.get("DB_HOST"),
        username: config.get("DB_USER"),
        password: config.get("DB_PASSWORD"),
        port: config.get<number>("DB_PORT"),
        database: config.get("DB_NAME"),
        entities: [
          User,
          Profile,
          ProfileImage,
          Message,
          Chat,
          Group,
          GroupImage,
          GroupMemebr,
          PrivateChat,
          UserChat,
          EmailVerification,
          SavedChat,
        ],
        synchronize: config.get("NODE_ENV", "development") !== "production",
      }),
    }),
    AuthModule,
    UsersModule,
    MessagesModule,
    ChatsModule,
    GroupsModule,
    MailModule,
  ],
})
export class AppModule {}
