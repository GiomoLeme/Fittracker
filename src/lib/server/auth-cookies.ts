import type { Session } from "@supabase/supabase-js";

export const AUTH_COOKIE_NAMES = {
  accessToken: "ft_access_token",
  refreshToken: "ft_refresh_token",
  userId: "ft_user_id",
} as const;

type CookieStore = {
  set: (name: string, value: string, options?: CookieOptions) => void;
};

type CookieOptions = {
  expires?: Date;
  httpOnly: boolean;
  maxAge: number;
  path: string;
  sameSite: "lax";
  secure: boolean;
};

function cookieBase(maxAge: number): CookieOptions {
  return {
    httpOnly: true,
    maxAge,
    path: "/",
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
  };
}

export function setAuthCookies(cookieStore: CookieStore, session: Session) {
  const accessMaxAge = Math.max(60, session.expires_in ?? 3600);
  const refreshMaxAge = 60 * 60 * 24 * 30;

  cookieStore.set(AUTH_COOKIE_NAMES.accessToken, session.access_token, cookieBase(accessMaxAge));
  cookieStore.set(AUTH_COOKIE_NAMES.refreshToken, session.refresh_token, cookieBase(refreshMaxAge));
  cookieStore.set(AUTH_COOKIE_NAMES.userId, session.user.id, cookieBase(refreshMaxAge));
}

export function clearAuthCookies(cookieStore: CookieStore) {
  for (const cookieName of Object.values(AUTH_COOKIE_NAMES)) {
    cookieStore.set(cookieName, "", {
      ...cookieBase(0),
      expires: new Date(0),
    });
  }
}
