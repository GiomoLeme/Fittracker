import { cookies } from "next/headers";
import { createClient, type SupabaseClient, type User } from "@supabase/supabase-js";

import { AUTH_COOKIE_NAMES, setAuthCookies } from "@/lib/server/auth-cookies";
import { HttpError } from "@/lib/server/http";

type SupabaseEnv = {
  url: string;
  anonKey: string;
};

function normalizeSupabaseUrl(url: string) {
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "https:" || !parsed.hostname.endsWith(".supabase.co")) {
      return null;
    }

    return parsed.origin;
  } catch {
    return null;
  }
}

export function getSupabaseEnv(): SupabaseEnv {
  const rawUrl = process.env.SUPABASE_URL;
  const rawAnonKey = process.env.SUPABASE_ANON_KEY;
  const url = rawUrl ? normalizeSupabaseUrl(rawUrl.trim()) : null;
  const anonKey = rawAnonKey?.trim();

  if (!url || !anonKey) {
    throw new HttpError(503, "SUPABASE_NOT_CONFIGURED", "Configure SUPABASE_URL e SUPABASE_ANON_KEY no servidor.");
  }

  return { url, anonKey };
}

export function createAnonymousSupabaseClient() {
  const { url, anonKey } = getSupabaseEnv();

  return createClient(url, anonKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}

function createUserSupabaseClient(accessToken: string) {
  const { url, anonKey } = getSupabaseEnv();

  return createClient(url, anonKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
    global: {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    },
  });
}

export type AuthenticatedSupabase = {
  supabase: SupabaseClient;
  user: User;
};

export async function getAuthenticatedSupabase(): Promise<AuthenticatedSupabase> {
  const cookieStore = await cookies();
  const accessToken = cookieStore.get(AUTH_COOKIE_NAMES.accessToken)?.value;
  const refreshToken = cookieStore.get(AUTH_COOKIE_NAMES.refreshToken)?.value;
  const anonymousClient = createAnonymousSupabaseClient();

  if (accessToken) {
    const { data, error } = await anonymousClient.auth.getUser(accessToken);
    if (!error && data.user) {
      return {
        supabase: createUserSupabaseClient(accessToken),
        user: data.user,
      };
    }
  }

  if (refreshToken) {
    const { data, error } = await anonymousClient.auth.refreshSession({ refresh_token: refreshToken });
    if (!error && data.session && data.user) {
      setAuthCookies(cookieStore, data.session);
      return {
        supabase: createUserSupabaseClient(data.session.access_token),
        user: data.user,
      };
    }
  }

  throw new HttpError(401, "UNAUTHENTICATED", "Sessao expirada. Entre novamente.");
}

export function publicUser(user: Pick<User, "id" | "email">) {
  return {
    id: user.id,
    email: user.email ?? null,
  };
}
