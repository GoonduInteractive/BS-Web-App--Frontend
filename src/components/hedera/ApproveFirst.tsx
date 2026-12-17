"use client";

import type { ReactNode } from "react";

import { Busy, HashscanLink, Stopped } from "@/components/hedera/bits";
import { CTA, QUIET } from "@/components/hedera/styles";
import { BracketButton } from "@/components/ui/BracketButton";
import { useCollectionApproval } from "@/hooks/useCollectionApproval";
import type { Collection } from "@/lib/hedera/collections";
import { walletName } from "@/lib/hedera/format";
import type { Messages } from "@/lib/utils/messages";

/**
 * Stands where a payment button goes, and gives way to it (`children`) once the
 * linked wallet can receive what's being bought: paid for first, an exclusive
 * the wallet hadn't allowed couldn't be sent. The player presses to pay
 * themselves afterwards; nothing moves on to the payment page on its own.
 */
export function ApproveFirst({
  collections,
  name,
  messages,
  children,
}: {
  collections: readonly Collection[];
  /** What's being bought, as the player knows it. */
  name: string;
  messages: Messages;
  children: ReactNode;
}) {
  const t = messages.hedera.checkout.approve;
  const { wallet, checking, missing, step, approve } = useCollectionApproval(collections);

  if (checking) return <div aria-busy className="h-14" />;
  if (!wallet || !missing.length) {
    return (
      <>
        {step === "done" ? (
          <p role="status" className={`${QUIET} mb-5`}>
            {t.done}
          </p>
        ) : null}
        {children}
      </>
    );
  }

  const provider = walletName(wallet.provider, messages);
  const many = missing.length > 1;
  const again = step !== "ask";

  return (
    <div className="max-w-[34rem]">
      <h3 className="font-display text-menu-fg text-[1.5rem] leading-none font-semibold tracking-[-0.03em] uppercase">{many ? t.titleMany : t.title}</h3>
      <p className="text-menu-fg/85 font-body text-body mt-2.5">
        {(many ? t.bodyMany : t.body).replace("{name}", name).replace("{collection}", missing[0]?.name ?? "").replace("{wallet}", provider)}
      </p>
      <ul className="mt-5 flex flex-col gap-2">
        {missing.map((c) => (
          <li key={c.tokenId} className="text-menu-fg font-body text-body-sm flex flex-wrap items-baseline gap-x-3 gap-y-1">
            {c.name}
            <HashscanLink kind="token" value={c.tokenId} label={c.tokenId} />
          </li>
        ))}
      </ul>
      <div className="mt-7">
        {step === "approving" ? (
          <Busy>{messages.hedera.claim.associating.replace("{wallet}", provider)}</Busy>
        ) : step === "confirming" ? (
          <Busy>{t.confirming}</Busy>
        ) : (
          <BracketButton onClick={() => void approve()} className={CTA}>
            {again ? messages.hedera.retry : messages.hedera.claim.associate.replace("{wallet}", provider.toUpperCase())}
          </BracketButton>
        )}
        {step === "rejected" ? <Stopped className="mt-4">{t.rejected}</Stopped> : null}
        {step === "unconfirmed" ? <Stopped className="mt-4">{t.unconfirmed}</Stopped> : null}
        {step === "mismatch" ? <Stopped className="mt-4">{messages.hedera.mismatch.replace("{account}", wallet.accountId)}</Stopped> : null}
        {step === "failed" ? <Stopped className="mt-4">{messages.hedera.error}</Stopped> : null}
      </div>
    </div>
  );
}
