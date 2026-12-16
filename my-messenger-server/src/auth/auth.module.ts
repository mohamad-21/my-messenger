import { MiddlewareConsumer, Module, NestModule } from "@nestjs/common";
import { PassportModule } from "@nestjs/passport";
import { TypeOrmModule } from "@nestjs/typeorm";
import { MailModule } from "../mail/mail.module.js";
import { EmailVerification } from "../users/entities/emai-verification.entity.js";
import { UsersModule } from "../users/users.module.js";
import { AuthController } from "./auth.controller.js";
import { AuthService } from "./auth.service.js";
import { CurrentUserMiddleware } from "./middlewares/current-user.middleware.js";
import { GoogleStrategy } from "./strategies/google.strategy.js";

@Module({
  controllers: [AuthController],
  imports: [
    UsersModule,
    MailModule,
    PassportModule,
    TypeOrmModule.forFeature([EmailVerification]),
  ],
  providers: [AuthService, GoogleStrategy],
})
export class AuthModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(CurrentUserMiddleware).forRoutes("*");
  }
}
