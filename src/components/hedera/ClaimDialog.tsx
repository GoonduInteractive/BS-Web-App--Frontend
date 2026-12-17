"use client";

import { useState } from "react";

import { AssetArt, Busy, HashscanLink, Stopped } from "@/components/hedera/bits";
import { BracketButton } from "@/components/ui/BracketButton";
import { TornDialog } from "@/components/ui/TornDialog";
import { useClaim, useRefreshHedera, useWalletLink } from "@/hooks/useHedera";
import { ApiError } from "@/lib/api/client";
import { isAssociated, requestClaim } from "@/lib/api/hedera";
import { walletName } from "@/lib/hedera/format";
import type { Messages } from "@/lib/utils/messages";
import { WalletError, walletFor } from "@/lib/wallet";
import type { HederaAsset } from "@/types/hedera";

/**
 * `rejected`, `mismatch`, `unassociated`: the approval stopped, and the player stays on it to try again.
 * `unearned`: the API has no award of this trophy left to claim, which trying again won't change.
 */
type Phase = "intro" | "associate" | "associating" | "rejected" | "mismatch" | "unassociated" | "sending" | "failed" | "unearned";

/**
 * Claiming a free exclusive or an earned trophy (the doc's screen 10, flow C), on the paper sheet
 * SHARE YOUR THOUGHTS uses: claim; approve the collection in the wallet's own
 * provider if it hasn't (a Magic wallet associates by itself); then the mint
 * queue, watched until it's confirmed or failed, with a retry.
 */
export function ClaimDialog({
  asset,
  open,
  onClose,
  messages,
}: {
  asset: HederaAsset;
  open: boolean;
  onClose: () => void;
  messages: Messages;
}) {
  const t = messages.hedera.claim;
  const link = useWalletLink();
  const refresh = useRefreshHedera();
  const [phase, setPhase] = useState<Phase>("intro");
  const [claimId, setClaimId] = useState<string | null>(null);
  const job = useClaim(claimId);
  const wallet = link.data;
  // "HashPack" or "Magic": where the player approves the collection.
  const provider = wallet ? walletName(wallet.provider, messages) : "";

  // The mint's own word decides once it's under way.
  const mint = phase === "sending" && claimId ? job.data?.status : undefined;
  const done = mint === "confirmed";
  const failed = phase === "failed" || mint === "failed";

  const send = async () => {
    setClaimId(null);
    setPhase("sending");
    try {
      setClaimId((await requestClaim(asset.id)).id);
      void refresh();
    } catch (e) {
      setPhase(asset.access === "earned" && e instanceof ApiError && e.status === 400 && /earned/i.test(e.message) ? "unearned" : "failed");
    }
  };

  // Whether the wallet has the collection is the backend's to say (it reads the chain): asked when
  // CLAIM is pressed, rather than asking for an approval the wallet already gave. When it can't
  // say, a wallet made with automatic association (Magic) goes straight to the claim. So does an
  // exclusive whose collection the API doesn't name (trophies): there's nothing to approve by.
  const [checking, setChecking] = useState(false);
  const claim = async () => {
    if (!wallet || checking) return;
    setChecking(true);
    const known = asset.tokenId ? await isAssociated(asset.tokenId).catch(() => null) : null;
    setChecking(false);
    const associated = !asset.tokenId || (known ?? wallet.autoAssociation);
    if (associated) void send();
    else setPhase("associate");
  };

  const associate = async () => {
    if (!wallet) return;
    setPhase("associating");
    try {
      await walletFor(wallet.provider).associate(wallet.accountId, [asset.tokenId]);
      await send();
    } catch (e) {
      const reason = e instanceof WalletError ? e.reason : "failed";
      setPhase(reason === "rejected" ? "rejected" : reason === "mismatch" ? "mismatch" : "unassociated");
    }
  };

  const close = () => {
    onClose();
    setPhase("intro");
    setClaimId(null);
    void refresh();
  };

  const title = "font-display text-ink text-section-heading font-semibold tracking-[-0.058em] uppercase";
  const body = "text-ash font-body text-body mt-3";

  return (
    <TornDialog
      open={open}
      onClose={close}
      label={t.label}
      closeLabel={t.close}
      maxWidthClassName="max-w-[42rem]"
      className="px-6 pt-16 pb-14 text-center sm:px-20 sm:pt-[4.5rem] sm:pb-20"
    >
      <AssetArt asset={asset} sizes="160px" className="mx-auto max-w-40" />

      {done ? (
        <>
          <h2 className={`${title} mt-8`}>{t.doneTitle}</h2>
          <p className={body}>{t.doneBody.replace("{name}", asset.name)}</p>
          {job.data?.txId ? (
            <HashscanLink kind="transaction" value={job.data.txId} label={messages.hedera.viewOnHashscan} tone="light" className="mt-5" />
          ) : null}
          <div className="mt-8 flex justify-center">
            <BracketButton tone="ink" field="light" onClick={close} className="px-4.75 py-4.75 leading-none tracking-normal">
              {t.done}
            </BracketButton>
          </div>
        </>
      ) : phase === "associate" || phase === "associating" || phase === "rejected" || phase === "mismatch" || phase === "unassociated" ? (
        <>
          <h2 className={`${title} mt-8`}>{t.associateTitle}</h2>
          <p className={body}>{t.associateBody.replace("{family}", asset.familyName.toLowerCase()).replace("{wallet}", provider)}</p>
          <div className="mt-8 flex flex-col items-center gap-5">
            {phase === "associating" ? (
              <Busy tone="light">{t.associating.replace("{wallet}", provider)}</Busy>
            ) : (
              <BracketButton tone="ink" field="light" onClick={() => void associate()} className="px-4.75 py-4.75 leading-none tracking-normal">
                {phase === "associate" ? t.associate.replace("{wallet}", provider.toUpperCase()) : messages.hedera.retry}
              </BracketButton>
            )}
            {phase === "rejected" ? <Stopped>{t.rejected}</Stopped> : null}
            {phase === "mismatch" ? <Stopped>{messages.hedera.mismatch.replace("{account}", wallet?.accountId ?? "")}</Stopped> : null}
            {phase === "unassociated" ? <Stopped>{messages.hedera.error}</Stopped> : null}
          </div>
        </>
      ) : (
        <>
          <h2 className={`${title} mt-8`}>{t.title.replace("{name}", asset.name)}</h2>
          <p className={body}>{(asset.access === "earned" ? t.introEarned : t.intro).replace("{account}", wallet?.accountId ?? "")}</p>
          <div className="mt-8 flex flex-col items-center gap-5">
            {phase === "unearned" ? (
              <Stopped>{t.notEarned}</Stopped>
            ) : phase === "sending" && !failed ? (
              <Busy tone="light">{t.minting}</Busy>
            ) : (
              <BracketButton
                tone="ink"
                field="light"
                onClick={failed ? () => void send() : () => void claim()}
                disabled={!wallet || checking}
                aria-busy={checking || undefined}
                className="px-4.75 py-4.75 leading-none tracking-normal"
              >
                {failed ? messages.hedera.retry : t.go}
              </BracketButton>
            )}
            {failed ? <Stopped>{t.failed}</Stopped> : null}
          </div>
        </>
      )}
    </TornDialog>
  );
}
