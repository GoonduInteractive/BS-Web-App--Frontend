import axios, { isAxiosError } from "axios";
import { z } from "zod";

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
    public readonly code?: string,
    public readonly body?: unknown,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

const BASE_URL = process.env.NEXT_PUBLIC_API_URL;

const http = axios.create({ baseURL: BASE_URL, timeout: 90_000, headers: { Accept: "application/json" } });

const envelope = z.object({ data: z.unknown() });
const refusal = z.object({ message: z.string(), code: z.string().optional() });

type Method = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

export async function apiRequest<S extends z.ZodType>(
  method: Method,
  path: string,
  schema: S,
  { body, token }: { body?: unknown; token?: string } = {},
): Promise<z.output<S>> {
  if (!BASE_URL) throw new ApiError(0, `${method} ${path}: NEXT_PUBLIC_API_URL is not set`);

  let reply: unknown;
  try {
    reply = (
      await http.request({
        method,
        url: path,
        data: body,
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      })
    ).data;
  } catch (e) {
    if (!isAxiosError(e)) throw e;
    const refused = refusal.safeParse(e.response?.data);
    const status = e.response?.status ?? 0;
    throw new ApiError(status, refused.success ? refused.data.message : e.message, refused.data?.code, e.response?.data);
  }

  const data = schema.safeParse(envelope.safeParse(reply).data?.data);
  if (!data.success) {
    const issue = data.error.issues[0];
    throw new ApiError(502, `${method} ${path}: unexpected reply at ${issue?.path.join(".") || "data"}: ${issue?.message}`);
  }
  return data.data;
}

export function apiGet<S extends z.ZodType>(path: string, schema: S): Promise<z.output<S>> {
  return apiRequest("GET", path, schema);
}

// API amounts are in kobo
export const fromMinor = (minor: number) => minor / 100;

// Some players used their email as their Gamer ID, never show that publicly.
export function publicHandle(username?: string | null, gamePlayerId?: string | null): string | null {
  if (username) return username;
  if (gamePlayerId && !gamePlayerId.includes("@")) return gamePlayerId;
  return null;
}
