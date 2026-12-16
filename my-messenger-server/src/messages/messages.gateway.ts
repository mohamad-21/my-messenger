import { Logger, UseGuards, type OnApplicationShutdown } from "@nestjs/common";
import {
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  OnGatewayDisconnect,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from "@nestjs/websockets";
import { type Server } from "ws";
import { WsGuard } from "../auth/guards/ws.guard.js";
import { UpdateWsInGroupDto } from "../groups/dto/group.dto.js";
import { type AppWebSocket } from "../main.js";
import { NotifyProfilePhotoChangeDto } from "../users/dto/profile.dto.js";
import { DeleteMessageDto } from "./dto/delete-message.dto.js";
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
import { MessagesService } from "./messages.service.js";

const HEARTBEAT_INTERVAL_MS = 30_000;

@WebSocketGateway()
@UseGuards(WsGuard)
export class MessagesGateway
  implements OnGatewayConnection, OnGatewayDisconnect, OnApplicationShutdown {
  private readonly logger = new Logger(MessagesGateway.name);
  private heartbeat?: NodeJS.Timeout;

  constructor(private readonly messagesService: MessagesService) { }

  @WebSocketServer() server: Server;

  afterInit() {
    this.heartbeat = setInterval(() => {
      this.server.clients.forEach(rawClient => {
        const client = rawClient as AppWebSocket;

        if (client.isAlive === false) {
          client.terminate();
          return;
        }

        client.isAlive = false;
        client.ping();
      });
    }, HEARTBEAT_INTERVAL_MS);

    this.heartbeat.unref?.();
  }

  onApplicationShutdown() {
    if (this.heartbeat) clearInterval(this.heartbeat);
  }

  async handleConnection(client: AppWebSocket) {
    if (!client.userId) return;

    client.on("pong", () => {
      client.isAlive = true;
    });

    client.on("error", err => {
      this.logger.warn(`Socket error for user ${client.userId}: ${err.message}`);
    });

    await this.messagesService.addConnection(client);
  }

  async handleDisconnect(client: AppWebSocket) {
    if (!client.userId) return;

    await this.messagesService.removeConnection(client);
  }

  @SubscribeMessage("sendSavedMessage")
  createSavedMessage(
    @MessageBody() body: SendSavedMessageDto,
    @ConnectedSocket() client: AppWebSocket,
  ) {
    return this.run(client, () =>
      this.messagesService.handleSendMessageInSaved(client, body),
    );
  }

  @SubscribeMessage("sendPrivateMessage")
  createPrivateMessage(
    @MessageBody() body: SendPrivateMessageDto,
    @ConnectedSocket() client: AppWebSocket,
  ) {
    return this.run(client, () =>
      this.messagesService.handleSendMessageInPrivate(client, body),
    );
  }

  @SubscribeMessage("sendGroupMessage")
  createGroupMessage(
    @MessageBody() body: SendPublicMessageDto,
    @ConnectedSocket() client: AppWebSocket,
  ) {
    return this.run(client, () =>
      this.messagesService.handleSendMessageInGroup(client, body),
    );
  }

  @SubscribeMessage("updateTypingStatus")
  updateTypingStatus(
    @MessageBody() body: UpdateTypingStatusDto,
    @ConnectedSocket() client: AppWebSocket,
  ) {
    return this.run(client, () =>
      this.messagesService.updateTypingStatus(client, body),
    );
  }

  @SubscribeMessage("markAsRead")
  markMessageASRead(
    @MessageBody() body: MarkAsReadMessageDto,
    @ConnectedSocket() client: AppWebSocket,
  ) {
    return this.run(client, () =>
      this.messagesService.markMessageAsRead(client, body),
    );
  }

  @SubscribeMessage("updateGroupOnlinesCount")
  notifyOpenedGroup(
    @MessageBody() body: UpdateWsInGroupDto,
    @ConnectedSocket() client: AppWebSocket,
  ) {
    return this.run(client, () =>
      this.messagesService.updateClientInGroup(client, body),
    );
  }

  @SubscribeMessage("editMessage")
  editMessage(
    @MessageBody() body: EditMessageDto,
    @ConnectedSocket() client: AppWebSocket,
  ) {
    return this.run(client, () =>
      this.messagesService.editMessage(client, body),
    );
  }

  @SubscribeMessage("deleteMessage")
  deleteMessage(
    @MessageBody() body: DeleteMessageDto,
    @ConnectedSocket() client: AppWebSocket,
  ) {
    return this.run(client, () =>
      this.messagesService.deleteMessage(client, body),
    );
  }

  @SubscribeMessage("notifyProfilePhotoChange")
  notifyProfilePhotoChange(
    @MessageBody() body: NotifyProfilePhotoChangeDto,
    @ConnectedSocket() client: AppWebSocket,
  ) {
    return this.run(client, () =>
      this.messagesService.notifyProfilePhotoChange(client, body),
    );
  }

  private async run(client: AppWebSocket, action: () => Promise<unknown>) {
    try {
      await action();
    } catch (err) {
      this.messagesService.sendError(client, err);
    }
  }
}
