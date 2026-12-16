import { Logger, ValidationPipe } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { NestExpressApplication } from "@nestjs/platform-express";
import cookieSession from "cookie-session";
import type WebSocket from "ws";
import { AppModule } from "./app.module.js";
import { AuthenticatedWsAdapter } from "./authenticated-ws.adapter.js";
import { cookieSessionOpts } from "./lib/cookie-session.js";

export type AppWebSocket = WebSocket & {
  userId: string;
  isAlive: boolean;
  groupId?: string;
};

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);

  const frontendUrl = process.env.FRONTEND_URL?.replace(/\/+$/, "");

  app.set("trust proxy", 1);

  app.enableCors({
    origin: frontendUrl || true,
    credentials: true,
    methods: ["GET", "POST", "PATCH", "PUT", "DELETE", "OPTIONS"],
  });

  app.use(cookieSession(cookieSessionOpts));

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: { enableImplicitConversion: false },
    }),
  );

  app.useWebSocketAdapter(new AuthenticatedWsAdapter(app));
  app.enableShutdownHooks();

  const port = Number(process.env.PORT ?? 4000);

  await app.listen(port);

  new Logger("Bootstrap").log(`API is running on http://localhost:${port}`);
}

await bootstrap();
