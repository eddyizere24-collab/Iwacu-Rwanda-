/**
 * src/leaders/ui/apiClient.ts
 * Thin client for the section 13 API. Every response follows the
 * { ok: true, data } / { ok: false, error } envelope.
 */

export interface ApiError {
  code: string;
  message_rw: string;
  message_en: string;
  existing_leader_id?: string;
}

export type ApiResult<T> = { ok: true; data: T } | { ok: false; error: ApiError };

const BASE = "/api/abayobozi";

async function request<T>(path: string, init?: RequestInit): Promise<ApiResult<T>> {
  let res: Response;
  try {
    res = await fetch(`${BASE}${path}`, {
      ...init,
      credentials: "include",
      headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) },
    });
  } catch {
    return {
      ok: false,
      error: { code: "offline", message_rw: "Nta interineti.", message_en: "No internet connection." },
    };
  }
  let body: unknown;
  try {
    body = await res.json();
  } catch {
    return {
      ok: false,
      error: { code: "server_error", message_rw: "Habayeho ikibazo.", message_en: "Something went wrong." },
    };
  }
  return body as ApiResult<T>;
}

export const api = {
  get: <T>(path: string) => request<T>(path, { method: "GET" }),
  post: <T>(path: string, body?: unknown) => request<T>(path, { method: "POST", body: body ? JSON.stringify(body) : undefined }),
  patch: <T>(path: string, body?: unknown) => request<T>(path, { method: "PATCH", body: body ? JSON.stringify(body) : undefined }),
  del: <T>(path: string) => request<T>(path, { method: "DELETE" }),
};
