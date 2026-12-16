import {
  BadRequestException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { hash, randomBytes } from "crypto";
import { Profile } from "passport-google-oauth20";
import { Repository } from "typeorm";
import { MailService } from "../mail/mail.service.js";
import { CreateUserDto } from "../users/dto/create-user.dto.js";
import { UserWithProfileDto } from "../users/dto/user.dto.js";
import { EmailVerification } from "../users/entities/emai-verification.entity.js";
import { User } from "../users/entities/user.entity.js";
import { UsersService } from "../users/users.service.js";


@Injectable()
export class AuthService {
  constructor(
    private usersService: UsersService,
    private mailService: MailService,
    @InjectRepository(EmailVerification)
    private emailVerifyRepo: Repository<EmailVerification>,
  ) { }

  async signUp(body: CreateUserDto, session: any) {
    const emailExists = await this.usersService.findOne("email", body.email);
    if (emailExists) {
      throw new BadRequestException("email already is in use");
    }

    const user = await this.usersService.create(body.email, body.password);

    session.userId = user.id;

    // for now email verification disabled for simple sign up
    // try {
    //   await this.sendVerificationEmail(user);
    // } catch (err) {
    //   console.error("Failed to send verification email", err);
    // }

    return user;
  }

  private async sendVerificationEmail(user: User) {
    const rawToken = randomBytes(32).toString("hex");

    const tokenHash = hash("sha256", rawToken);

    await this.emailVerifyRepo.delete({ user: { id: user.id } });

    await this.emailVerifyRepo.save({
      user: { id: user.id },
      tokenHash,
      expiresAt: new Date(Date.now() + 1000 * 60 * 10),
    });

    const verificationUrl = `${process.env.FRONTEND_URL}/auth/verify-email?token=${encodeURIComponent(rawToken)}`;

    await this.mailService.sendVerificationEmail(user.email, verificationUrl);
  }

  async resendVerificationEmail(user: User) {
    const dbUser = await this.usersService.findOne("id", user.id);

    if (!dbUser) {
      throw new NotFoundException("User was not found");
    }

    if (dbUser.emailVerifiedAt) {
      throw new BadRequestException("Email is already verified");
    }

    await this.sendVerificationEmail(dbUser);

    return {
      message: "Verification email sent",
    };
  }

  async signIn(email: string, password: string, session: any) {
    const user = await this.usersService.findOne("email", email);

    if (!user) {
      throw new BadRequestException("Email or password is not correct");
    }

    const isCorrectPassword = await user.comparePassword(password);

    if (!isCorrectPassword) {
      throw new BadRequestException("Email or password is not correct");
    }

    session.userId = user.id;

    return user;
  }

  async signOut(session: any) {
    if (session) {
      session.userId = undefined;
    }

    return {
      message: "Signed out successfully",
    };
  }

  async verifyEmail(token: string) {
    const tokenHash = hash("sha256", token);

    const verification = await this.emailVerifyRepo.findOne({
      where: {
        tokenHash,
      },
      relations: {
        user: true,
      },
    });

    if (!verification || !verification.user) {
      throw new BadRequestException("invalid token");
    }

    if (verification.expiresAt.getTime() <= Date.now()) {
      throw new BadRequestException("token has expired");
    }

    if (verification.user.emailVerifiedAt) {
      await this.emailVerifyRepo.delete({
        id: verification.id,
      });

      throw new BadRequestException("email already verified");
    }

    await this.usersService.updateEmailVerification(verification.user.id);

    await this.emailVerifyRepo.delete({
      id: verification.id,
    });

    return {
      message: "email verified successfully",
    };
  }

  async validateGoogleUser(profile: Profile) {
    const googleId = profile.id;

    const email = profile.emails?.[0]?.value;

    const emailVerified = profile._json?.email_verified === true;

    if (!email) {
      throw new UnauthorizedException("Google account has no email");
    }

    if (!emailVerified) {
      throw new UnauthorizedException("Google email is not verified");
    }

    const userByGoogleId = await this.usersService.findOne(
      "googleId",
      googleId,
    );

    if (userByGoogleId) {
      return userByGoogleId;
    }

    const userByEmail = await this.usersService.findOne("email", email);

    if (userByEmail) {
      return this.usersService.attachGoogleAccount(userByEmail.id, googleId);
    }

    return this.usersService.createWithGoogle(email, googleId);
  }

  async getCurrentUser(user: User): Promise<UserWithProfileDto> {
    return this.usersService.getCurrentUserProfile(user.id);
  }
}
