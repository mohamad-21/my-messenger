import {
  Body,
  ClassSerializerInterceptor,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  UseGuards,
  UseInterceptors,
} from "@nestjs/common";
import { CurrentUser } from "../auth/decorators/current-user.decorator.js";
import { AuthGuard } from "../auth/guards/auth.guard.js";
import { GetMessagesQueryDto } from "../messages/dto/messages-response.dto.js";
import { User } from "../users/entities/user.entity.js";
import { ChatsService } from "./chats.service.js";

@Controller("chats")
@UseGuards(AuthGuard)
@UseInterceptors(ClassSerializerInterceptor)
export class ChatsController {
  constructor(private chatsService: ChatsService) { }

  @Get("list")
  getChatList(@CurrentUser() user: User) {
    return this.chatsService.getChatlist(user);
  }

  @Get("search")
  getChatsBySearch(@CurrentUser() user: User, @Query("q") query: string) {
    return this.chatsService.getChatsBySearch(user, query);
  }

  @Get(":id")
  getChatInfo(
    @CurrentUser() user: User,
    @Param("id") chatId: string,
    @Query("type") type: "search" | "default",
  ) {
    if (type === "search") {
      return this.chatsService.getChatBySearch(user, chatId);
    }
    return this.chatsService.getChat(user, chatId);
  }

  @Get(":id/messages")
  getChatMessages(
    @CurrentUser() user: User,
    @Param("id", ParseUUIDPipe) chatId: string,
    @Query() query: GetMessagesQueryDto,
  ) {
    return this.chatsService.getMessages(user, chatId, query);
  }

  @Get(":id/images")
  getChatSharedImages(
    @CurrentUser() user: User,
    @Param("id", ParseUUIDPipe) chatId: string,
  ) {
    return this.chatsService.getSharedImages(user, chatId);
  }

  @Get(":id/mute")
  muteChat(@CurrentUser() user: User, @Param("id") id: string) {
    return this.chatsService.changeNotification(user, id, true);
  }

  @Get(":id/unmute")
  unmuteChat(@CurrentUser() user: User, @Param("id") id: string) {
    return this.chatsService.changeNotification(user, id, false);
  }

  @Post("private")
  createPrivateChat(
    @CurrentUser() user: User,
    @Body() body: { secondUserId: string },
  ) {
    return this.chatsService.createPrivateChat(user.id, body);
  }

  @Post("saved")
  createSavedChat(@CurrentUser() user: User) {
    return this.chatsService.createSavedChat(user);
  }

  @Delete(":id")
  removeChat(@CurrentUser() user: User, @Param("id") id: string) {
    return this.chatsService.removeChat(user, id);
  }

  @Delete(":id/messages")
  clearHistory(@CurrentUser() user: User, @Param("id") id: string) {
    return this.chatsService.clearHistory(user, id);
  }
}
