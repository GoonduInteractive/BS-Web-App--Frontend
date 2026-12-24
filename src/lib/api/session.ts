import { z } from "zod";

import { ApiError, apiRequest } from "./client";

// Tokens are kept in localStorage, the site has no server of its own. bs.auth is the session;
// bs.auth.pending holds the pair sign-up returns until the email is confirmed.
export const tokensSchema = z
  .object({ access_token: z.string().min(1), refresh_token: z.string().min(1) })
  .transform((t) => ({ access: t.access_token, refresh: t.refresh_token }));

export type Tokens = z.output<typeof tokensSchema>;
type Pending = Tokens & { email: string };

const SESSION_KEY = "bs.auth";
const PENDING_KEY = "bs.auth.pending";

export const readTokens = () => read<Tokens>(SESSION_KEY);
export const saveTokens = (tokens: Tokens) => write(SESSION_KEY, tokens);
export const clearTokens = () => remove(SESSION_KEY);

export const readPending = () => read<Pending>(PENDING_KEY);
export const savePending = (pending: Pending) => write(PENDING_KEY, pending);
export const clearPending = () => remove(PENDING_KEY);

let refreshing: Promise<Tokens> | null = null;

function refresh(token: string): Promise<Tokens> {
  refreshing ??= apiRequest("POST", "/v1/auth/refresh", tokensSchema, { body: { token } })
    .then((tokens) => {
      saveTokens(tokens);
      return tokens;
    })
    .catch(() => {
      clearTokens();
      throw new ApiError(401, "Session ended");
    })
    .finally(() => {
      refreshing = null;
    });
  return refreshing;
}

export async function authedRequest<S extends z.ZodType>(
  method: Parameters<typeof apiRequest>[0],
  path: string,
  schema: S,
  body?: unknown,
  tokens: Tokens | null = readTokens(),
): Promise<z.output<S>> {
  if (!tokens) throw new ApiError(401, "Not signed in");
  try {
    return await apiRequest(method, path, schema, { body, token: tokens.access });
  } catch (e) {
    if (!(e instanceof ApiError && e.status === 401)) throw e;
    const fresh = await refresh(tokens.refresh);
    return apiRequest(method, path, schema, { body, token: fresh.access });
  }
}

export function authedKeepalive(method: "POST" | "PATCH" | "PUT", path: string, body: unknown): void {
  const tokens = readTokens();
  const base = process.env.NEXT_PUBLIC_API_URL;
  if (!tokens || !base) return;
  fetch(new URL(path, base), {
    method,
    keepalive: true,
    headers: { "Content-Type": "application/json", Accept: "application/json", Authorization: `Bearer ${tokens.access}` },
    body: JSON.stringify(body),
  }).catch(() => {});
}

function read<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key);
    return raw === null ? null : (JSON.parse(raw) as T);
  } catch {
    return null;
  }
}

function write(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // storage unavailable, session lives until reload
  }
}

function remove(key: string) {
  try {
    localStorage.removeItem(key);
  } catch {
    // storage unavailable
  }
}
