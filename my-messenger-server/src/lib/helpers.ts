import { BadRequestException, NotFoundException } from "@nestjs/common";
import { WsException } from "@nestjs/websockets";

export function fullName(firstname: string | null, lastname: string | null) {
  return [firstname, lastname].filter(Boolean).join(" ").trim() || "Unknown";
}

export function throwCaughtErrorToWs(err: any, unknownErrorMessage: string) {
  if (err instanceof WsException) {
    throw err;
  }

  if (err instanceof NotFoundException) {
    throw new WsException(err.message);
  }

  if (err instanceof BadRequestException) {
    throw new WsException(err.message);
  }

  if (err.message) {
    throw new WsException(err.message);
  }

  throw new WsException(unknownErrorMessage);
}
