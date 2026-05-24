import { cookies } from "next/headers";
import type { NextRequest } from "next/server";

import { emailField, passwordField, validateObject } from "@/lib/security/validation";
import { setAuthCookies } from "@/lib/server/auth-cookies";
import { assertSameOrigin, HttpError, jsonError, jsonOk, readJson } from "@/lib/server/http";
import { createAnonymousSupabaseClient, publicUser } from "@/lib/server/supabase";

export async function POST(request: NextRequest) {
  try {
    assertSameOrigin(request);
    const input = validateObject(await readJson(request), {
      email: emailField(),
      password: passwordField(),
    });

    const supabase = createAnonymousSupabaseClient();
    const { data, error } = await supabase.auth.signInWithPassword(input);
    if (error) {
      throw new HttpError(error.status ?? 401, "AUTH_FAILED", error.message);
    }

    if (data.session) {
      setAuthCookies(await cookies(), data.session);
    }

    return jsonOk({ user: data.user ? publicUser(data.user) : null });
  } catch (error) {
    return jsonError(error);
  }
}
