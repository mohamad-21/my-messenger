import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { plainToInstance } from "class-transformer";
import { DataSource, In, IsNull, LessThan, Like, Not, Repository } from "typeorm";
import { Group } from "../groups/entities/group.entity.js";
import { GroupMemebr } from "../groups/entities/group-member.entity.js";
import { fullName } from "../lib/helpers.js";
import { MessageListItemDto } from "../messages/dto/message.dto.js";
import { GetMessagesQueryDto } from "../messages/dto/messages-response.dto.js";
import { Message } from "../messages/entities/message.entity.js";
import { User } from "../users/entities/user.entity.js";
import { ChatType } from "./chat.interface.js";
import { ChatListItemDto, SearchChatListDto } from "./dto/chat-list.dto.js";
import { GroupChatDto } from "./dto/group-chat.dto.js";
import { PrivateChatDto } from "./dto/private-chat.dto.js";
import { Chat } from "./entities/chat.entity.js";
import { PrivateChat } from "./entities/private-chat.entity.js";
import { UserChat } from "./entities/user-chat.entity.js";
import { SavedChatDto, SearchChatDto } from "./dto/chat.dto.js";
import { SavedChat } from "./entities/saved-chat.entity.js";

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const SEARCH_LIMIT = 20;

@Injectable()
export class ChatsService {
  constructor(
    @InjectRepository(Chat) private repo: Repository<Chat>,
    @InjectRepository(PrivateChat) private privateRepo: Repository<PrivateChat>,
    @InjectRepository(UserChat) private userChatRepo: Repository<UserChat>,
    @InjectRepository(GroupMemebr) private memberRepo: Repository<GroupMemebr>,
    @InjectRepository(Message) private messageRepo: Repository<Message>,
    @InjectRepository(SavedChat) private savedChatRepo: Repository<SavedChat>,
    @InjectRepository(User) private userRepo: Repository<User>,
    private readonly dataSource: DataSource,
  ) { }

  async getChatlist(user: User) {
    const userChats = await this.userChatRepo.find({
      where: {
        userId: user.id,
      },
      relations: {
        chat: {
          lastMessage: {
            user: {
              profile: {
                images: true,
              },
            },
          },
          privateChat: {
            userA: {
              profile: {
                images: true,
              },
            },
            userB: {
              profile: {
                images: true,
              },
            },
          },
          group: {
            images: true,
          },
          savedChat: {
            user: {
              profile: {
                images: true,
              },
            },
          },
        },
      },
      order: {
        chat: {
          lastMessageAt: "DESC",
          createdAt: "DESC",
          privateChat: {
            userA: {
              profile: {
                images: {
                  createdAt: "DESC",
                },
              },
            },
            userB: {
              profile: {
                images: {
                  createdAt: "DESC",
                },
              },
            },
          },
          savedChat: {
            user: {
              profile: {
                images: {
                  createdAt: "DESC",
                },
              },
            },
          },
        },
      },
    });

    const unreadQuery = this.messageRepo
      .createQueryBuilder("message")
      .innerJoin(
        UserChat,
        "userChat",
        `
        userChat.chat_id = message.chat_id
        AND userChat.user_id = :userId
      `,
        {
          userId: user.id,
        },
      )
      .select("message.chat_id", "chatId")
      .addSelect("COUNT(message.id)", "unreadCount")
      .where("message.user_id != :userId", {
        userId: user.id,
      })
      .andWhere(
        `(userChat.last_message_read_at IS NULL
          OR message.created_at > userChat.last_message_read_at)`,
      )
      .groupBy("message.chat_id");

    const unreadRows = await unreadQuery.getRawMany<{
      chatId: string;
      unreadCount: string;
    }>();

    const unreadMap = new Map(
      unreadRows.map(row => [row.chatId, Number(row.unreadCount)]),
    );

    return userChats.map(userChat =>
      this.toChatListItem(
        userChat.chat,
        user,
        unreadMap.get(userChat.chat.id) ?? 0,
        userChat.isMuted
      ),
    );
  }

  async createSavedChat(user: User) {
    return this.dataSource.transaction(async manager => {
      const savedChatRepo = manager.getRepository(SavedChat);
      const chatRepo = manager.getRepository(Chat);
      const userChatRepo = manager.getRepository(UserChat);

      const existingSavedChat = await savedChatRepo.findOne({
        where: { userId: user.id },
        relations: {
          chat: true,
        },
      });

      if (existingSavedChat) {
        await this.ensureUserChat(user.id, existingSavedChat.chatId);
        return existingSavedChat.chat;
      }

      const chat = await chatRepo.save(
        chatRepo.create({
          type: ChatType.SAVED,
        }),
      );

      await savedChatRepo.save(
        savedChatRepo.create({
          userId: user.id,
          chatId: chat.id,
        }),
      );

      await userChatRepo.save(
        userChatRepo.create({
          userId: user.id,
          chatId: chat.id,
        }),
      );

      return chat;
    });
  }

  async getChatsBySearch(
    user: User,
    searchTerm: string,
  ): Promise<SearchChatListDto[]> {
    const term = searchTerm?.trim();

    if (!term) return [];

    const pattern = this.likePattern(term);

    const users = await this.userRepo.find({
      where: [
        {
          id: Not(user.id),
          profile: {
            firstname: Like(pattern),
          },
        },
        {
          id: Not(user.id),
          profile: {
            lastname: Like(pattern),
          },
        },
        {
          id: Not(user.id),
          username: Like(pattern),
        },
      ],
      relations: {
        profile: {
          images: true,
        },
      },
      order: {
        profile: {
          images: {
            createdAt: "DESC",
          },
        },
      },
      take: SEARCH_LIMIT,
    });

    const groups = await this.repo.find({
      where: [
        {
          type: ChatType.GROUP,
          group: {
            title: Like(pattern),
          },
        },
        {
          type: ChatType.GROUP,
          group: {
            link: Like(pattern),
          },
        },
      ],
      relations: {
        group: {
          images: true,
        },
      },
      take: SEARCH_LIMIT,
    });

    const foundedChats: SearchChatListDto[] = [];

    users.forEach(user => {
      foundedChats.push({
        link: user.username ? `@${user.username}` : user.id,
        title: fullName(user.profile.firstname, user.profile.lastname),
        type: ChatType.PRIVATE,
        username: user.username,
        image: this.mapImage(user.profile.images),
      });
    });

    groups.forEach(({ group, id }) => {
      if (!group) return;

      foundedChats.push({
        link: id,
        title: group.title,
        type: ChatType.GROUP,
        username: null,
        image: this.mapImage(group.images),
      });
    });

    return foundedChats;
  }

  private toChatListItem(
    chat: Chat,
    currentUser: User,
    unreadCount: number,
    isMuted: boolean
  ): ChatListItemDto {
    if (chat.type === ChatType.PRIVATE) {
      const { userA, userB, userAId } = chat.privateChat;

      const secondUser = userAId === currentUser.id ? userB : userA;

      return {
        id: chat.id,
        type: ChatType.PRIVATE,
        link: secondUser.username ? `@${secondUser.username}` : secondUser.id,
        title: fullName(
          secondUser.profile.firstname,
          secondUser.profile.lastname,
        ),
        image: this.mapImage(secondUser.profile.images),
        isOnline: secondUser.profile.isOnline,
        lastMessage: this.mapLastMessage(chat.lastMessage),
        lastMessageAt: chat.lastMessageAt,
        isMuted,
        unreadCount,
      };
    }

    if (chat.type === ChatType.SAVED) {
      return {
        id: chat.id,
        type: ChatType.SAVED,
        link: currentUser.username
          ? `@${currentUser.username}`
          : currentUser.id,
        title: "Saved Messages",
        image: this.mapImage(chat.savedChat.user.profile.images),
        lastMessage: this.mapLastMessage(chat.lastMessage),
        lastMessageAt: chat.lastMessageAt,
        isMuted,
        unreadCount,
      };
    }

    return {
      id: chat.id,
      type: ChatType.GROUP,
      link: chat.group.link ? `@${chat.group.link}` : chat.group.id,
      title: chat.group.title,
      image: this.mapImage(chat.group.images),
      isMuted,
      lastMessage: this.mapLastMessage(chat.lastMessage),
      lastMessageAt: chat.lastMessageAt,
      unreadCount,
    };
  }

  private mapImage(images: { imageUrl: string; imageKey: string }[]) {
    if (!images?.length) return null;

    return {
      url: images[0].imageUrl,
      key: images[0].imageKey,
    };
  }

  private mapLastMessage(
    message: Chat["lastMessage"],
  ): ChatListItemDto["lastMessage"] {
    if (!message) return null;

    return {
      id: message.id,
      text: message.text,

      imageUrl: message.imageUrl,
      imageKey: message.imageKey,

      user: {
        id: message.user.id,
        firstname: message.user.profile.firstname,
        lastname: message.user.profile.lastname,
      },

      createdAt: message.createdAt,
      updatedAt: message.updatedAt,
    };
  }

  async createPrivateChat(
    currentUserId: string,
    body: { secondUserId: string },
  ) {
    const { secondUserId } = body;

    if (!secondUserId || !UUID_RE.test(secondUserId)) {
      throw new BadRequestException("secondUserId is invalid");
    }

    if (currentUserId === secondUserId) {
      throw new BadRequestException("You can't create a chat with yourself");
    }

    const secondUserExists = await this.userRepo.existsBy({
      id: secondUserId,
    });

    if (!secondUserExists) {
      throw new NotFoundException("User was not found");
    }

    const [userAId, userBId] = [currentUserId, secondUserId].sort();

    const existingPrivateChat = await this.privateRepo.findOne({
      where: [
        { userAId, userBId },
        { userAId: userBId, userBId: userAId },
      ],
      relations: {
        chat: true,
      },
    });

    if (existingPrivateChat) {
      await this.ensureUserChat(currentUserId, existingPrivateChat.chat.id);
      await this.ensureUserChat(secondUserId, existingPrivateChat.chat.id);

      return existingPrivateChat.chat;
    }

    const chat = this.repo.create({
      type: ChatType.PRIVATE,
    });

    await this.repo.save(chat);

    const privateChat = this.privateRepo.create({
      userAId,
      userBId,
      chat: {
        id: chat.id,
      },
    });

    await this.privateRepo.save(privateChat);

    await this.userChatRepo.save([
      this.userChatRepo.create({
        userId: currentUserId,
        chatId: chat.id,
      }),
      this.userChatRepo.create({
        userId: secondUserId,
        chatId: chat.id,
      }),
    ]);

    return chat;
  }

  async createChat(type: ChatType) {
    const chat = this.repo.create({ type });
    return this.repo.save(chat);
  }

  async getMessages(user: User, chatId: string, query: GetMessagesQueryDto) {
    const { limit, beforeCreatedAt, beforeId } = query;

    const { id: userId } = user;

    const isMember = await this.userChatRepo.exists({
      where: {
        userId,
        chatId,
      },
    });

    if (!isMember) {
      throw new NotFoundException(
        "Chat was not found or current user doesn't belong to it",
      );
    }

    const rows = await this.messageRepo.find({
      where:
        beforeCreatedAt && beforeId
          ? [
            {
              chat: { id: chatId },
              createdAt: LessThan(beforeCreatedAt),
            },
            {
              chat: { id: chatId },
              createdAt: beforeCreatedAt,
              id: LessThan(beforeId),
            },
          ]
          : {
            chat: { id: chatId },
          },

      relations: {
        user: {
          profile: {
            images: true,
          },
        },
        chat: true,
        replyTo: true
      },

      order: {
        createdAt: "DESC",
        id: "DESC",
        user: {
          profile: {
            images: {
              createdAt: "DESC",
            },
          },
        },
      },

      take: limit + 1,
    });

    const hasMore = rows.length > limit;

    if (hasMore) {
      rows.pop();
    }

    const messages = rows.reverse();


    const messagesDto = messages.map(message =>
      plainToInstance(
        MessageListItemDto,
        {
          id: message.id,
          chatId,
          user: {
            id: message.user.id,
            firstname: message.user.profile.firstname,
            lastname: message.user.profile.lastname,
            image: message.user.profile.images.length
              ? {
                url: message.user.profile.images[0].imageUrl,
                key: message.user.profile.images[0].imageKey,
              }
              : null,
          },
          text: message.text,
          imageUrl: message.imageUrl,
          imageKey: message.imageKey,
          replyTo: message.replyTo?.id ?? null,
          clientMessageId: null,
          isEdited: message.isEdited,
          createdAt: message.createdAt,
          updatedAt: message.updatedAt,
        },
        {
          excludeExtraneousValues: true,
        },
      ),
    );

    const oldestMessage = messages[0];

    return {
      messages: messagesDto,
      nextCursor:
        hasMore && oldestMessage
          ? {
            createdAt: oldestMessage.createdAt,
            id: oldestMessage.id,
          }
          : null,
    };
  }

  async getSharedImages(user: User, chatId: string) {
    const isMember = await this.isUserInChat(user.id, chatId);

    if (!isMember) {
      throw new ForbiddenException("You are not a member of this chat");
    }

    const images = await this.messageRepo.find({
      where: {
        imageKey: Not(IsNull()),
        chat: { id: chatId }
      },
      select: {
        imageKey: true,
        imageUrl: true,
      }
    })

    return images;
  }

  async getChat(user: User, chatId: string) {
    const isUuid = UUID_RE.test(chatId);

    if (isUuid) {
      const memberChat = await this.getChatForMember(user, chatId);

      if (memberChat) return memberChat;
    }

    if (chatId.startsWith("@")) {
      const handle = chatId.slice(1);

      if (
        user.username &&
        user.username.toLowerCase() === handle.toLowerCase()
      ) {
        const savedChat = await this.savedChatRepo.findOne({
          where: { userId: user.id },
          relations: { chat: true },
        });

        if (savedChat) {
          const memberChat = await this.getChatForMember(
            user,
            savedChat.chatId,
          );

          if (memberChat) return memberChat;
        }
      }

      const groupChat = await this.findGroupChatByLink(handle);

      if (groupChat?.group) {
        return this.getGroupChatOrPreview(user, groupChat);
      }

      const targetUser = await this.findUserByUsername(handle);

      if (targetUser) {
        return this.getPrivateChatOrPreview(user, targetUser);
      }
    }

    if (isUuid) {
      const targetUser = await this.userRepo.findOne({
        where: { id: chatId },
        relations: {
          profile: {
            images: true,
          },
        },
        order: {
          profile: {
            images: {
              createdAt: "DESC",
            },
          },
        },
      });

      if (targetUser && targetUser.id !== user.id) {
        return this.getPrivateChatOrPreview(user, targetUser);
      }

      if (targetUser && targetUser.id === user.id) {
        return this.getSavedChat(user);
      }
      const groupChat = await this.findGroupChat(chatId);

      if (groupChat?.group) {
        return this.getGroupChatOrPreview(user, groupChat);
      }
    }

    throw new NotFoundException("chat was not found");
  }

  async getChatBySearch(user: User, chatId: string) {
    const isUuid = UUID_RE.test(chatId);

    if (isUuid) {
      const userChat = await this.userChatRepo.findOne({
        where: { userId: user.id, chatId },
        relations: { chat: true },
      });

      if (userChat) {
        const result = await this.toSearchChatDtoFromChat(
          user,
          userChat.chat,
          true,
        );

        if (result) return result;
      }
    }

    if (chatId.startsWith("@")) {
      const handle = chatId.slice(1);

      const groupChat = await this.findGroupChatByLink(handle);

      if (groupChat?.group) {
        const alreadyCreated = await this.isUserInChat(user.id, groupChat.id);

        return this.toSearchChatDtoFromGroup(groupChat.group, alreadyCreated);
      }

      const targetUser = await this.findUserByUsername(handle);

      if (targetUser && targetUser.id !== user.id) {
        const alreadyCreated = await this.privateChatExists(
          user.id,
          targetUser.id,
        );

        return this.toSearchChatDtoFromUser(targetUser, alreadyCreated);
      }
    }

    if (isUuid) {
      const targetUser = await this.userRepo.findOne({
        where: { id: chatId },
        relations: {
          profile: {
            images: true,
          },
        },
        order: {
          profile: {
            images: {
              createdAt: "DESC",
            },
          },
        },
      });

      if (targetUser && targetUser.id !== user.id) {
        const alreadyCreated = await this.privateChatExists(
          user.id,
          targetUser.id,
        );

        return this.toSearchChatDtoFromUser(targetUser, alreadyCreated);
      }

      const groupChat = await this.findGroupChat(chatId);

      if (groupChat?.group) {
        const alreadyCreated = await this.isUserInChat(user.id, groupChat.id);

        return this.toSearchChatDtoFromGroup(groupChat.group, alreadyCreated);
      }
    }

    throw new NotFoundException("chat was not found");
  }

  private async getChatForMember(user: User, chatId: string): Promise<PrivateChatDto | GroupChatDto | SavedChatDto | null> {
    const userChat = await this.userChatRepo.findOne({
      where: { userId: user.id, chatId },
      relations: {
        chat: {
          privateChat: {
            userA: {
              profile: {
                images: true,
              },
            },
            userB: {
              profile: {
                images: true,
              },
            },
          },
          group: {
            images: true,
          },
          savedChat: true
        },
      },
      order: {
        chat: {
          privateChat: {
            userA: {
              profile: {
                images: {
                  createdAt: "DESC",
                },
              },
            },
            userB: {
              profile: {
                images: {
                  createdAt: "DESC",
                },
              },
            },
          },
        },
      },
    });

    if (!userChat) return null;

    const { chat } = userChat;

    if (chat.type === ChatType.PRIVATE && chat.privateChat) {
      const { userA, userB, userAId } = chat.privateChat;

      const chatUser = userAId === user.id ? userB : userA;

      const chatUserInfo = await this.userChatRepo.findOne({
        where: { userId: chatUser.id, chatId: chat.id },
        select: {
          lastMessageReadId: true,
          lastReadAt: true
        }
      })

      const chatRes: PrivateChatDto = {
        chat,
        user: {
          ...chatUser,
          ...chatUserInfo!
        },
        lastMessageReadId: userChat.lastMessageReadId,
        lastReadAt: userChat.lastReadAt,
      }

      return plainToInstance(
        PrivateChatDto, chatRes,
        {
          excludeExtraneousValues: true,
        },
      );
    }

    if (chat.type === ChatType.SAVED) {
      return plainToInstance(
        SavedChatDto,
        {
          chat,
          lastMessageReadId: userChat.lastMessageReadId,
          lastReadAt: userChat.lastReadAt,
        },
        {
          excludeExtraneousValues: true,
        },
      );
    }

    if (chat.type === ChatType.GROUP && chat.group) {
      const membersCount = await this.memberRepo.count({
        where: { groupId: chat.group.id },
      });

      return plainToInstance(
        GroupChatDto,
        {
          chat,
          group: {
            ...chat.group,
            images: chat.group.images,
            membersCount,
          },
          lastMessageReadId: userChat.lastMessageReadId,
          lastReadAt: userChat.lastReadAt,
          joinedAt: userChat.createdAt,
        },
        {
          excludeExtraneousValues: true,
        },
      );
    }

    return null;
  }

  private async getPrivateChatOrPreview(user: User, targetUser: User) {
    const privateChat = await this.privateRepo.findOne({
      where: [
        { userAId: user.id, userBId: targetUser.id },
        { userAId: targetUser.id, userBId: user.id },
      ],
      relations: {
        chat: true,
      },
    });

    if (privateChat) {
      const userChat = await this.getChatForMember(user, privateChat.chat.id);

      if (userChat) return userChat;
    }

    return plainToInstance(
      PrivateChatDto,
      {
        chat: this.emptyChat(ChatType.PRIVATE),
        user: targetUser,
        lastMessageReadId: null,
        lastReadAt: null,
      },
      {
        excludeExtraneousValues: true,
      },
    );
  }

  private async getSavedChat(user: User) {
    const chat = await this.repo.findOne({
      where: {
        savedChat: {
          userId: user.id
        }
      },
      relations: {
        savedChat: true
      },
    });

    if (!chat) {
      throw new NotFoundException("saved chat was not found");
    }

    const savedChat: SavedChatDto = {
      chat: {
        ...chat
      },
      lastMessageReadId: null,
      lastReadAt: null,
    }

    return plainToInstance(
      SavedChatDto, savedChat,
      {
        excludeExtraneousValues: true,
      },
    );
  }

  private async getGroupChatOrPreview(user: User, chat: Chat) {
    const group = chat.group;

    const memberChat = await this.getChatForMember(user, chat.id);

    if (memberChat) return memberChat;

    const membersCount = await this.memberRepo.count({
      where: { groupId: group.id },
    });

    return plainToInstance(
      GroupChatDto,
      {
        chat: this.emptyChat(ChatType.GROUP),
        group: {
          ...group,
          images: group.images,
          membersCount,
        },
        lastMessageReadId: null,
        lastReadAt: null,
        joinedAt: null,
      },
      {
        excludeExtraneousValues: true,
      },
    );
  }

  private emptyChat(type: ChatType) {
    return {
      id: null,
      type,
      lastMessageId: null,
      lastMessageAt: null,
      createdAt: null,
      updatedAt: null,
    };
  }

  private findGroupChat(id: string) {
    return this.repo.findOne({
      where: [
        { id, type: ChatType.GROUP },
        { type: ChatType.GROUP, group: { id } },
      ],
      relations: {
        group: {
          images: true,
        },
      },
    });
  }

  private findGroupChatByLink(link: string) {
    return this.repo.findOne({
      where: {
        type: ChatType.GROUP,
        group: { link },
      },
      relations: {
        group: {
          images: true,
        },
      },
    });
  }

  private findUserByUsername(username: string) {
    return this.userRepo.findOne({
      where: { username },
      relations: {
        profile: {
          images: true,
        },
      },
      order: {
        profile: {
          images: {
            createdAt: "DESC",
          },
        },
      },
    });
  }

  private async privateChatExists(userAId: string, userBId: string) {
    const [a, b] = [userAId, userBId].sort();

    return this.privateRepo.exists({
      where: [
        { userAId: a, userBId: b },
        { userAId: b, userBId: a },
      ],
    });
  }

  private toSearchChatDtoFromUser(targetUser: User, alreadyCreated: boolean) {
    return plainToInstance(
      SearchChatDto,
      {
        chatType: ChatType.PRIVATE,
        user: targetUser,
        alreadyCreated,
      },
      {
        excludeExtraneousValues: true,
      },
    );
  }

  private async toSearchChatDtoFromGroup(
    group: Group,
    alreadyCreated: boolean,
  ) {
    const membersCount = await this.memberRepo.count({
      where: { groupId: group.id },
    });

    return plainToInstance(
      SearchChatDto,
      {
        chatType: ChatType.GROUP,
        group: {
          ...group,
          images: group.images,
          membersCount,
        },
        alreadyCreated,
      },
      {
        excludeExtraneousValues: true,
      },
    );
  }

  private async toSearchChatDtoFromChat(
    user: User,
    chat: Chat,
    alreadyCreated: boolean,
  ) {
    if (chat.type === ChatType.PRIVATE) {
      const privateChat = await this.privateRepo.findOne({
        where: { chat: { id: chat.id } },
        relations: {
          userA: {
            profile: {
              images: true,
            },
          },
          userB: {
            profile: {
              images: true,
            },
          },
        },
      });

      if (!privateChat) return null;

      const targetUser =
        privateChat.userAId === user.id ? privateChat.userB : privateChat.userA;

      return this.toSearchChatDtoFromUser(targetUser, alreadyCreated);
    }

    if (chat.type === ChatType.GROUP) {
      const chatWithGroup = await this.repo.findOne({
        where: { id: chat.id },
        relations: {
          group: {
            images: true,
          },
        },
      });

      if (!chatWithGroup?.group) return null;

      return this.toSearchChatDtoFromGroup(chatWithGroup.group, alreadyCreated);
    }

    return null;
  }

  private likePattern(term: string) {
    return `%${term.replace(/[\\%_]/g, char => `\\${char}`)}%`;
  }

  async exists(chatId: string, type?: ChatType) {
    if (type) {
      return this.repo.exists({ where: { id: chatId, type } });
    }
    return this.repo.existsBy({ id: chatId });
  }

  async updateLastMessage(message: Message | null, chatId: string) {
    return this.repo.update(
      { id: chatId },
      {
        lastMessageId: message?.id || null,
        lastMessageAt: message?.createdAt || null,
      },
    );
  }

  async updateUserLastRead(userId: string, chatId: string, message: Message) {
    await this.userChatRepo.query(
      `
        UPDATE user_chats
           SET last_message_read_id = ?,
               last_message_read_at = (
                 SELECT created_at FROM messages WHERE id = ?
               ),
               updated_at = CURRENT_TIMESTAMP(6)
         WHERE user_id = ? AND chat_id = ?
      `,
      [message.id, message.id, userId, chatId],
    );
  }

  async ensureUserChat(userId: string, chatId: string) {
    const exists = await this.userChatRepo.exists({
      where: { userId, chatId },
    });

    if (exists) return;

    await this.userChatRepo
      .createQueryBuilder()
      .insert()
      .into(UserChat)
      .values({ userId, chatId })
      .orIgnore()
      .execute();
  }

  async isUsersInPrivateChat(userAId: string, userBId: string, chatId: string) {
    const [userA, userB] = [userAId, userBId].sort();

    return this.privateRepo.exists({
      where: [
        {
          userAId: userA,
          userBId: userB,
          chat: { id: chatId },
        },
        {
          userAId: userB,
          userBId: userA,
          chat: { id: chatId },
        },
      ],
    });
  }

  async isUserInChat(userId: string, chatId: string) {
    return this.userChatRepo.exists({
      where: {
        userId,
        chatId,
      },
    });
  }

  async getRelatedUserIds(userId: string): Promise<string[]> {
    const relatedIds = new Set<string>();

    const privateRows = await this.privateRepo.find({
      where: [{ userAId: userId }, { userBId: userId }],
      select: {
        userAId: true,
        userBId: true,
      },
    });

    privateRows.forEach(row => {
      relatedIds.add(row.userAId === userId ? row.userBId : row.userAId);
    });

    const memberships = await this.memberRepo.find({
      where: { userId },
      select: {
        groupId: true,
      },
    });

    if (memberships.length) {
      const groupIds = memberships.map(membership => membership.groupId);

      const groupMembers = await this.memberRepo.find({
        where: { groupId: In(groupIds) },
        select: {
          userId: true,
        },
      });

      groupMembers.forEach(member => relatedIds.add(member.userId));
    }

    relatedIds.delete(userId);

    return [...relatedIds];
  }

  async removeChat(user: User, chatId: string) {
    const userChat = await this.userChatRepo.findOne({
      where: {
        userId: user.id,
        chatId,
      },
      relations: {
        chat: true,
      },
    });

    if (!userChat) {
      throw new NotFoundException(
        "Chat was not found or doesn't belong to current user",
      );
    }

    if (userChat.chat.type === ChatType.GROUP) {
      throw new BadRequestException(
        "Use the leave group endpoint to leave a group chat",
      );
    }

    await this.repo.delete({ id: chatId });

    return {
      message: "Chat removed",
    };
  }

  async changeNotification(user: User, chatId: string, mute: boolean) {
    const userChat = await this.userChatRepo.findOne({
      where: {
        userId: user.id,
        chatId,
      },
    });

    if (!userChat) {
      throw new NotFoundException(
        "Chat was not found or doesn't belong to current user",
      );
    }

    await this.userChatRepo.update({ userId: user.id, chatId }, { isMuted: mute });

    return {
      message: "Chat muted",
    };
  }


  async clearHistory(user: User, chatId: string) {
    const userChat = await this.userChatRepo.findOne({
      where: {
        userId: user.id,
        chatId,
      },
      relations: {
        chat: true
      }
    });

    if (!userChat) {
      throw new NotFoundException(
        "Chat was not found or doesn't belong to current user",
      );
    }

    await this.messageRepo.delete({ chat: { id: chatId } });
    await this.repo.update({ id: chatId }, { lastMessage: null, lastMessageAt: null, lastMessageId: null });

    if (userChat.chat.type === ChatType.PRIVATE) {
      const privateChat = await this.privateRepo.findOne({ where: { chat: { id: chatId } } });

      if (!privateChat) return;

      await this.userChatRepo.update({ chatId, userId: In([privateChat.userAId, privateChat.userBId]) }, {
        lastMessageReadId: null,
        lastReadAt: null
      })
    }

    if (userChat.chat.type === ChatType.SAVED) {
      await this.userChatRepo.update({ chatId, userId: user.id }, {
        lastMessageReadId: null,
        lastReadAt: null
      })
    }

    return {
      message: "History cleared",
    };
  }
}
