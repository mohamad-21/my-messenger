import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { ChatsModule } from "../chats/chats.module.js";
import { UserChat } from "../chats/entities/user-chat.entity.js";
import { GroupsModule } from "../groups/groups.module.js";
import { UsersModule } from "../users/users.module.js";
import { Message } from "./entities/message.entity.js";
import { MessagesGateway } from "./messages.gateway.js";
import { MessagesService } from "./messages.service.js";

@Module({
  imports: [
    UsersModule,
    ChatsModule,
    GroupsModule,
    TypeOrmModule.forFeature([Message, UserChat]),
  ],
  providers: [MessagesGateway, MessagesService],
})
export class MessagesModule {}
