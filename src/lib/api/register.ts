import axios, { isAxiosError } from "axios";

import type { Registration, RegistrationResult } from "@/types/register";

export class RegistrationError extends Error {
  constructor(
    public readonly reason: "unconfigured" | "rejected" | "network" | "malformed",
    message?: string,
  ) {
    super(message ?? reason);
    this.name = "RegistrationError";
  }
}

const ENDPOINT = process.env.NEXT_PUBLIC_REGISTER_ENDPOINT;

export async function submitRegistration(registration: Registration): Promise<RegistrationResult> {
  if (!ENDPOINT) throw new RegistrationError("unconfigured", "NEXT_PUBLIC_REGISTER_ENDPOINT is not set");

  const body = new URLSearchParams(registration);

  let data: unknown;
  try {
    ({ data } = await axios.post<unknown>(ENDPOINT, body, { timeout: 15_000 }));
  } catch (error) {
    if (isAxiosError(error) && error.response) throw new RegistrationError("network", error.message);
    return confirmBlind(ENDPOINT, body);
  }

  if (!isReply(data)) throw new RegistrationError("malformed", "The endpoint did not answer with { ok }");
  if (!data.ok) throw new RegistrationError("rejected", data.error);

  return { ok: true, duplicate: data.duplicate === true, read: true };
}

async function confirmBlind(endpoint: string, body: URLSearchParams): Promise<RegistrationResult> {
  try {
    await fetch(endpoint, { method: "POST", mode: "no-cors", body, signal: AbortSignal.timeout(15_000) });
  } catch (error) {
    throw new RegistrationError("network", String(error));
  }
  return { ok: true, duplicate: false, read: false };
}

type Reply = { ok: boolean; duplicate?: boolean; error?: string };

function isReply(value: unknown): value is Reply {
  return typeof value === "object" && value !== null && typeof (value as { ok?: unknown }).ok === "boolean";
}
