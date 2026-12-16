import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import bcrypt from "bcrypt";
import { Like, Not, Repository, TypeORMError } from "typeorm";
import {
  UpdateProfileDto,
  UpdateProfileImageDto,
} from "./dto/update-profile.dto.js";
import { Profile } from "./entities/profile.entity.js";
import { User } from "./entities/user.entity.js";
import { ProfileImage } from "./entities/profile-image.entity.js";
import { SearchUsersQueryDto, UserWithProfileDto } from "./dto/user.dto.js";
import { plainToInstance } from "class-transformer";
import { ProfileDto } from "./dto/profile.dto.js";
import { ChatsService } from "../chats/chats.service.js";
import { ChatType } from "../chats/chat.interface.js";

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User) private repo: Repository<User>,
    @InjectRepository(Profile) private profileRepo: Repository<Profile>,
    @InjectRepository(ProfileImage) private profileImageRepo: Repository<ProfileImage>,
    private chatsService: ChatsService,
  ) { }

  findOne<K extends keyof User = "id">(by: K, value: User[K]) {
    return this.repo.findOne({
      where: { [by]: value },
    });
  }

  find(by: keyof User, value: string | number, take?: number, skip?: number) {
    return this.repo.find({ where: { [by]: value }, take, skip });
  }

  async create(email: string, password: string) {
    const hash = await this.hashPassword(password);

    const data = this.repo.create({ email, password: hash, profile: {} });
    const user = await this.repo.save(data);

    await this.chatsService.createSavedChat(user);

    return user;
  }

  async hashPassword(plainPassword: string) {
    return bcrypt.hash(plainPassword, 12);
  }

  async updateConnectionStatus(id: string, status: "offline" | "online") {
    const isOnline = status === "online";
    const lastSeen = new Date();

    return this.profileRepo.update(
      { user: { id } },
      {
        isOnline,
        lastSeenAt: !isOnline ? lastSeen : undefined,
      },
    );
  }

  async updateProfile(user: User, body: UpdateProfileDto) {
    const { username, ...profileData } = body;

    if (username) {
      try {
        await this.repo.update({ id: user.id }, { username })
      } catch (err: any) {
        if (err.code === "ER_DUP_ENTRY") {
          throw new BadRequestException("Username is already taken");
        }

        throw err;
      }
    }

    if (Object.keys(profileData).length > 0) {
      await this.profileRepo.update({ user: { id: user.id } }, profileData);
    }


    const profile = await this.profileRepo.findOneBy({ user: { id: user.id } });

    return plainToInstance(ProfileDto, profile, {
      excludeExtraneousValues: true,
    });
  }

  async updateProfileImage(user: User, body: UpdateProfileImageDto) {
    const profile = await this.profileRepo.findOne({
      where: {
        user: { id: user.id },
      },
    });

    if (!profile) {
      throw new NotFoundException("profile was not found");
    }

    await this.profileImageRepo.delete({
      profile: { id: profile.id },
    });

    const image = this.profileImageRepo.create({
      ...body,
      profile: { id: profile.id },
    });

    return this.profileImageRepo.save(image);
  }

  async removeProfileImage(user: User, imageId: string) {
    const profile = await this.profileRepo.findOne({
      where: {
        user: { id: user.id },
        images: { id: imageId },
      },
      select: {
        id: true,
      },
    });

    if (!profile) {
      throw new NotFoundException("image was not found");
    }

    await this.profileImageRepo.delete({
      id: imageId,
    });

    return { message: "success" };
  }

  async searchUsers(currentUserId: string, searchDto: SearchUsersQueryDto) {
    let { search, limit } = searchDto;

    const value = search.trim();

    if (!value) {
      throw new BadRequestException("Search cannot be empty");
    }

    limit = Math.min(Math.max(limit, 1), 30);

    const users = await this.repo.find({
      where: [
        {
          id: Not(currentUserId),
          profile: {
            firstname: Like(`%${value}%`),
          },
        },
        {
          id: Not(currentUserId),
          profile: {
            lastname: Like(`%${value}%`),
          },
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
      take: limit,
    });

    return users.map(user => ({
      id: user.id,
      firstname: user.profile.firstname,
      lastname: user.profile.lastname,
      image: user.profile.images.length
        ? {
          url: user.profile.images[0].imageUrl,
          key: user.profile.images[0].imageKey,
        }
        : null,
    }));
  }

  async attachGoogleAccount(userId: string, googleId: string) {
    await this.repo.update(userId, {
      googleId,
    });

    return this.repo.findOneBy({
      id: userId,
    });
  }

  async createWithGoogle(email: string, googleId: string) {
    const data = this.repo.create({
      email,
      googleId,
      password: null,
      profile: {},
    });
    const user = await this.repo.save(data);
    await this.chatsService.createSavedChat(user);

    return user;
  }

  async updateEmailVerification(id: string) {
    return this.repo.update({ id }, { emailVerifiedAt: new Date() });
  }

  async getCurrentUserProfile(userId: string): Promise<UserWithProfileDto> {
    const user = await this.repo.findOne({
      where: {
        id: userId,
      },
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

    return plainToInstance(UserWithProfileDto, user, {
      excludeExtraneousValues: true,
    });
  }
}
