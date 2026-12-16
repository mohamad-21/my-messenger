import { HttpException, HttpStatus, Injectable } from "@nestjs/common";
import type { CanActivate, ExecutionContext, Type } from "@nestjs/common";
import type { Request } from "express";

const MAX_BUCKETS = 20_000;

export function RateLimit(limit: number, windowMs: number): Type<CanActivate> {
  const buckets = new Map<string, number[]>();

  @Injectable()
  class RateLimitGuard implements CanActivate {
    canActivate(context: ExecutionContext) {
      const req = context.switchToHttp().getRequest<Request>();

      const key = `${req.ip ?? "unknown"}|${req.method} ${req.route?.path ?? req.originalUrl
        }`;
      const now = Date.now();

      const timestamps = (buckets.get(key) ?? []).filter(
        timestamp => now - timestamp < windowMs,
      );

      if (timestamps.length >= limit) {
        const retryAfter = Math.max(
          1,
          Math.ceil((windowMs - (now - timestamps[0])) / 1000),
        );

        throw new HttpException(
          {
            statusCode: HttpStatus.TOO_MANY_REQUESTS,
            message: `Too many requests. Please try again in ${retryAfter} second(s).`,
          },
          HttpStatus.TOO_MANY_REQUESTS,
        );
      }

      timestamps.push(now);
      buckets.set(key, timestamps);

      if (buckets.size > MAX_BUCKETS) {
        buckets.clear();
      }

      return true;
    }
  }

  return RateLimitGuard;
}
