import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { Group } from "./entities/group.entity.js";
import { GroupMemebr } from "./entities/group-member.entity.js";
import { GroupImage } from "./entities/group-image.entity.js";
import { ChatsModule } from "../chats/chats.module.js";
import { GroupsService } from "./groups.service.js";
import { UserChat } from "../chats/entities/user-chat.entity.js";
import { Chat } from "../chats/entities/chat.entity.js";
import { GroupsController } from "./groups.controller.js";

@Module({
  imports: [
    TypeOrmModule.forFeature([Group, GroupImage, GroupMemebr, UserChat, Chat]),
  ],
  controllers: [GroupsController],
  providers: [GroupsService],
  exports: [GroupsService],
})
export class GroupsModule {}
