import { CanActivate, ExecutionContext } from "@nestjs/common";
import { Observable } from "rxjs";

export class WsGuard implements CanActivate {
  canActivate(context: ExecutionContext) {
    const client = context.switchToWs().getClient();

    return !!client.userId;
  }
}
