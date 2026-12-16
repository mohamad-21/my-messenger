import { Injectable, NestMiddleware } from "@nestjs/common";
import { NextFunction, Request, Response } from "express";
import { User as EntityUser } from "../../users/entities/user.entity.js";
import { UsersService } from "../../users/users.service.js";

declare global {
  namespace Express {
    interface Request {
      currentUser?: EntityUser;
    }
  }
}

@Injectable()
export class CurrentUserMiddleware implements NestMiddleware {
  constructor(private userService: UsersService) {}

  async use(req: Request, res: Response, next: NextFunction) {
    const { userId } = req.session || {};

    if (userId) {
      const user = await this.userService.findOne("id", userId);

      if (user) req.currentUser = user;
    }

    next();
  }
}
