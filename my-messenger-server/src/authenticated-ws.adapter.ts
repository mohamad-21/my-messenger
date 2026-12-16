import { INestApplicationContext, Logger } from "@nestjs/common";
import { WsAdapter } from "@nestjs/platform-ws";
import cookieSession from "cookie-session";
import type { Request } from "express";
import { Server, WebSocket } from "ws";
import { cookieSessionOpts } from "./lib/cookie-session.js";
import { AppWebSocket } from "./main.js";

const UNAUTHORIZED_CLOSE_CODE = 4401;
const FORBIDDEN_CLOSE_CODE = 4403;

export class AuthenticatedWsAdapter extends WsAdapter {
  private readonly adapterLogger = new Logger(AuthenticatedWsAdapter.name);
  private readonly sessionMiddleware = cookieSession(cookieSessionOpts);

  private readonly allowedOrigins = new Set(
    (process.env.FRONTEND_URL ?? "")
      .split(",")
      .map(origin => origin.trim().replace(/\/+$/, ""))
      .filter(Boolean),
  );

  constructor(app: INestApplicationContext) {
    super(app);
  }

  private isOriginAllowed(request: Request) {
    const origin = request.headers.origin;

    if (!origin) return true;

    if (this.allowedOrigins.size === 0) {
      return process.env.NODE_ENV !== "production";
    }

    return this.allowedOrigins.has(origin.replace(/\/+$/, ""));
  }

  override bindClientConnect(
    server: Server,
    callback: (client: WebSocket) => void,
  ) {
    server.on("connection", (client: AppWebSocket, request: Request) => {
      if (!this.isOriginAllowed(request)) {
        this.adapterLogger.warn(`Rejected WS connection from origin ${request.headers.origin}`);
        client.close(FORBIDDEN_CLOSE_CODE, "origin not allowed");
        return;
      }

      this.sessionMiddleware(request as any, {} as any, () => {
        const userId = request.session?.userId;

        if (!userId) {
          client.close(UNAUTHORIZED_CLOSE_CODE, "unauthorized");
          return;
        }

        client.userId = userId;
        client.isAlive = true;
        callback(client);
      });
    });
  }
}
