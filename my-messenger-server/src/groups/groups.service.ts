import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { plainToInstance } from "class-transformer";
import { In, LessThan, Repository } from "typeorm";
import { ChatType } from "../chats/chat.interface.js";
import { Chat } from "../chats/entities/chat.entity.js";
import { UserChat } from "../chats/entities/user-chat.entity.js";
import { User } from "../users/entities/user.entity.js";
import { CreateGroupDto } from "./dto/create-group.dto.js";
import { GroupDto, GroupImageDto } from "./dto/group.dto.js";
import {
  GetGroupMembersQueryDto,
  GroupMemberDto,
  RemoveMemberDto,
} from "./dto/member.dto.js";
import {
  AddGroupImageDto,
  EditGroupDto,
  TransferOwnershipDto,
} from "./dto/update-group.dto.js";
import { GroupMemebr } from "./entities/group-member.entity.js";
import { Group } from "./entities/group.entity.js";
import { MemberRole } from "./groups.interface.js";
import { GroupImage } from "./entities/group-image.entity.js";

@Injectable()
export class GroupsService {
  constructor(
    @InjectRepository(Group) private repo: Repository<Group>,
    @InjectRepository(GroupImage)
    private groupImageRepo: Repository<GroupImage>,
    @InjectRepository(GroupMemebr) private memberRepo: Repository<GroupMemebr>,
    @InjectRepository(Chat) private chatRepo: Repository<Chat>,
    @InjectRepository(UserChat) private userChatrepo: Repository<UserChat>,
  ) { }

  private groupMembers = new Map<string, Set<string>>();

  async groupExists(id: string) {
    return this.repo.existsBy({ id });
  }

  async findOneByChatId(id: string) {
    return this.repo.findOneBy({ chat: { id } });
  }

  async createGroup(user: User, data: CreateGroupDto) {
    const chat = this.chatRepo.create({ type: ChatType.GROUP });
    await this.chatRepo.save(chat);

    const group = this.repo.create({
      ...data,
      chat: { id: chat.id },
      members: [
        {
          userId: user.id,
          role: MemberRole.OWNER,
          nickName: null,
        },
      ],
    });

    const userChat = this.userChatrepo.create({
      userId: user.id,
      chatId: chat.id,
    });

    await this.userChatrepo.save(userChat);

    const groupResult = await this.repo.save(group);

    return plainToInstance(GroupDto, groupResult, {
      excludeExtraneousValues: true,
    });
  }

  async getGroupInfo(groupId: string) {
    const group = await this.repo.findOne({
      where: { id: groupId },
      relations: {
        images: true,
      },
    });

    if (!group) {
      throw new NotFoundException("Group was not found");
    }

    const membersCount = await this.memberRepo.count({
      where: { groupId },
    });

    return plainToInstance(
      GroupDto,
      {
        ...group,
        membersCount,
      },
      {
        excludeExtraneousValues: true,
      },
    );
  }

  private async assertCanEditGroup(userId: string, groupId: string) {
    const role = await this.getMemberRole(userId, groupId);

    if (![MemberRole.OWNER, MemberRole.ADMIN].includes(role)) {
      throw new ForbiddenException(
        "You don't have permission to edit this group",
      );
    }

    return role;
  }

  private async assertCanManageMembers(userId: string, groupId: string) {
    const role = await this.getMemberRole(userId, groupId);

    if (![MemberRole.OWNER, MemberRole.ADMIN].includes(role)) {
      throw new ForbiddenException(
        "You don't have permission to manage members",
      );
    }

    return role;
  }

  private async getMemberRole(userId: string, groupId: string) {
    const member = await this.memberRepo.findOne({
      where: {
        userId,
        groupId,
      },
      select: {
        role: true,
      },
    });

    if (!member) {
      throw new NotFoundException("User is not a member of this group");
    }

    return member.role;
  }

  async isUserInGroupAndChat(userId: string, groupId: string, chatId: string) {
    return this.repo.exists({
      where: {
        id: groupId,
        members: {
          userId,
        },
        chat: { id: chatId },
      },
    });
  }

  async isUserInGroup(userId: string, groupId: string) {
    return this.repo.exists({
      where: {
        id: groupId,
        members: {
          userId,
        },
      },
    });
  }

  async getTempGroupMembers(groupId: string) {
    let members = this.groupMembers.get(groupId);

    if (members) {
      return members;
    }

    const rows = await this.memberRepo.find({
      where: {
        groupId,
      },
      select: {
        userId: true,
      },
    });

    members = new Set(rows.map((row) => row.userId));

    this.groupMembers.set(groupId, members);

    return members;
  }

  async getMembers(groupId: string, query: GetGroupMembersQueryDto) {
    const where =
      query.beforeJoinedAt && query.beforeUserId
        ? [
          {
            groupId,
            joinedAt: LessThan(query.beforeJoinedAt),
          },
          {
            groupId,
            joinedAt: query.beforeJoinedAt,
            userId: LessThan(query.beforeUserId),
          },
        ]
        : {
          groupId,
        };

    const rows = await this.memberRepo.find({
      where,
      relations: {
        user: {
          profile: {
            images: true,
          },
        },
      },
      order: {
        joinedAt: "DESC",
        userId: "DESC",
      },
      take: query.limit + 1,
    });

    const hasMore = rows.length > query.limit;

    if (hasMore) {
      rows.pop();
    }

    const members: GroupMemberDto[] = rows
      .reverse()
      .map<GroupMemberDto>(
        ({ user: { id, profile }, role, nickName, joinedAt }) => {
          return {
            user: {
              id,
              firstname: profile.firstname,
              lastname: profile.lastname,
              image: profile.images.length
                ? {
                  url: profile.images[0].imageUrl,
                  key: profile.images[0].imageKey,
                }
                : null,
            },

            role: role,

            nickName: nickName,

            joinedAt: joinedAt,
          };
        },
      );

    const oldestMember = members[0];

    return {
      members,
      nextCursor:
        hasMore && oldestMember
          ? {
            joinedAt: oldestMember.joinedAt,
            userId: oldestMember.user.id,
          }
          : null,
    };
  }

  async joinGroup(user: User, groupId: string) {
    const { id: userId } = user;
    const group = await this.repo.findOne({
      where: { id: groupId },
      relations: {
        chat: true,
      },
    });

    if (!group) {
      throw new NotFoundException("Group was not found");
    }

    const memberAlreadyExists = await this.isUserInGroup(userId, groupId);

    if (memberAlreadyExists) {
      throw new BadRequestException("Member already exists");
    }

    const member = this.memberRepo.create({
      groupId,
      userId,
    });

    await this.memberRepo.save(member);

    const userChat = this.userChatrepo.create({
      chatId: group.chat.id,
      userId,
    });

    await this.userChatrepo.save(userChat);

    const members = this.groupMembers.get(groupId);

    if (members) {
      members.add(userId);
    }
  }

  async leave(user: User, groupId: string) {
    const role = await this.getMemberRole(user.id, groupId);

    const group = await this.repo.findOne({
      where: {
        id: groupId,
        members: { userId: user.id },
      },
      relations: { chat: true },
    });

    if (!group) {
      throw new NotFoundException("Group was not found");
    }

    const membersCount = await this.memberRepo.countBy({
      groupId,
    });

    if (role === MemberRole.OWNER && membersCount > 1) {
      throw new BadRequestException(
        "Owner must transfer ownership before leaving the group",
      );
    }

    if (membersCount <= 1) {
      this.groupMembers.delete(groupId);
      await this.chatRepo.delete({ id: group.chat.id });
      return;
    }

    const deletedMember = await this.memberRepo.delete({
      groupId,
      userId: user.id,
    });

    if (deletedMember.affected === 0) {
      return;
    }

    await this.userChatrepo.delete({
      chatId: group.chat.id,
      userId: user.id,
    });

    const members = this.groupMembers.get(groupId);

    if (members) {
      members.delete(user.id);

      if (members.size === 0) {
        this.groupMembers.delete(groupId);
      }
    }
  }

  async transferOwnership(user: User, body: TransferOwnershipDto) {
    const { groupId, userId: newOwnerId } = body;

    const currentRole = await this.getMemberRole(user.id, groupId);

    if (currentRole !== MemberRole.OWNER) {
      throw new ForbiddenException("Only owner can transfer ownership");
    }

    if (newOwnerId === user.id) {
      throw new BadRequestException("You are already the owner of this group");
    }

    await this.getMemberRole(newOwnerId, groupId);

    await this.memberRepo.update(
      {
        groupId,
        userId: user.id,
      },
      {
        role: MemberRole.ADMIN,
      },
    );

    await this.memberRepo.update(
      {
        groupId,
        userId: newOwnerId,
      },
      {
        role: MemberRole.OWNER,
      },
    );
  }

  async editGroup(user: User, groupId: string, body: EditGroupDto) {
    await this.assertCanEditGroup(user.id, groupId);

    const group = await this.repo.findOne({
      where: { id: groupId },
      relations: {
        images: true,
      },
    });

    if (!group) {
      throw new NotFoundException("Group was not found");
    }

    if (body.title) {
      group.title = body.title;
    }

    if (body.description !== undefined) {
      group.description = body.description || null;
    }

    const updatedGroup = await this.repo.save(group);

    return plainToInstance(GroupDto, updatedGroup, {
      excludeExtraneousValues: true,
    });
  }

  async addGroupImage(user: User, groupId: string, body: AddGroupImageDto) {
    await this.assertCanEditGroup(user.id, groupId);

    const groupExists = await this.repo.existsBy({
      id: groupId,
    });

    if (!groupExists) {
      throw new NotFoundException("Group was not found");
    }

    const groupImage = this.groupImageRepo.create({
      imageUrl: body.imageUrl,
      imageKey: body.imageKey,
      group: { id: groupId },
    });

    const savedImage = await this.groupImageRepo.save(groupImage);

    return plainToInstance(
      GroupImageDto,
      savedImage,
      {
        excludeExtraneousValues: true,
      },
    );
  }

  async removeGroupImage(user: User, groupId: string, imageId: string) {
    await this.assertCanEditGroup(user.id, groupId);

    const groupExists = await this.repo.existsBy({
      id: groupId,
    });

    if (!groupExists) {
      throw new NotFoundException("Group was not found");
    }

    const removedImage = await this.groupImageRepo.delete({
      id: imageId,
      group: { id: groupId },
    });

    if (removedImage.affected === 0) {
      throw new BadRequestException("image Id is not correct");
    }

    return { message: "success" };
  }

  async removeGroup(user: User, groupId: string) {
    const role = await this.assertCanEditGroup(user.id, groupId);

    if (role !== MemberRole.OWNER) {
      throw new ForbiddenException("Only owner can remove group");
    }

    const groupExists = await this.repo.existsBy({
      id: groupId,
    });

    if (!groupExists) {
      throw new NotFoundException("Group was not found");
    }

    this.groupMembers.delete(groupId);

    await this.chatRepo.delete({
      group: { id: groupId },
    });

    return { message: "success" };
  }

  async removeMember(user: User, removeMemberDto: RemoveMemberDto) {
    const { id: adminId } = user;
    const { userId, groupId } = removeMemberDto;

    const adminRole = await this.assertCanManageMembers(adminId, groupId);

    const targetRole = await this.getMemberRole(userId, groupId);

    if (userId === adminId) {
      throw new BadRequestException("You cannot remove yourself");
    }

    if (adminRole === MemberRole.ADMIN && targetRole !== MemberRole.MEMBER) {
      throw new ForbiddenException("Admin can only remove regular members");
    }

    const group = await this.repo.findOne({
      where: {
        id: groupId,
        members: {
          userId: adminId,
          role: In([MemberRole.OWNER, MemberRole.ADMIN]),
        },
      },
      relations: { chat: true },
    });

    if (!group) {
      throw new NotFoundException("Group was not found");
    }

    const deletedMember = await this.memberRepo.delete({
      groupId,
      userId,
    });

    if (deletedMember.affected === 0) return;

    await this.userChatrepo.delete({
      chatId: group.chat.id,
      userId,
    });

    const members = this.groupMembers.get(groupId);

    if (members) {
      members.delete(userId);

      if (members.size === 0) {
        this.groupMembers.delete(groupId);
      }
    }
  }
}
