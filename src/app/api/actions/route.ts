import type { NextRequest } from "next/server";

import { unknownField, validateObject } from "@/lib/security/validation";
import { parseActionName, runFittrackAction } from "@/lib/server/fittrack-actions";
import { assertSameOrigin, jsonError, jsonOk, readJson } from "@/lib/server/http";
import { getAuthenticatedSupabase } from "@/lib/server/supabase";

export async function POST(request: NextRequest) {
  try {
    assertSameOrigin(request);
    const body = validateObject(await readJson(request), {
      action: parseActionName,
      payload: unknownField(),
    });

    const { supabase, user } = await getAuthenticatedSupabase();
    const result = await runFittrackAction(supabase, user, body.action, body.payload);
    return jsonOk({ ok: true, result: result ?? null });
  } catch (error) {
    return jsonError(error);
  }
}
