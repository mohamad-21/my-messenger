import { Module } from "@nestjs/common";
import { UsersController } from "./users.controller.js";
import { TypeOrmModule } from "@nestjs/typeorm";
import { User } from "./entities/user.entity.js";
import { UsersService } from "./users.service.js";
import { Profile } from "./entities/profile.entity.js";
import { ProfileImage } from "./entities/profile-image.entity.js";
import { ChatsModule } from "../chats/chats.module.js";

@Module({
  imports: [TypeOrmModule.forFeature([User, Profile, ProfileImage]), ChatsModule],
  controllers: [UsersController],
  providers: [UsersService],
  exports: [UsersService],
})
export class UsersModule { }
