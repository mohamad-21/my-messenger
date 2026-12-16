import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { ChatsController } from "./chats.controller.js";
import { ChatsService } from "./chats.service.js";
import { Chat } from "./entities/chat.entity.js";
import { PrivateChat } from "./entities/private-chat.entity.js";
import { UserChat } from "./entities/user-chat.entity.js";
import { GroupMemebr } from "../groups/entities/group-member.entity.js";
import { Message } from "../messages/entities/message.entity.js";
import { User } from "../users/entities/user.entity.js";
import { SavedChat } from "./entities/saved-chat.entity.js";

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Chat,
      PrivateChat,
      UserChat,
      GroupMemebr,
      Message,
      User,
      SavedChat,
    ]),
  ],
  controllers: [ChatsController],
  providers: [ChatsService],
  exports: [ChatsService],
})
export class ChatsModule {}
