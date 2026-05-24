import { NextResponse, type NextRequest } from "next/server";

import { ValidationError } from "@/lib/security/validation";

export class HttpError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details?: string[];

  constructor(status: number, code: string, message: string, details?: string[]) {
    super(message);
    this.name = "HttpError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export function jsonOk<T>(data: T, init?: ResponseInit) {
  return NextResponse.json(data, init);
}

export function jsonError(error: unknown) {
  if (error instanceof ValidationError) {
    return NextResponse.json(
      {
        error: {
          code: error.code,
          message: error.message,
          details: error.details,
        },
      },
      { status: error.status },
    );
  }

  if (error instanceof HttpError) {
    return NextResponse.json(
      {
        error: {
          code: error.code,
          message: error.message,
          details: error.details,
        },
      },
      { status: error.status },
    );
  }

  return NextResponse.json(
    {
      error: {
        code: "INTERNAL_ERROR",
        message: "Nao foi possivel concluir a requisicao.",
      },
    },
    { status: 500 },
  );
}

export async function readJson(request: NextRequest) {
  const contentType = request.headers.get("content-type") ?? "";
  if (!contentType.toLowerCase().includes("application/json")) {
    throw new HttpError(415, "UNSUPPORTED_MEDIA_TYPE", "Envie a requisicao como JSON.");
  }

  try {
    return await request.json();
  } catch {
    throw new HttpError(400, "INVALID_JSON", "JSON invalido.");
  }
}

export function assertSameOrigin(request: NextRequest) {
  const requestOrigin = new URL(request.url).origin;
  const origin = request.headers.get("origin");
  const referer = request.headers.get("referer");

  if (origin) {
    if (origin !== requestOrigin) {
      throw new HttpError(403, "BAD_ORIGIN", "Origem da requisicao nao permitida.");
    }
    return;
  }

  if (referer && new URL(referer).origin === requestOrigin) {
    return;
  }

  throw new HttpError(403, "BAD_ORIGIN", "Origem da requisicao nao permitida.");
}
