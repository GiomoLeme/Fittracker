import { NextResponse, type NextRequest } from "next/server";

import { AUTH_COOKIE_NAMES } from "@/lib/server/auth-cookies";

type RateLimitConfig = {
  key: string;
  windowMs: number;
  ipLimit: number;
  userLimit: number;
};

type Bucket = {
  count: number;
  resetAt: number;
};

type HitResult = {
  allowed: boolean;
  limit: number;
  remaining: number;
  resetAt: number;
};

const store = new Map<string, Bucket>();
let lastCleanup = 0;

// Fixed-window limits keep public endpoints responsive without adding a new
// service dependency. Swap this store for Redis/Upstash before multi-region use.
const generalConfig: RateLimitConfig = {
  key: "general",
  windowMs: 60_000,
  ipLimit: 120,
  userLimit: 300,
};

const apiConfig: RateLimitConfig = {
  key: "api",
  windowMs: 60_000,
  ipLimit: 90,
  userLimit: 240,
};

const authConfig: RateLimitConfig = {
  key: "auth",
  windowMs: 5 * 60_000,
  ipLimit: 12,
  userLimit: 20,
};

function configForPath(pathname: string): RateLimitConfig {
  if (pathname.startsWith("/api/auth/login") || pathname.startsWith("/api/auth/signup")) {
    return authConfig;
  }

  if (pathname.startsWith("/api/")) {
    return apiConfig;
  }

  return generalConfig;
}

function clientIp(request: NextRequest) {
  const forwardedFor = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwardedFor || request.headers.get("x-real-ip") || "127.0.0.1";
}

function cleanup(now: number) {
  if (now - lastCleanup < 60_000) {
    return;
  }

  for (const [key, bucket] of store.entries()) {
    if (bucket.resetAt <= now) {
      store.delete(key);
    }
  }
  lastCleanup = now;
}

function hit(key: string, limit: number, windowMs: number, now: number): HitResult {
  cleanup(now);

  const current = store.get(key);
  const bucket = current && current.resetAt > now ? current : { count: 0, resetAt: now + windowMs };
  bucket.count += 1;
  store.set(key, bucket);

  return {
    allowed: bucket.count <= limit,
    limit,
    remaining: Math.max(0, limit - bucket.count),
    resetAt: bucket.resetAt,
  };
}

function rateLimitedResponse(request: NextRequest, result: HitResult) {
  const retryAfterSeconds = Math.max(1, Math.ceil((result.resetAt - Date.now()) / 1000));
  const headers = {
    "Retry-After": String(retryAfterSeconds),
    "X-RateLimit-Limit": String(result.limit),
    "X-RateLimit-Remaining": String(result.remaining),
    "X-RateLimit-Reset": String(Math.ceil(result.resetAt / 1000)),
  };

  if (request.nextUrl.pathname.startsWith("/api/")) {
    return NextResponse.json(
      {
        error: {
          code: "RATE_LIMITED",
          message: "Muitas tentativas. Aguarde alguns segundos e tente novamente.",
          retryAfterSeconds,
        },
      },
      { status: 429, headers },
    );
  }

  return new NextResponse("Muitas tentativas. Aguarde alguns segundos e tente novamente.", {
    status: 429,
    headers,
  });
}

export function proxy(request: NextRequest) {
  if (request.method === "OPTIONS") {
    return NextResponse.next();
  }

  const now = Date.now();
  const config = configForPath(request.nextUrl.pathname);
  const ipResult = hit(`ip:${config.key}:${clientIp(request)}`, config.ipLimit, config.windowMs, now);

  if (!ipResult.allowed) {
    return rateLimitedResponse(request, ipResult);
  }

  const userId = request.cookies.get(AUTH_COOKIE_NAMES.userId)?.value;
  if (userId) {
    const userResult = hit(`user:${config.key}:${userId}`, config.userLimit, config.windowMs, now);
    if (!userResult.allowed) {
      return rateLimitedResponse(request, userResult);
    }
  }

  const response = NextResponse.next();
  response.headers.set("X-RateLimit-Limit", String(ipResult.limit));
  response.headers.set("X-RateLimit-Remaining", String(ipResult.remaining));
  response.headers.set("X-RateLimit-Reset", String(Math.ceil(ipResult.resetAt / 1000)));
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)"],
};
