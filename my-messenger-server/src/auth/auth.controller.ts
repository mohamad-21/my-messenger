import {
  Body,
  ClassSerializerInterceptor,
  Controller,
  ForbiddenException,
  Get,
  Post,
  Req,
  Res,
  Session,
  UseGuards,
  UseInterceptors,
} from "@nestjs/common";
import { AuthGuard as PassportAuthGuard } from "@nestjs/passport";
import { type Request, type Response } from "express";
import { join } from "path";
import { RateLimit } from "../lib/rate-limit.guard.js";
import { VerifyEmailDto } from "../mail/dto/verify-email.dto.js";
import { CreateUserDto } from "../users/dto/create-user.dto.js";
import { SigninUserDto } from "../users/dto/signin-user.dto.js";
import { User } from "../users/entities/user.entity.js";
import { AuthService } from "./auth.service.js";
import { CurrentUser } from "./decorators/current-user.decorator.js";
import { AuthGuard } from "./guards/auth.guard.js";

@Controller("auth")
@UseInterceptors(ClassSerializerInterceptor)
export class AuthController {
  constructor(private authService: AuthService) { }

  @Post("signup")
  @UseGuards(RateLimit(10, 60_000))
  async signup(@Body() body: CreateUserDto, @Session() session: any) {
    return this.authService.signUp(body, session);
  }

  @Post("signin")
  @UseGuards(RateLimit(10, 60_000))
  signin(@Body() body: SigninUserDto, @Session() session: any) {
    return this.authService.signIn(body.email, body.password, session);
  }

  @Get("google")
  @UseGuards(PassportAuthGuard("google"))
  signinWithGoogle() { }

  @Get("google/callback")
  @UseGuards(PassportAuthGuard("google"))
  googleCallback(
    @Req() req: Request & { user: { id: string } },
    @Session() session: Record<string, any>,
    @Res() res: Response,
  ) {
    session.userId = req.user.id;

    return res.redirect(process.env.FRONTEND_URL!);
  }

  @Get("me")
  @UseGuards(AuthGuard)
  me(@CurrentUser() user: User) {
    if (!user) throw new ForbiddenException("Not Authenticated");
    return this.authService.getCurrentUser(user);
  }

  @Post("signout")
  signout(@Req() req: Request) {
    req.session = null;

    return this.authService.signOut(null);
  }

  @Post("verify-email")
  @UseGuards(RateLimit(10, 60_000))
  verifyEmail(@Body() body: VerifyEmailDto) {
    return this.authService.verifyEmail(body.token);
  }

  @Post("resend-verification")
  @UseGuards(AuthGuard, RateLimit(3, 60_000))
  resendVerification(@CurrentUser() user: User) {
    return this.authService.resendVerificationEmail(user);
  }

  @Post("mail/webhook")
  handleMailWebhooks(@Body() body: any) {
    return { received: true };
  }

  @Get("render")
  render(@Res() res: Response) {
    res.sendFile(join(process.cwd(), "src/messages/ws.html"));
  }
}
