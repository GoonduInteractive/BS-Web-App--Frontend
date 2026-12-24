import { z } from "zod";

import { ApiError } from "./client";
import { authedRequest } from "./session";

const initReply = z.object({
  free: z.boolean().default(false),
  payment_url: z.string().nullish(),
  authorization_url: z.string().nullish(),
});

export type PaymentProvider = "paystack" | "nowpayments";

export async function startPayment(
  purpose: "order" | "tournament_entry" | "hedera_order",
  productId: string,
  callbackUrl: string,
  provider?: PaymentProvider,
): Promise<string> {
  const reply = await authedRequest("POST", "/v1/payments/init", initReply, {
    product_id: productId,
    callback_url: callbackUrl,
    purpose,
    ...(provider && { provider }),
  });
  if (reply.free) return callbackUrl;
  const checkoutPage = reply.payment_url ?? reply.authorization_url;
  if (!checkoutPage) throw new ApiError(502, "POST /v1/payments/init: no checkout page in the reply");
  return checkoutPage;
}
