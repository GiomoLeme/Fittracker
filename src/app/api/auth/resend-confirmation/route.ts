import type { NextRequest } from "next/server";

import { emailField, validateObject } from "@/lib/security/validation";
import { assertSameOrigin, HttpError, jsonError, jsonOk, readJson } from "@/lib/server/http";
import { createAnonymousSupabaseClient } from "@/lib/server/supabase";

export async function POST(request: NextRequest) {
  try {
    assertSameOrigin(request);
    const input = validateObject(await readJson(request), {
      email: emailField(),
    });

    const origin = new URL(request.url).origin;
    const supabase = createAnonymousSupabaseClient();
    const { error } = await supabase.auth.resend({
      type: "signup",
      email: input.email,
      options: { emailRedirectTo: origin },
    });

    if (error) {
      throw new HttpError(error.status ?? 400, "AUTH_RESEND_FAILED", error.message);
    }

    return jsonOk({ ok: true });
  } catch (error) {
    return jsonError(error);
  }
}
