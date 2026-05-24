import { HttpError, jsonError, jsonOk } from "@/lib/server/http";
import { getAuthenticatedSupabase, getSupabaseEnv, publicUser } from "@/lib/server/supabase";

export async function GET() {
  try {
    getSupabaseEnv();
  } catch {
    return jsonOk({ configured: false, user: null });
  }

  try {
    const { user } = await getAuthenticatedSupabase();
    return jsonOk({ configured: true, user: publicUser(user) });
  } catch (error) {
    if (error instanceof HttpError && error.status === 401) {
      return jsonOk({ configured: true, user: null });
    }

    return jsonError(error);
  }
}
