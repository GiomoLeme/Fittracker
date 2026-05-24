import { cookies } from "next/headers";
import type { NextRequest } from "next/server";

import { clearAuthCookies } from "@/lib/server/auth-cookies";
import { assertSameOrigin, jsonError, jsonOk } from "@/lib/server/http";

export async function POST(request: NextRequest) {
  try {
    assertSameOrigin(request);
    clearAuthCookies(await cookies());
    return jsonOk({ ok: true });
  } catch (error) {
    return jsonError(error);
  }
}
