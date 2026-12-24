"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { LockKeyhole } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useId, useRef, useState } from "react";

import { useAuth } from "@/components/auth/AuthProvider";
import { BracketButton } from "@/components/ui/BracketButton";
import { Dropdown } from "@/components/ui/Dropdown";
import { InfoTip } from "@/components/ui/InfoTip";
import { TornDialog } from "@/components/ui/TornDialog";
import { MY_PROFILE, useMyProfile } from "@/hooks/useMyProfile";
import { ApiError } from "@/lib/api/client";
import { enterTournament, entryKey, exclusiveRequired, exclusivesUnchecked, getMyEntry, payEntryFee } from "@/lib/api/entries";
import { setMyRegion } from "@/lib/api/player";
import { GLOBAL_REGION, getPlayerRegions } from "@/lib/api/regions";
import { authHref } from "@/lib/utils/auth-links";
import type { Locale } from "@/lib/utils/locales";
import type { Messages } from "@/lib/utils/messages";
import { formatPrice } from "@/lib/utils/price";
import type { Tournament } from "@/types/tournament";

export function RegisterFlow({
  tournament,
  messages,
  locale,
  profileHref,
  registeredHref,
  label,
  tone = "ink",
  field = "light",
}: {
  tournament: Tournament;
  messages: Messages;
  locale: Locale;
  profileHref: string;
  registeredHref: string | null;
  label?: string;
  tone?: "ink" | "signal";
  field?: "light" | "dark";
}) {
  const t = messages.competition;
  const [step, setStep] = useState<"closed" | "form" | "exclusive" | "done">("closed");
  const [rules, setRules] = useState(false);
  const [available, setAvailable] = useState(false);
  const [adult, setAdult] = useState(false);
  const [tried, setTried] = useState(false);
  const [picked, setPicked] = useState<string | null>(null);
  const rulesBox = useRef<HTMLInputElement>(null);
  const availableBox = useRef<HTMLInputElement>(null);
  const adultBox = useRef<HTMLInputElement>(null);
  const regionField = useId();

  const close = useCallback(() => {
    setStep("closed");
    setRules(false);
    setAvailable(false);
    setAdult(false);
    setPicked(null);
    setTried(false);
  }, []);

  const { status } = useAuth();
  const router = useRouter();
  const queries = useQueryClient();
  const key = entryKey(tournament.slug);
  const entry = useQuery({
    queryKey: key,
    queryFn: () => getMyEntry(tournament.slug),
    enabled: status === "signed-in",
  });
  const registered = entry.data?.registered === true;

  const profile = useMyProfile();
  const regions = useQuery({
    queryKey: ["regions"],
    queryFn: getPlayerRegions,
    enabled: step === "form",
    staleTime: 10 * 60_000,
  });
  const choices = (regions.data ?? []).filter((r) => r.slug !== GLOBAL_REGION);
  const current = choices.find((r) => r.slug === profile.data?.regionSlug);
  const suggested = current ?? choices.find((r) => r.slug === tournament.regionSlug);
  const region = picked ?? suggested?.id ?? "";

  const home = choices.find((r) => r.slug === tournament.regionSlug);
  const regionError = !region
    ? t.register.errors.regionMissing
    : home && region !== home.id
      ? t.register.errors.regionWrong.replace(/\{region\}/g, home.name)
      : null;
  const ticked = rules && available && adult;
  const showRegionError = tried && regionError !== null;
  const showChecksError = tried && !ticked;
  const regionErrorId = `${regionField}-error`;
  const checksErrorId = `${regionField}-checks-error`;

  const join = useMutation({
    mutationFn: async (regionId: string) => {
      const move = async () => {
        if (regionId === current?.id) return;
        await setMyRegion(regionId);
        void queries.invalidateQueries({ queryKey: MY_PROFILE });
      };
      if (tournament.requiresExclusive && !tournament.fee) {
        await enterTournament(tournament.slug, regionId);
        await move().catch(() => {});
        return "joined" as const;
      }
      await move();
      if (tournament.fee) {
        const back = `${window.location.origin}/${locale}/tournament/${tournament.slug}`;
        window.location.assign(await payEntryFee(tournament.id, back));
        return "paying" as const;
      }
      await enterTournament(tournament.slug, regionId);
      return "joined" as const;
    },
    onSuccess: (outcome) => {
      if (outcome !== "joined") return;
      queries.setQueryData(key, { registered: true });
      void queries.invalidateQueries({ queryKey: key });
      setStep("done");
    },
    onError: (e) => {
      if (exclusiveRequired(e)) setStep("exclusive");
    },
  });
  const storeUrl = exclusiveRequired(join.error)?.storeUrl ?? `/${locale}/hedera`;

  const open = () => {
    if (status === "signed-out") return router.push(authHref(locale, "sign-in", window.location.pathname));
    join.reset();
    setStep("form");
  };

  const confirm = () => {
    setTried(true);
    if (regionError) return document.getElementById(regionField)?.focus();
    if (!rules) return rulesBox.current?.focus();
    if (!available) return availableBox.current?.focus();
    if (!adult) return adultBox.current?.focus();

    if (!join.isPending) join.mutate(region);
  };

  const error = join.error ?? (regions.isError ? regions.error : null);
  const failed = !error
    ? null
    : exclusivesUnchecked(error)
      ? t.exclusive.unchecked
      : error instanceof ApiError && error.status === 0
        ? messages.auth.errors.network
        : messages.auth.errors.unknown;

  const deadline = tournament.closesAt
    ? new Intl.DateTimeFormat(locale === "ig" ? "ig" : "en-US", { month: "short", day: "numeric" }).format(
        new Date(tournament.closesAt),
      )
    : "";
  const prize = tournament.prizePool === undefined ? "" : formatPrice(tournament.prizePool, locale, messages.merch.price);
  const slots = tournament.slots
    ? t.register.slotsValue
        .replace("{taken}", String(tournament.slots.taken))
        .replace("{total}", String(tournament.slots.total))
    : "";

  const unknown = status === "loading" || (status === "signed-in" && entry.isPending);

  return (
    <>
      {registered ? (
        registeredHref ? (
          <BracketButton
            tone={tone}
            field={field}
            href={registeredHref}
            className="px-4 py-4.75 leading-none tracking-normal whitespace-nowrap"
          >
            {t.cta.details}
          </BracketButton>
        ) : null
      ) : (
        <span aria-hidden={unknown || undefined} className={unknown ? "invisible inline-flex" : "inline-flex"}>
          <BracketButton
            tone={tone}
            field={field}
            onClick={open}
            disabled={unknown}
            className="px-4 py-4.75 leading-none tracking-normal whitespace-nowrap"
          >
            {label ?? t.cta.register}
          </BracketButton>
        </span>
      )}

      <TornDialog
        open={step === "form"}
        onClose={close}
        label={t.register.label}
        closeLabel={t.register.close}
        maxWidthClassName="max-w-[62.75rem]"
        className="px-6 pt-16 pb-14 sm:px-21 sm:pt-18.75 sm:pb-22"
      >
        <h2 className="font-display text-ink text-section-heading font-semibold tracking-[-0.058em] uppercase">
          {t.register.title}
        </h2>

        <p className="text-ash font-body text-body mt-1 max-w-115">{t.register.body}</p>

        <dl className="mt-6.25 grid grid-cols-2 gap-y-6 sm:grid-cols-[5.375rem_9.25rem_5.625rem_1fr]">
          <Fact label={t.register.labels.format} value={tournament.format ?? ""} />
          <Fact label={t.register.labels.prizePool} value={prize} />
          <Fact label={t.register.labels.region} value={tournament.region} />
          <Fact label={t.register.labels.deadline} value={deadline} />
        </dl>
        <dl className="mt-6.5">
          <Fact label={t.register.labels.slots} value={slots} />
        </dl>
        {tournament.requiresExclusive ? (
          <p className="text-ash font-body text-body mt-6.5 flex max-w-115 items-start gap-2.5 leading-snug">
            <LockKeyhole aria-hidden className="text-signal mt-0.5 size-4.5 shrink-0" strokeWidth={2} />
            {t.exclusive.note}
          </p>
        ) : null}

        <div className="mt-8 max-w-80">
          <InfoTip tone="ink" label={t.register.regionTipLabel} tip={t.register.regionTip}>
            <label id={`${regionField}-label`} htmlFor={regionField} className="text-slate font-body text-body-sm">
              {t.register.yourRegion}
            </label>
          </InfoTip>
          <div className="mt-1.5">
            <Dropdown
              id={regionField}
              labelledBy={`${regionField}-label`}
              options={choices.map((r) => ({ value: r.id, label: r.name }))}
              value={region}
              onChange={setPicked}
              placeholder={messages.auth.placeholders.region}
              required
              invalid={showRegionError}
              describedBy={showRegionError ? regionErrorId : undefined}
              triggerClassName={`${showRegionError ? "border-signal" : "border-ash/60"} text-ink font-body text-body focus-visible:outline-signal h-12 w-full border-[1.5px] bg-transparent px-4 leading-none focus-visible:outline-2 focus-visible:outline-offset-2`}
              placeholderClassName="text-ash/70"
            />
          </div>
          {showRegionError ? (
            <p id={regionErrorId} className="text-signal font-body text-body-sm mt-2 leading-snug">
              {regionError}
            </p>
          ) : null}
        </div>

        <div className="mt-8 space-y-0.75">
          {(
            [
              [rulesBox, rules, setRules, t.register.agreeRules],
              [availableBox, available, setAvailable, t.register.agreeAvailable],
              [adultBox, adult, setAdult, t.register.agreeAge],
            ] as const
          ).map(([ref, checked, onChange, label]) => (
            <Check
              key={label}
              ref={ref}
              checked={checked}
              onChange={onChange}
              label={label}
              invalid={showChecksError && !checked}
              describedBy={showChecksError && !checked ? checksErrorId : undefined}
            />
          ))}
        </div>
        {showChecksError ? (
          <p id={checksErrorId} className="text-signal font-body text-body-sm mt-3 leading-snug">
            {t.register.errors.checks}
          </p>
        ) : null}

        <div className="mt-7">
          <BracketButton
            tone="ink"
            field="light"
            onClick={confirm}
            disabled={join.isPending}
            aria-busy={join.isPending || undefined}
            className="px-4 py-4.75 text-center leading-tight tracking-normal sm:leading-none sm:whitespace-nowrap"
          >
            {t.register.confirm}
          </BracketButton>
          <p role="alert" className={`text-signal font-body text-body-sm leading-snug ${failed ? "mt-4" : ""}`}>
            {failed}
          </p>
        </div>
      </TornDialog>

      <TornDialog
        open={step === "exclusive"}
        onClose={close}
        label={t.exclusive.label}
        closeLabel={t.register.close}
        maxWidthClassName="max-w-[43.6875rem]"
        className="flex flex-col items-center px-6 pt-16.75 pb-12 text-center"
      >
        <span aria-hidden className="bg-signal text-menu-fg grid size-31 shrink-0 place-items-center rounded-full">
          <LockKeyhole className="size-12" strokeWidth={2} />
        </span>
        <h2 className="font-display text-ink mt-4 max-w-120 text-[2.9375rem] leading-[0.9] font-semibold tracking-[-0.04em] uppercase">
          {t.exclusive.title}
        </h2>
        <p className="text-ash font-body text-body mt-3.5 max-w-120">
          {t.exclusive.body.replace("{tournament}", tournament.name)}
        </p>
        <div className="mt-9">
          <BracketButton tone="ink" field="light" href={storeUrl} className="px-7.5 py-4.75 leading-none tracking-normal whitespace-nowrap">
            {t.exclusive.cta}
          </BracketButton>
        </div>
        <button
          type="button"
          onClick={() => {
            join.reset();
            setStep("form");
          }}
          className="text-ink font-body text-body-sm focus-visible:outline-signal mt-7 cursor-pointer py-2 underline underline-offset-4 transition-opacity duration-150 ease-gate hover:opacity-75 focus-visible:outline-2 focus-visible:outline-offset-4"
        >
          {t.exclusive.again}
        </button>
      </TornDialog>

      <TornDialog
        open={step === "done"}
        onClose={close}
        label={t.registered.label}
        closeLabel={t.registered.close}
        maxWidthClassName="max-w-[43.6875rem]"
        className="flex flex-col items-center px-6 pt-16.75 pb-12 text-center"
      >
        <span aria-hidden className="bg-signal grid size-31 shrink-0 place-items-center rounded-full">
          <svg
            viewBox="0 0 44 34"
            className="text-menu-fg w-11"
            fill="none"
            stroke="currentColor"
            strokeWidth="6"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M4 18l12 12L40 5" />
          </svg>
        </span>

        <h2 className="font-display text-ink mt-4 text-[2.9375rem] leading-none font-semibold tracking-[-0.04em] uppercase">
          {t.registered.title}
        </h2>

        <p className="text-ash font-body text-body mt-2.5 max-w-120 whitespace-pre-line">
          {t.registered.body.replace("{tournament}", tournament.name)}
        </p>

        <div className="mt-13.5">
          <BracketButton
            tone="ink"
            field="light"
            href={profileHref}

            className="px-7.5 py-4.75 leading-none tracking-normal whitespace-nowrap"
          >
            {t.registered.cta}
          </BracketButton>
        </div>
      </TornDialog>
    </>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-slate font-body text-body-sm">{label}</dt>
      <dd className="font-display text-ash text-h6 mt-0.5 font-semibold tracking-[-0.055em] uppercase">
        {value}
      </dd>
    </div>
  );
}

function Check({
  ref,
  checked,
  onChange,
  label,
  invalid,
  describedBy,
}: {
  ref: React.Ref<HTMLInputElement>;
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  invalid: boolean;
  describedBy?: string;
}) {
  return (
    <label className="text-ash font-body text-body flex cursor-pointer items-center gap-3">
      <span className="relative grid size-4 shrink-0 place-items-center">
        <input
          ref={ref}
          type="checkbox"
          checked={checked}
          onChange={(event) => onChange(event.target.checked)}
          aria-invalid={invalid || undefined}
          aria-describedby={describedBy}
          className={`peer ${invalid ? "border-signal" : "border-ash"} checked:border-signal checked:bg-signal focus-visible:outline-signal absolute inset-0 size-4 cursor-pointer appearance-none border-[1.5px] transition-colors duration-150 ease-gate focus-visible:outline-2 focus-visible:outline-offset-2`}
        />
        <svg
          aria-hidden
          viewBox="0 0 12 10"
          className="text-menu-fg pointer-events-none relative hidden w-2.5 peer-checked:block"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M1 5l3.5 3.5L11 1" />
        </svg>
      </span>
      {label}
    </label>
  );
}
