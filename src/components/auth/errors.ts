import type { Messages } from "@/lib/utils/messages";
import type { AuthErrorReason } from "@/types/auth";

export function errorLine(messages: Messages, reason: AuthErrorReason): string {
  return messages.auth.errors[reason === "unverified" ? "unknown" : reason];
}
