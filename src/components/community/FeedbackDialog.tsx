"use client";

import { useId, useRef, useState, type ReactNode } from "react";

import { BracketButton } from "@/components/ui/BracketButton";
import { TornDialog } from "@/components/ui/TornDialog";
import { NOTE_MAX, NOTE_MIN } from "@/lib/api/notes";
import type { Messages } from "@/lib/utils/messages";

export function FeedbackDialog({
  open,
  onClose,
  onSubmit,
  busy = false,
  error = null,
  support = null,
  messages,
}: {
  open: boolean;
  onClose: () => void;
  onSubmit: (body: string) => boolean | Promise<boolean>;
  busy?: boolean;
  error?: string | null;
  support?: ReactNode;
  messages: Messages;
}) {
  const t = messages.community.form;
  const [body, setBody] = useState("");
  const field = useRef<HTMLTextAreaElement>(null);
  const fieldId = useId();
  const countId = useId();
  const full = body.length >= NOTE_MAX;

  const submit = async () => {
    const text = body.trim();
    if (text.length < NOTE_MIN) {
      field.current?.focus();
      return;
    }
    if (busy) return;
    if (await onSubmit(text)) setBody("");
  };

  return (
    <TornDialog
      open={open}
      onClose={onClose}
      label={t.label}
      closeLabel={t.close}
      maxWidthClassName="max-w-[52.75rem]"
      className="px-6 pt-16 pb-14 text-center sm:px-40.75 sm:pt-[4.5625rem] sm:pb-26.25"
    >
      <h2 className="font-display text-ink text-section-heading font-semibold tracking-[-0.058em] uppercase">
        {t.title}
      </h2>
      <p className="text-ash font-body text-body mt-2.75">{t.sub}</p>

      <label htmlFor={fieldId} className="sr-only">
        {t.field}
      </label>
      <textarea
        ref={field}
        id={fieldId}
        value={body}
        onChange={(event) => setBody(event.target.value)}
        placeholder={t.placeholder}
        maxLength={NOTE_MAX}
        aria-describedby={countId}
        rows={7}
        className="border-ink text-ink placeholder:text-ink/60 font-body text-body focus-visible:outline-signal mt-8.5 block h-[13.375rem] w-full resize-none border bg-white px-3.75 py-6 text-left focus-visible:outline-2 focus-visible:outline-offset-2"
      />
      <p id={countId} className={`font-body text-body-sm mt-2 text-right ${full ? "text-signal" : "text-ash"}`}>
        {t.count.replace("{n}", String(body.length)).replace("{max}", String(NOTE_MAX))}
      </p>

      <div className="mt-2.25 flex justify-center">
        <BracketButton
          tone="ink"
          field="light"
          onClick={submit}
          disabled={busy}
          aria-busy={busy || undefined}
          className="px-4.75 py-4.75 leading-none tracking-normal"
        >
          {t.submit}
        </BracketButton>
      </div>
      <p role="alert" className={`text-signal font-body text-body-sm leading-snug ${error ? "mt-4" : ""}`}>
        {error}
      </p>
      <div
        role="status"
        className={support ? "bg-note-sky text-ink font-body text-body-sm mt-6 px-5 py-4 text-left leading-snug" : ""}
      >
        {support}
      </div>
    </TornDialog>
  );
}
