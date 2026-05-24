import type { AppData } from "@/lib/types";

export type AuthUser = {
  id: string;
  email: string | null;
};

type ApiErrorBody = {
  error?: {
    code?: string;
    message?: string;
    details?: string[];
  };
};

export class ApiClientError extends Error {
  readonly status: number;
  readonly code?: string;
  readonly details?: string[];

  constructor(status: number, message: string, code?: string, details?: string[]) {
    super(message);
    this.name = "ApiClientError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

async function apiRequest<T>(path: string, init: RequestInit = {}) {
  const response = await fetch(path, {
    ...init,
    cache: "no-store",
    credentials: "include",
    headers: {
      "content-type": "application/json",
      ...init.headers,
    },
  });

  if (!response.ok) {
    let body: ApiErrorBody | null = null;
    try {
      body = (await response.json()) as ApiErrorBody;
    } catch {
      body = null;
    }

    throw new ApiClientError(
      response.status,
      body?.error?.message ?? "Nao foi possivel concluir a requisicao.",
      body?.error?.code,
      body?.error?.details,
    );
  }

  return (await response.json()) as T;
}

export function getAuthSession() {
  return apiRequest<{ configured: boolean; user: AuthUser | null }>("/api/auth/session", {
    method: "GET",
  });
}

export function signIn(email: string, password: string) {
  return apiRequest<{ user: AuthUser | null }>("/api/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
}

export function signUp(email: string, password: string) {
  return apiRequest<{ user: AuthUser | null; requiresEmailConfirmation: boolean }>("/api/auth/signup", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
}

export function resendConfirmation(email: string) {
  return apiRequest<{ ok: true }>("/api/auth/resend-confirmation", {
    method: "POST",
    body: JSON.stringify({ email }),
  });
}

export function signOutRequest() {
  return apiRequest<{ ok: true }>("/api/auth/logout", {
    method: "POST",
    body: JSON.stringify({}),
  });
}

export function fetchAppData() {
  return apiRequest<AppData>("/api/app-data", {
    method: "GET",
  });
}

export function requestAppAction<TPayload extends Record<string, unknown>>(action: string, payload: TPayload) {
  return apiRequest<{ ok: true; result: unknown }>("/api/actions", {
    method: "POST",
    body: JSON.stringify({ action, payload }),
  });
}
