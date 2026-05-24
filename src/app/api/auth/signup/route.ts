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

    const origin = new URL(request.url).origin;
    const supabase = createAnonymousSupabaseClient();
    const { data, error } = await supabase.auth.signUp({
      email: input.email,
      password: input.password,
      options: { emailRedirectTo: origin },
    });

    if (error) {
      throw new HttpError(error.status ?? 400, "AUTH_FAILED", error.message);
    }

    if (data.session) {
      setAuthCookies(await cookies(), data.session);
    }

    return jsonOk({
      user: data.session && data.user ? publicUser(data.user) : null,
      requiresEmailConfirmation: !data.session,
    });
  } catch (error) {
    return jsonError(error);
  }
}
