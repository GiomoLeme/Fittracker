import { loadAppData } from "@/lib/server/app-data";
import { jsonError, jsonOk } from "@/lib/server/http";
import { getAuthenticatedSupabase } from "@/lib/server/supabase";

export async function GET() {
  try {
    const { supabase, user } = await getAuthenticatedSupabase();
    const data = await loadAppData(supabase, user);
    return jsonOk(data);
  } catch (error) {
    return jsonError(error);
  }
}
