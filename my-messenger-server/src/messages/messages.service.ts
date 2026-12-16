import { Injectable, Logger } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { WsException } from "@nestjs/websockets";
import { plainToInstance } from "class-transformer";
import { Repository } from "typeorm";
import { WebSocket } from "ws";
import { ChatType } from "../chats/chat.interface.js";
import { ChatsService } from "../chats/chats.service.js";
import { UserChat } from "../chats/entities/user-chat.entity.js";
import { UpdateWsInGroupDto } from "../groups/dto/group.dto.js";
import { GroupsService } from "../groups/groups.service.js";
import { throwCaughtErrorToWs } from "../lib/helpers.js";
import { AppWebSocket } from "../main.js";
import { NotifyProfilePhotoChangeDto } from "../users/dto/profile.dto.js";
import { UsersService } from "../users/users.service.js";
import { DeleteMessageDto } from "./dto/delete-message.dto.js";
import { MessageListItemDto } from "./dto/message.dto.js";
import {
  SendPrivateMessageDto,
  SendPublicMessageDto,
  SendSavedMessageDto,
} from "./dto/send-message.dto.js";
import {
  EditMessageDto,
  MarkAsReadMessageDto,
} from "./dto/update-message.dto.js";
import { UpdateTypingStatusDto } from "./dto/update-typing-status.dto.js";
import { Message } from "./entities/message.entity.js";

const SEND_WINDOW_MS = 10_000;
const MAX_SENDS_PER_WINDOW = 30;

@Injectable()
export class MessagesService {
  private readonly logger = new Logger(MessagesService.name);

  constructor(
    @InjectRepository(Message) private repo: Repository<Message>,
    @InjectRepository(UserChat) private userChatRepo: Repository<UserChat>,
    private usersService: UsersService,
    private chatsService: ChatsService,
    private groupsService: GroupsService,
  ) { }

  private clients = new Map<string, Set<AppWebSocket>>();

  private groups = new Map<string, Map<string, Set<AppWebSocket>>>();

  private sendWindows = new Map<AppWebSocket, number[]>();

  async handleSendMessageInPrivate(
    client: AppWebSocket,
    messageDto: SendPrivateMessageDto,
  ) {
    const { chatId, receiverId } = messageDto;

    try {
      this.assertSendRate(client);

      const belongsToChat = await this.chatsService.isUsersInPrivateChat(
        client.userId,
        receiverId,
        chatId,
      );

      if (!belongsToChat) {
        throw new WsException("user doesn't belong to this chat");
      }

      const savedMessage = await this.saveMessage(client.userId, messageDto);

      await this.updateUserLastMessageRead(client.userId, chatId, savedMessage);

      const message = await this.findMessageWithAuthor(savedMessage.id);

      const messageData = this.toMessageListItem(
        message,
        ChatType.PRIVATE,
        chatId,
      );
      messageData.clientMessageId = messageDto.clientMessageId ?? null;

      const messageResp = plainToInstance(MessageListItemDto, messageData, {
        excludeExtraneousValues: true,
      });


      const userSockets = this.clients.get(client.userId);
      userSockets?.forEach(socket => {
        this.send(socket, "messageSent", messageResp);
      });

      const receiver = this.clients.get(receiverId);

      let delivered = false;

      receiver?.forEach(socket => {
        delivered = this.send(socket, "newMessage", messageResp) || delivered;
      });

      if (delivered) {
        userSockets?.forEach(socket => {
          this.send(socket, "messageDelivered", {
            chatId,
            messageId: message.id,
          });
        });
      }
    } catch (err) {
      throwCaughtErrorToWs(err, "failed to send message");
    }
  }

  async handleSendMessageInSaved(
    client: AppWebSocket,
    messageDto: SendSavedMessageDto,
  ) {
    const { chatId } = messageDto;

    try {
      this.assertSendRate(client);

      const isMember = await this.chatsService.isUserInChat(
        client.userId,
        chatId,
      );
      const isSavedChat = await this.chatsService.exists(
        chatId,
        ChatType.SAVED,
      );

      if (!isMember || !isSavedChat) {
        throw new WsException("saved chat was not found");
      }

      const savedMessage = await this.saveMessage(client.userId, messageDto);

      await this.updateUserLastMessageRead(client.userId, chatId, savedMessage);

      const message = await this.findMessageWithAuthor(savedMessage.id);

      const messageData = this.toMessageListItem(
        message,
        ChatType.SAVED,
        chatId,
      );
      messageData.clientMessageId = messageDto.clientMessageId ?? null;

      const messageResp = plainToInstance(MessageListItemDto, messageData, {
        excludeExtraneousValues: true,
      });

      const userSockets = this.clients.get(client.userId);
      userSockets?.forEach(socket => {
        this.send(socket, "savedMessageSent", messageResp);
      });
    } catch (err) {
      throwCaughtErrorToWs(err, "failed to send message");
    }
  }

  async handleSendMessageInGroup(
    client: AppWebSocket,
    messageDto: SendPublicMessageDto,
  ) {
    const { chatId, groupId } = messageDto;

    try {
      this.assertSendRate(client);

      const isUserInGroup = await this.groupsService.isUserInGroupAndChat(
        client.userId,
        groupId,
        chatId,
      );

      if (!isUserInGroup) {
        throw new WsException(
          "User doesn't belong to group or group doesn't exists",
        );
      }

      const savedMessage = await this.saveMessage(client.userId, messageDto);

      await this.updateUserLastMessageRead(client.userId, chatId, savedMessage);

      const message = await this.findMessageWithAuthor(savedMessage.id);

      const messageData = this.toMessageListItem(
        message,
        ChatType.GROUP,
        chatId,
      );
      messageData.clientMessageId = messageDto.clientMessageId ?? null;

      const messageResp = plainToInstance(MessageListItemDto, messageData, {
        excludeExtraneousValues: true,
      });

      const userSockets = this.clients.get(client.userId);
      userSockets?.forEach(socket => {
        this.send(socket, "messageSent", messageResp);
      });

      const members = await this.groupsService.getTempGroupMembers(groupId);

      members?.forEach(userId => {
        if (userId === client.userId) return;

        const memberSockets = this.clients.get(userId);

        memberSockets?.forEach(socket => {
          this.send(socket, "newMessage", messageResp);
        });
      });
    } catch (err) {
      throwCaughtErrorToWs(err, "failed to send message");
    }
  }

  async updateTypingStatus(
    client: AppWebSocket,
    typingStatus: UpdateTypingStatusDto,
  ) {
    if (typingStatus.chatType === ChatType.PRIVATE) {
      if (!typingStatus.receiverId) {
        throw new WsException("receiverId required when chat is private");
      }

      const receiver = this.clients.get(typingStatus.receiverId);

      receiver?.forEach(socket => {
        this.send(socket, "updateTypingStatus", {
          ...typingStatus,
          userId: client.userId,
        });
      });
    }

    if (typingStatus.chatType === ChatType.GROUP) {
      if (!typingStatus.groupId) {
        throw new WsException("groupId required when chat is group");
      }

      const isUserInGroup = await this.groupsService.isUserInGroupAndChat(
        client.userId,
        typingStatus.groupId,
        typingStatus.chatId,
      );

      if (!isUserInGroup) {
        throw new WsException("user doesn't belong to this group");
      }

      const members = await this.groupsService.getTempGroupMembers(
        typingStatus.groupId,
      );

      members.forEach(memberId => {
        if (memberId === client.userId) return;

        const sockets = this.clients.get(memberId);

        sockets?.forEach(socket => {
          this.send(socket, "updateTypingStatus", {
            ...typingStatus,
            userId: client.userId,
          });
        });
      });
    }
  }

  async addConnection(client: AppWebSocket) {
    const id = client.userId;
    const isFirstConnection = !this.clients.has(id);

    let sockets = this.clients.get(id);

    if (!sockets) {
      sockets = new Set();
      this.clients.set(id, sockets);
    }

    sockets.add(client);

    if (isFirstConnection) {
      await this.usersService.updateConnectionStatus(id, "online");
      await this.notifyPresence(id, "online");
    }
  }

  async removeConnection(client: AppWebSocket) {
    const id = client.userId;
    const sockets = this.clients.get(id);

    this.sendWindows.delete(client);

    if (!sockets) return;

    sockets.delete(client);

    this.groups.forEach((group, groupId) => {
      const userSockets = group.get(id);

      if (!userSockets) return;

      userSockets.delete(client);

      if (userSockets.size > 0) return;

      group.delete(id);

      group.forEach(groupSockets => {
        groupSockets.forEach(socket => {
          this.send(socket, "updateGroupOnlinesCount", {
            groupId,
            onlinesCount: group.size,
          });
        });
      });

      if (group.size === 0) {
        this.groups.delete(groupId);
      }
    });

    client.close();

    if (sockets.size > 0) return;

    this.clients.delete(id);

    await this.usersService.updateConnectionStatus(id, "offline");
    await this.notifyPresence(id, "offline");
  }

  async markMessageAsRead(client: AppWebSocket, body: MarkAsReadMessageDto) {
    if (body.chatType === ChatType.PRIVATE && !body.receiverId) {
      throw new WsException("receiverId required when chat is private");
    }

    if (body.chatType === ChatType.GROUP && !body.groupId) {
      throw new WsException("groupId required when chat is group");
    }

    const message = await this.repo.findOne({
      where: {
        id: body.messageId,
        chat: {
          id: body.chatId,
          type: body.chatType,
          ...(body.chatType === ChatType.GROUP && {
            group: {
              id: body.groupId,
            },
          }),
        },
      },
    });

    if (!message) {
      throw new WsException("message was not found or chat info is invalid");
    }

    const result = (await this.userChatRepo.query(
      `
        UPDATE user_chats
           SET last_message_read_id = ?,
               last_message_read_at = (
                 SELECT created_at FROM messages WHERE id = ?
               ),
               updated_at = CURRENT_TIMESTAMP(6)
         WHERE user_id = ? AND chat_id = ?
           AND (
             last_message_read_at IS NULL
             OR last_message_read_at < (
               SELECT created_at FROM messages WHERE id = ?
             )
           )
      `,
      [
        body.messageId,
        body.messageId,
        client.userId,
        body.chatId,
        body.messageId,
      ],
    )) as { affectedRows?: number };

    const affected = result?.affectedRows ?? 0;

    if (affected === 0) {
      const exists = await this.chatsService.isUserInChat(
        client.userId,
        body.chatId,
      );

      if (!exists) {
        throw new WsException("user doesn't belong to this chat");
      }

      return;
    }

    const readResp = {
      chatId: body.chatId,
      chatType: body.chatType,
      messageId: body.messageId,
      userId: client.userId,
      readAt: message.createdAt,
    };

    if (body.chatType === ChatType.GROUP) {
      const tempGroup = this.groups.get(body.groupId!);

      tempGroup?.forEach((userSockets, userId) => {
        if (userId === client.userId) return;

        userSockets.forEach(socket => {
          this.send(socket, "newMessageRead", readResp);
        });
      });
    }

    if (body.chatType === ChatType.PRIVATE) {
      const senderSockets = this.clients.get(body.receiverId!);

      senderSockets?.forEach(socket => {
        this.send(socket, "newMessageRead", readResp);
      });
    }

    this.send(client, "messageMarkedAsRead", readResp);
  }

  async editMessage(client: AppWebSocket, editMessageDto: EditMessageDto) {
    const { chatId, messageId, groupId, text, chatType, receiverId, image } =
      editMessageDto;

    if (chatType === ChatType.PRIVATE) {
      if (!receiverId) {
        throw new WsException("ReceiverId required when chat is private");
      }

      const belongsToPrivateChat = await this.chatsService.isUsersInPrivateChat(
        client.userId,
        receiverId,
        chatId,
      );

      if (!belongsToPrivateChat) {
        throw new WsException("Users don't belong to this private chat");
      }
    }

    if (chatType === ChatType.GROUP) {
      const isUserInGroup = await this.groupsService.isUserInGroupAndChat(
        client.userId,
        groupId!,
        chatId,
      );

      if (!isUserInGroup) {
        throw new WsException(
          "User doesn't belong to group or group doesn't exist",
        );
      }
    }

    const updateFields: any = {
      text,
      isEdited: true,
    }

    if (image) {
      updateFields["imageUrl"] = image.url;
      updateFields["imageKey"] = image.key;
    }

    const update = await this.repo.update(

      {
        id: messageId,
        chat: { id: chatId },
        user: { id: client.userId },
      },
      updateFields,
    );

    if (update.affected === 0) {
      throw new WsException(
        "Message was not updated. Make sure the message and chat info is valid",
      );
    }

    const editedMessage = {
      id: messageId,
      chatId,
      userId: client.userId,
      text,
      chatType,
      image,
      updatedAt: new Date(),
    };

    if (chatType === ChatType.PRIVATE) {
      const receiverSockets = this.clients.get(receiverId!);

      receiverSockets?.forEach(socket => {
        this.send(socket, "newEditedMessage", editedMessage);
      });
    }

    if (chatType === ChatType.GROUP) {
      const groupMembers = await this.groupsService.getTempGroupMembers(
        groupId!,
      );

      groupMembers?.forEach(memberId => {
        if (memberId === client.userId) return;

        const sockets = this.clients.get(memberId);

        sockets?.forEach(socket => {
          this.send(socket, "newEditedMessage", editedMessage);
        });
      });
    }

    const senderSockets = this.clients.get(client.userId);
    senderSockets?.forEach(socket => {
      this.send(socket, "messageEdited", editedMessage);
    });
  }

  async updateClientInGroup(client: AppWebSocket, body: UpdateWsInGroupDto) {
    const { isOpened, groupId } = body;

    const isMember = await this.groupsService.isUserInGroup(
      client.userId,
      groupId,
    );

    if (!isMember) {
      throw new WsException("user doesn't belong to this group");
    }

    let group = this.groups.get(groupId);

    if (!group) {
      group = new Map();
      this.groups.set(groupId, group);
    }

    let userSockets = group.get(client.userId);

    if (!isOpened) {
      if (!userSockets) return;

      userSockets.delete(client);

      if (userSockets.size > 0) return;

      group.delete(client.userId);

      group.forEach(groupSockets => {
        groupSockets.forEach(socket => {
          this.send(socket, "updateGroupOnlinesCount", {
            groupId,
            onlinesCount: group.size,
          });
        });
      });

      if (group.size === 0) {
        this.groups.delete(groupId);
      }

      return;
    }

    if (!userSockets) {
      userSockets = new Set();
      group.set(client.userId, userSockets);

      group.forEach(groupSockets => {
        groupSockets.forEach(socket => {
          this.send(socket, "updateGroupOnlinesCount", {
            groupId,
            onlinesCount: group.size,
          });
        });
      });
    }

    userSockets.add(client);
  }

  async saveMessage(
    userId: string,
    messageDto:
      | SendPrivateMessageDto
      | SendPublicMessageDto
      | SendSavedMessageDto,
  ) {
    const { text, chatId, imageUrl, imageKey, replyToMessageId } = messageDto;

    if (!text?.trim() && !imageUrl) {
      throw new WsException("message cannot be empty");
    }

    const message = this.repo.create({
      text: text ?? "",
      imageKey: imageKey ?? null,
      imageUrl: imageUrl ?? null,
      replyTo: replyToMessageId ? { id: replyToMessageId } : null,
      user: { id: userId },
      chat: { id: chatId },
    });

    await this.repo.save(message);
    await this.chatsService.updateLastMessage(message, chatId);

    return message;
  }

  async deleteMessage(
    client: AppWebSocket,
    deleteMessageDto: DeleteMessageDto,
  ) {
    const { messageId, chatId, chatType, receiverId, groupId } =
      deleteMessageDto;

    if (chatType === ChatType.PRIVATE && !receiverId) {
      throw new WsException("receiverId required when chat is private");
    }

    if (chatType === ChatType.GROUP && !groupId) {
      throw new WsException("groupId required when chat is group");
    }

    const message = await this.repo.findOne({
      where: {
        id: messageId,
        user: { id: client.userId },
        chat: {
          id: chatId,
          type: chatType,
        },
      },
      relations: {
        chat: true,
      },
    });

    if (!message) {
      throw new WsException(
        "message was not found or doesn't belong to current user",
      );
    }

    await this.repo.delete(messageId);

    if (message.chat.lastMessageId === message.id) {
      const lastChatMessage = await this.repo.findOne({
        where: {
          chat: { id: chatId },
        },
        order: {
          createdAt: "DESC",
          id: "desc",
        },
      });

      await this.chatsService.updateLastMessage(lastChatMessage, chatId);
    }

    const payload = { messageId, chatId, chatType };

    const senderSockets = this.clients.get(client.userId);
    senderSockets?.forEach(socket => {
      this.send(socket, "messageDeleted", payload);
    });

    if (chatType === ChatType.PRIVATE) {
      const receiverSockets = this.clients.get(receiverId!);

      receiverSockets?.forEach(socket => {
        this.send(socket, "messageDeleted", payload);
      });
    }

    if (chatType === ChatType.GROUP) {
      const members = await this.groupsService.getTempGroupMembers(groupId!);

      members?.forEach(memberId => {
        if (memberId === client.userId) return;

        this.clients.get(memberId)?.forEach(socket => {
          this.send(socket, "messageDeleted", payload);
        });
      });
    }
  }

  async updateUserLastMessageRead(
    userId: string,
    chatId: string,
    message: Message,
  ) {
    return this.chatsService.updateUserLastRead(userId, chatId, message);
  }

  async notifyProfilePhotoChange(
    client: AppWebSocket,
    body: NotifyProfilePhotoChangeDto,
  ) {
    const relatedUserIds = await this.chatsService.getRelatedUserIds(
      client.userId,
    );

    relatedUserIds.forEach(memberId => {
      this.clients.get(memberId)?.forEach(socket => {
        this.send(socket, "profileChanged", {
          userId: client.userId,
          imageUrl: body.imageUrl,
          imageKey: body.imageKey,
        });
      });
    });

    this.send(client, "profileChangeNotified", body);
  }

  send(client: AppWebSocket, event: string, data: Record<string, any>) {
    if (!client || client.readyState !== WebSocket.OPEN) return false;

    try {
      client.send(JSON.stringify({ event, data }));
      return true;
    } catch (err) {
      this.logger.warn(
        `Failed to send "${event}" to user ${client.userId}: ${(err as Error).message
        }`,
      );
      return false;
    }
  }

  sendError(client: AppWebSocket, err: unknown) {
    const message =
      err instanceof WsException
        ? err.getError()
        : err instanceof Error
          ? err.message
          : "Something went wrong";

    this.logger.warn(`WS error for user ${client.userId}: ${String(message)}`);

    this.send(client, "error", {
      message: typeof message === "string" ? message : "Something went wrong",
    });
  }

  private async notifyPresence(userId: string, status: "online" | "offline") {
    const relatedUserIds = await this.chatsService.getRelatedUserIds(userId);

    relatedUserIds.forEach(relatedId => {
      this.clients.get(relatedId)?.forEach(socket => {
        this.send(socket, "presenceUpdated", {
          userId,
          status,
          lastSeenAt: status === "offline" ? new Date() : null,
        });
      });
    });
  }

  private assertSendRate(client: AppWebSocket) {
    const now = Date.now();
    const window = (this.sendWindows.get(client) ?? []).filter(
      timestamp => now - timestamp < SEND_WINDOW_MS,
    );

    if (window.length >= MAX_SENDS_PER_WINDOW) {
      throw new WsException("Too many messages, slow down a bit");
    }

    window.push(now);
    this.sendWindows.set(client, window);
  }

  private async findMessageWithAuthor(id: string) {
    const message = await this.repo.findOne({
      where: { id },
      relations: {
        user: {
          profile: {
            images: true,
          },
        },
        replyTo: true
      },
      order: {
        user: {
          profile: {
            images: {
              createdAt: "DESC",
            },
          },
        },
      },
    });

    if (!message) {
      throw new WsException("message was not found");
    }

    return message;
  }

  private toMessageListItem(
    message: Message,
    chatType: ChatType,
    chatId: string,
  ): MessageListItemDto {
    const { profile } = message.user;

    return {
      id: message.id,
      chatId,
      user: {
        id: message.user.id,
        firstname: profile.firstname,
        lastname: profile.lastname,
        image: profile.images.length
          ? {
            url: profile.images[0].imageUrl,
            key: profile.images[0].imageKey,
          }
          : null,
      },
      text: message.text,
      imageUrl: message.imageUrl,
      imageKey: message.imageKey,
      replyTo: message.replyTo?.id ?? null,
      chatType,
      isEdited: message.isEdited,
      createdAt: message.createdAt,
      updatedAt: message.updatedAt,
      clientMessageId: null as string | null,
    };
  }
}
