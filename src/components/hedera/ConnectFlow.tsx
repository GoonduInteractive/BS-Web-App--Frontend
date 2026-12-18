"use client";

import { ArrowLeft, ArrowRight, CheckCircle2, Mail, QrCode, Wallet, WandSparkles } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useId, useRef, useState, type FormEvent } from "react";

import { ArtPanel, Busy, Notice, PublicNote, Stopped } from "@/components/hedera/bits";
import { PairingCode } from "@/components/hedera/PairingCode";
import { CTA, FIGURE, OUTLINE_BUTTON, PANEL, QUIET, TEXT_LINK, TILE } from "@/components/hedera/styles";
import { BracketButton } from "@/components/ui/BracketButton";
import { useRefreshHedera, useWalletLink } from "@/hooks/useHedera";
import { createLinkChallenge, linkWallet } from "@/lib/api/hedera";
import { walletName } from "@/lib/hedera/format";
import { safeNext } from "@/lib/hedera/links";
import type { Messages } from "@/lib/utils/messages";
import { WALLETS_READY, WalletError, walletFor, type Pairing } from "@/lib/wallet";
import { said } from "@/lib/wallet/encoding";
import type { PendingLink } from "@/types/hedera";

/**
 * What actually stopped a step, in the wallet's or the API's own words
 * (2026-12-11): shown small under the message, so a player or the team can
 * say what broke instead of "something went wrong".
 */
function detailOf(e: unknown): string | null {
  const inner = e instanceof WalletError ? e.cause : e;
  if (inner === undefined || inner === null) return null;
  const text = said(inner).replace(/\s+/g, " ").trim();
  return text ? text.slice(0, 240) : null;
}

/** Magic is reached two ways: making a first wallet (door 1), or connecting one the player already has (door 2). */
type MagicIntent = "create" | "connect";

type Step =
  | { at: "choose" }
  | { at: "provider" }
  /** `pairing`: the code once WalletConnect has one; `extension`: pairing through the browser extension instead. */
  | { at: "hashpack"; phase: "pairing" | "rejected" | "timeout" | "unreachable" | "error"; pairing: Pairing | null; extension: boolean }
  | { at: "magic"; intent: MagicIntent; phase: "choose" | "working" | "failed" | "error" }
  | { at: "confirm"; account: PendingLink; phase: "ready" | "signing" | "checking" | "rejected" | "mismatch" | "failed" }
  | { at: "done" };

/**
 * Linking a wallet (the doc's screens 3 to 6, flow B): two doors, IN THIS
 * ORDER (the PM, 2026-12-01: "assume they are not experienced users... nudge
 * clueless and new users to use Magic"):
 *
 * 1. NEW WALLET, the big one, marked as the place to start: only for players
 *    with no wallet at all (the human, 2026-12-01). Magic makes one from their
 *    email: no app, no extension, no seed phrase.
 * 2. I HAVE A HEDERA WALLET, the quieter one beside it, for every wallet that
 *    already exists: it asks which provider it's with, then pairs HashPack or
 *    signs in to Magic.
 *
 * (Underneath, a Magic sign-in returns the wallet that email already has, or
 * makes one; door 1 and door 2's Magic differ only in their words.)
 *
 * Either way the player sees the account ID the wallet answered with and
 * confirms it; ONLY THEN is the backend's challenge issued, signed and
 * verified, in one go (the backend dev, 2026-12-04: it expires quickly, and a
 * new one sets an already verified link back to pending, so it's never asked
 * for ahead of time). Done once - after this the player only signs when HBAR
 * leaves the wallet.
 *
 * The wallets are `lib/wallet`'s: HashPack and Magic live, the mock ones in
 * mock mode. Live without both keys (`WALLETS_READY`), the page says linking
 * isn't on yet rather than failing at the first step.
 */
export function ConnectFlow({ messages, locale }: { messages: Messages; locale: string }) {
  const t = messages.hedera.connect;
  const next = safeNext(useSearchParams().get("next"), locale);
  const link = useWalletLink();
  const refresh = useRefreshHedera();
  const [step, setStep] = useState<Step>({ at: "choose" });
  // What the wallet or the API said when a step broke (`detailOf`); cleared when the next try starts.
  const [detail, setDetail] = useState<string | null>(null);
  const shownDetail = detail ? <p className={`${QUIET} mt-2 max-w-[36rem] break-words`}>{t.detail.replace("{detail}", detail)}</p> : null;
  // A flow left part-way (Back) must not land on a later screen when its wallet answers.
  const run = useRef(0);

  // Each wallet's code loads while the player reads the step that leads to it, so pressing
  // HashPack shows its code at once, and Magic's Google window opens on the press (a popup
  // opened seconds later is blocked).
  useEffect(() => {
    if (!WALLETS_READY) return;
    if (step.at === "provider") void walletFor("hashpack").prepare().catch(() => undefined);
    if (step.at === "magic") void walletFor("magic").prepare().catch(() => undefined);
  }, [step.at]);

  if (!WALLETS_READY) return <Notice icon={Wallet} title={t.unavailable.title} body={t.unavailable.body} />;

  const startHashpack = async (via?: "extension") => {
    const id = ++run.current;
    const live = () => run.current === id;
    setStep({ at: "hashpack", phase: "pairing", pairing: null, extension: via === "extension" });
    setDetail(null);
    try {
      const account = await walletFor("hashpack").connect({
        via,
        onPairing: (pairing) => live() && setStep({ at: "hashpack", phase: "pairing", pairing, extension: false }),
      });
      if (live()) setStep({ at: "confirm", account: { ...account, provider: "hashpack" }, phase: "ready" });
    } catch (e) {
      if (!live()) return;
      const reason = e instanceof WalletError ? e.reason : "failed";
      const phase = reason === "rejected" || reason === "timeout" || reason === "unreachable" ? reason : "error";
      if (phase === "error") setDetail(detailOf(e));
      setStep({ at: "hashpack", phase, pairing: null, extension: false });
    }
  };

  const startMagic = async (intent: MagicIntent, method: "google" | "email", email?: string) => {
    const id = ++run.current;
    const live = () => run.current === id;
    setStep({ at: "magic", intent, phase: "working" });
    setDetail(null);
    try {
      const account = await walletFor("magic").connect({ method, email });
      if (live()) setStep({ at: "confirm", account: { ...account, provider: "magic" }, phase: "ready" });
    } catch (e) {
      if (!live()) return;
      // Closing Magic's own code or Google window is a "no": back to the form, nothing to report.
      const reason = e instanceof WalletError ? e.reason : null;
      if (reason !== "rejected") setDetail(detailOf(e));
      setStep({ at: "magic", intent, phase: reason === "rejected" ? "choose" : reason ? "failed" : "error" });
    }
  };

  /** "Yes, link it": the challenge is issued now, signed by the wallet, and verified. */
  const confirm = async (account: PendingLink) => {
    const id = ++run.current;
    const at = (phase: Extract<Step, { at: "confirm" }>["phase"]) => {
      if (run.current === id) setStep({ at: "confirm", account, phase });
    };
    at("signing");
    setDetail(null);
    try {
      const challenge = await createLinkChallenge();
      const signature = await walletFor(account.provider).signChallenge(account.accountId, challenge);
      at("checking");
      await linkWallet(account, signature);
      await refresh();
      if (run.current === id) setStep({ at: "done" });
    } catch (e) {
      const reason = e instanceof WalletError ? e.reason : "failed";
      // A refused verify is the API's (ApiError): its own words say why the signature didn't pass.
      if (reason === "failed") setDetail(detailOf(e));
      at(reason === "rejected" ? "rejected" : reason === "mismatch" ? "mismatch" : "failed");
    }
  };

  /**
   * Leaves a step: anything its wallet was doing is dropped. Leaving a pairing
   * ends it; leaving "is this your wallet?" signs out of that wallet, so the
   * next try can pick another account.
   */
  const leave = (to: Step) => {
    run.current++;
    setDetail(null);
    if (step.at === "hashpack" || step.at === "confirm") {
      const provider = step.at === "confirm" ? step.account.provider : "hashpack";
      void walletFor(provider)
        .disconnect()
        .catch(() => undefined);
    }
    setStep(to);
  };
  const restart = () => leave({ at: "choose" });

  // Back goes up one level: door 2's wallets to its provider choice, everything else to the doors.
  const up: Step | null =
    step.at === "hashpack" || (step.at === "magic" && step.intent === "connect")
      ? { at: "provider" }
      : step.at === "provider" || step.at === "magic"
        ? { at: "choose" }
        : null;
  const back = up ? (
    <button type="button" onClick={() => leave(up)} className={`${TEXT_LINK} inline-flex items-center gap-2 no-underline`}>
      <ArrowLeft aria-hidden className="size-4" strokeWidth={1.75} />
      {t.back}
    </button>
  ) : null;

  if (step.at === "choose") {
    return (
      <div className="flex flex-col gap-6">
        {link.data ? <p className="text-menu-fg/85 font-body text-body max-w-[44rem]">{t.replaces.replace("{account}", link.data.accountId)}</p> : null}
        {/* A new wallet leads, marked as the place to start; an existing one is the quieter way in
            beside it (the PM, 2026-12-01). On a phone they stack in the same order. */}
        <div className="grid grid-cols-1 gap-6 md:grid-cols-[1.45fr_1fr] md:gap-8">
          <Door
            primary
            icon={WandSparkles}
            tag={t.newDoor.tag}
            title={t.newDoor.title}
            body={t.newDoor.body}
            cta={t.newDoor.cta}
            onClick={() => setStep({ at: "magic", intent: "create", phase: "choose" })}
          />
          <Door icon={Wallet} title={t.existingDoor.title} body={t.existingDoor.body} cta={t.existingDoor.cta} onClick={() => setStep({ at: "provider" })} />
        </div>
        <PublicNote messages={messages} className="max-w-[40rem]" />
      </div>
    );
  }

  if (step.at === "provider") {
    return (
      <ArtPanel art="connect">
        {back}
        <h2 className="font-display text-menu-fg mt-6 text-[2rem] leading-none font-semibold tracking-[-0.03em] uppercase">{t.choose.title}</h2>
        <p className="text-menu-fg/85 font-body text-body mt-3 max-w-[36rem]">{t.choose.body}</p>
        <ul className="mt-8 flex max-w-[36rem] flex-col gap-4">
          <li>
            <ProviderOption icon={Wallet} {...t.providers.hashpack} onClick={() => void startHashpack()} />
          </li>
          <li>
            <ProviderOption icon={WandSparkles} {...t.providers.magic} onClick={() => setStep({ at: "magic", intent: "connect", phase: "choose" })} />
          </li>
        </ul>
        <PublicNote messages={messages} className="mt-8 max-w-[36rem]" />
      </ArtPanel>
    );
  }

  if (step.at === "hashpack") {
    const p = t.pairing;
    const { pairing } = step;
    const stopped = step.phase === "rejected" || step.phase === "timeout" || step.phase === "unreachable" || step.phase === "error";
    return (
      <ArtPanel art="connect">
        {back}
        <h2 className="font-display text-menu-fg mt-6 text-[2rem] leading-none font-semibold tracking-[-0.03em] uppercase">{p.title}</h2>
        <div className="mt-8 flex flex-col gap-8 md:flex-row md:items-start md:gap-12">
          {/* Desktop: the pairing code to scan (the glyph, faint, until WalletConnect has one).
              Phone: WalletConnect's own sheet, which opens HashPack on this phone. */}
          <figure className="hidden shrink-0 md:block">
            <div aria-label={p.code} role="img" className="bg-menu-fg grid size-56 place-items-center rounded-lg">
              {pairing ? (
                <PairingCode uri={pairing.uri} className="text-ink size-52" />
              ) : (
                <QrCode aria-hidden className="text-ink size-44 opacity-25" strokeWidth={1} />
              )}
            </div>
            <figcaption className={`${QUIET} mt-3 max-w-56`}>{p.scan}</figcaption>
          </figure>
          <div className="md:hidden">
            <p className="text-menu-fg/85 font-body text-body">{p.openBody}</p>
            <button type="button" onClick={() => pairing?.openWallet()} className={`${OUTLINE_BUTTON} mt-4`} disabled={!pairing}>
              {p.open}
            </button>
          </div>

          <div className="min-w-0 flex-1 md:pt-2">
            {step.phase === "pairing" ? <Busy>{step.extension ? p.extensionWaiting : p.waiting}</Busy> : null}
            {/* HashPack's extension in this browser: pair there instead of scanning. */}
            {step.phase === "pairing" && pairing?.extension ? (
              <div className="mt-5 hidden md:block">
                <button type="button" onClick={() => void startHashpack("extension")} className={OUTLINE_BUTTON}>
                  {p.extension}
                </button>
              </div>
            ) : null}
            {stopped ? (
              <>
                <Stopped>
                  {step.phase === "rejected" ? p.rejected : step.phase === "timeout" ? p.timeout : step.phase === "unreachable" ? p.unreachable : messages.hedera.error}
                </Stopped>
                {step.phase === "error" ? shownDetail : null}
                <button type="button" onClick={() => void startHashpack()} className={`${OUTLINE_BUTTON} mt-5`}>
                  {messages.hedera.retry}
                </button>
              </>
            ) : null}
            <PublicNote messages={messages} className="mt-8 max-w-[30rem]" />
          </div>
        </div>
      </ArtPanel>
    );
  }

  if (step.at === "magic") {
    // The same sign-in either way; the words follow the door the player came in by.
    const { intent } = step;
    const m = intent === "create" ? { ...t.create, busy: t.create.creating } : { ...t.magic, busy: t.magic.signingIn };
    return (
      <ArtPanel art="connect">
        {back}
        <h2 className="font-display text-menu-fg mt-6 text-[2rem] leading-none font-semibold tracking-[-0.03em] uppercase">{m.title}</h2>
        <p className="text-menu-fg/85 font-body text-body mt-3 max-w-[36rem]">{m.body}</p>
        <MagicSignIn
          messages={messages}
          busy={step.phase === "working" ? m.busy : null}
          stopped={step.phase === "failed" ? m.failed : step.phase === "error" ? messages.hedera.error : null}
          onGoogle={() => void startMagic(intent, "google")}
          onEmail={(email) => void startMagic(intent, "email", email)}
          detail={step.phase === "failed" || step.phase === "error" ? detail : null}
        />
        <PublicNote messages={messages} className="mt-8 max-w-[30rem]" />
      </ArtPanel>
    );
  }

  if (step.at === "confirm") {
    const c = t.confirm;
    const { phase } = step;
    // Signing waits on the player in HashPack, so they may still start again; checking is the backend's.
    const signing = phase === "signing";
    const checking = phase === "checking";
    return (
      <ArtPanel art="connect">
        <h2 className="font-display text-menu-fg text-[2rem] leading-none font-semibold tracking-[-0.03em] uppercase">{c.title}</h2>
        <p className="text-menu-fg/85 font-body text-body mt-3 max-w-[36rem]">{c.body}</p>
        <dl className={`${TILE} mt-7 grid max-w-[36rem] grid-cols-1 gap-5 px-6 py-6 sm:grid-cols-[1fr_auto]`}>
          <div>
            <dt className={QUIET}>{c.account}</dt>
            <dd className={`${FIGURE} mt-2 text-[2.25rem] tracking-[-0.02em] break-all`}>{step.account.accountId}</dd>
          </div>
          <div>
            <dt className={QUIET}>{c.wallet}</dt>
            <dd className="text-menu-fg font-body text-body mt-2">{walletName(step.account.provider, messages)}</dd>
          </div>
        </dl>
        <PublicNote messages={messages} className="mt-6 max-w-[36rem]" />
        {signing ? <Busy className="mt-6">{step.account.provider === "magic" ? c.linking : t.pairing.signing}</Busy> : null}
        {checking ? <Busy className="mt-6">{t.pairing.checking}</Busy> : null}
        {phase === "rejected" ? <Stopped className="mt-6">{t.pairing.rejected}</Stopped> : null}
        {phase === "mismatch" ? <Stopped className="mt-6">{messages.hedera.mismatch.replace("{account}", step.account.accountId)}</Stopped> : null}
        {phase === "failed" ? <Stopped className="mt-6">{messages.hedera.error}</Stopped> : null}
        {phase === "failed" ? shownDetail : null}
        <div className="mt-8 flex flex-wrap items-center gap-x-8 gap-y-5">
          <BracketButton onClick={() => void confirm(step.account)} disabled={signing || checking} aria-busy={signing || checking || undefined} className={CTA}>
            {c.yes}
          </BracketButton>
          <button type="button" onClick={restart} disabled={checking} className={TEXT_LINK}>
            {c.no}
          </button>
        </div>
      </ArtPanel>
    );
  }

  return (
    <ArtPanel art="connect">
      <CheckCircle2 aria-hidden className="text-gild size-12" strokeWidth={1.5} />
      <h2 className="font-display text-menu-fg mt-6 text-[2rem] leading-none font-semibold tracking-[-0.03em] uppercase">{t.done.title}</h2>
      <p className="text-menu-fg/85 font-body text-body mt-3 max-w-[36rem]">{t.done.body}</p>
      <div className="mt-8 flex flex-wrap items-center gap-x-8 gap-y-5">
        <BracketButton href={next ?? `/${locale}/hedera/exclusives`} className={CTA}>
          {next ? t.done.continue : t.done.claim}
        </BracketButton>
        <Link href={`/${locale}/hedera/hub`} className={TEXT_LINK}>
          {t.done.hub}
        </Link>
      </div>
    </ArtPanel>
  );
}

/**
 * One provider on door 2's "which wallet do you use?" step: the whole row is
 * the button. Square and outlined, like the checkout's delivery choices; the
 * two are equal, so both carry the gold mark.
 */
function ProviderOption({ icon: Icon, name, body, onClick }: { icon: typeof Wallet; name: string; body: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="group border-menu-fg/33 hover:border-menu-fg/70 hover:bg-menu-fg/5 focus-visible:outline-signal ease-gate flex w-full cursor-pointer items-center gap-5 border px-5 py-5 text-left transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2"
    >
      <span className="bg-gild grid size-11 shrink-0 place-items-center rounded-sm">
        <Icon aria-hidden className="text-ink size-5.5" strokeWidth={1.75} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="font-display text-menu-fg block text-[1.5rem] leading-none font-semibold tracking-[-0.02em] uppercase">{name}</span>
        <span className="text-menu-fg/70 font-body text-body-sm mt-1.5 block leading-snug">{body}</span>
      </span>
      <ArrowRight
        aria-hidden
        className="text-menu-fg ease-gate size-5 shrink-0 transition-transform duration-200 group-hover:translate-x-0.5 motion-reduce:group-hover:translate-x-0"
        strokeWidth={1.75}
      />
    </button>
  );
}

/**
 * One way in. The `primary` one (a new wallet, with Magic) carries the red
 * bracket button, the gold mark and the "start here" tag; the other (a wallet
 * you already have) is quieter: an outline button and a plain mark, so the
 * two never read as equal choices.
 * Lucide stands in for each provider's logo until the logos are delivered.
 *
 * Template strings, not `cn()`: tailwind-merge reads `text-body` as a colour
 * and would drop the body's own colour beside it.
 */
function Door({
  icon: Icon,
  tag,
  title,
  body,
  cta,
  onClick,
  primary = false,
}: {
  icon: typeof Wallet;
  /** A short label beside the mark, saying who this door is for. */
  tag?: string;
  title: string;
  body: string;
  cta: string;
  onClick: () => void;
  primary?: boolean;
}) {
  return (
    <section className={`${PANEL} flex flex-col ${primary ? "" : "bg-pitch/60 border-menu-fg/12 border"}`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className={`grid size-11 place-items-center rounded-sm ${primary ? "bg-gild" : "border-menu-fg/35 border"}`}>
          <Icon aria-hidden className={`size-5.5 ${primary ? "text-ink" : "text-menu-fg"}`} strokeWidth={1.75} />
        </span>
        {tag ? (
          <span className="border-gild/70 text-gild font-body inline-flex items-center border px-2.5 py-1.5 text-[0.75rem] leading-none tracking-[0.08em] uppercase">
            {tag}
          </span>
        ) : null}
      </div>
      <h2
        className={`font-display text-menu-fg mt-7 leading-none font-semibold tracking-[-0.03em] uppercase ${primary ? "text-[2.25rem]" : "text-[1.5rem]"}`}
      >
        {title}
      </h2>
      <p className={`font-body mt-3 flex-1 ${primary ? "text-menu-fg/85 text-body" : "text-menu-fg/70 text-body-sm"}`}>{body}</p>
      <div className="mt-8">
        {primary ? (
          <BracketButton onClick={onClick} className={CTA}>
            {cta}
          </BracketButton>
        ) : (
          <button type="button" onClick={onClick} className={OUTLINE_BUTTON}>
            {cta}
          </button>
        )}
      </div>
    </section>
  );
}

/**
 * Magic's sign-in, in one box (the human, 2026-12-01: "come up with a better
 * ui for it"). No frame draws it; it borrows the sign-in frame's order and
 * fills: the email first, its red button joined to the field; an "or" rule;
 * then Google in the frame's coal social-button fill. Square throughout, like
 * the site's buttons. Busy, the box holds the status line in place of the
 * form; a failure sits at its top, the email still filled in.
 *
 * The sign-in frame's Google "G" is not in the repo, so the button is words
 * only until the mark is delivered. FLAGGED.
 */
function MagicSignIn({
  messages,
  busy,
  stopped,
  detail,
  onGoogle,
  onEmail,
}: {
  messages: Messages;
  /** The status line while Magic works, or null. */
  busy: string | null;
  /** Why the last try stopped, or null. */
  stopped: string | null;
  /** What Magic itself said, shown under it (`detailOf`). */
  detail: string | null;
  onGoogle: () => void;
  onEmail: (email: string) => void;
}) {
  const t = messages.hedera.connect.create;
  const id = useId();
  const [email, setEmail] = useState("");
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const address = email.trim();
    if (address.includes("@")) onEmail(address);
  };

  return (
    <div className="border-smoke mt-8 max-w-[30rem] border px-5 py-6 sm:px-7 sm:py-7">
      {busy ? (
        <Busy className="py-6">{busy}</Busy>
      ) : (
        <>
          {stopped ? <Stopped className={detail ? "mb-1.5" : "mb-5"}>{stopped}</Stopped> : null}
          {stopped && detail ? <p className={`${QUIET} mb-5 break-words`}>{messages.hedera.connect.detail.replace("{detail}", detail)}</p> : null}
          <form onSubmit={submit}>
            <label htmlFor={id} className="text-menu-fg font-body block text-[0.8125rem] leading-[1.2]">
              {t.emailLabel}
            </label>
            <div className="mt-2.5 flex flex-col gap-3 sm:flex-row sm:gap-0">
              <input
                id={id}
                type="email"
                autoComplete="email"
                required
                placeholder={t.emailPlaceholder}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                aria-describedby={`${id}-hint`}
                className="border-smoke text-menu-fg placeholder:text-menu-fg/45 font-body focus-visible:border-menu-fg/70 focus-visible:outline-signal h-12 min-w-0 border bg-transparent sm:flex-1 px-4 text-[0.9375rem] focus-visible:outline-2 focus-visible:-outline-offset-1 sm:border-r-0"
              />
              <button
                type="submit"
                className="bg-signal hover:bg-ember text-menu-fg font-body focus-visible:outline-signal ease-gate group inline-flex h-12 shrink-0 cursor-pointer items-center justify-center gap-2.5 px-5 text-[0.9375rem] leading-none transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2"
              >
                {t.email}
                <ArrowRight
                  aria-hidden
                  className="ease-gate size-4 transition-transform duration-200 group-hover:translate-x-0.5 motion-reduce:group-hover:translate-x-0"
                  strokeWidth={1.75}
                />
              </button>
            </div>
            <p id={`${id}-hint`} className={`${QUIET} mt-3 flex gap-2`}>
              <Mail aria-hidden className="mt-px size-4 shrink-0" strokeWidth={1.75} />
              {t.emailHint}
            </p>
          </form>

          <p className="my-6 flex items-center gap-4">
            <span aria-hidden className="bg-menu-fg/15 h-px flex-1" />
            <span className={`${QUIET} tracking-[0.08em] uppercase`}>{t.or}</span>
            <span aria-hidden className="bg-menu-fg/15 h-px flex-1" />
          </p>

          <button
            type="button"
            onClick={onGoogle}
            className="bg-coal border-smoke hover:border-menu-fg/70 hover:bg-ash text-menu-fg font-body focus-visible:outline-signal ease-gate inline-flex h-12 w-full cursor-pointer items-center justify-center border px-5 text-[0.9375rem] leading-none transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            {t.google}
          </button>
        </>
      )}
    </div>
  );
}
