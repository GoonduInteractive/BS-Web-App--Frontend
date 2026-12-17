"use client";

import { ImagePlus } from "lucide-react";
import Image from "next/image";
import { useRef, useState } from "react";

import { Stopped } from "@/components/hedera/bits";
import { ID_PICTURE_ACCEPT, prepareIdPicture } from "@/lib/hedera/id-picture";
import type { Messages } from "@/lib/utils/messages";

/** A picked picture, ready to send, and what the tile shows of it. */
export type PickedPicture = { file: File; preview: string };

const readAsDataUrl = (file: File) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });

/**
 * One side of the ID, for the identity check. NO FRAME DRAWS IT: the auth
 * fields' smoke border, dashed while empty, at an ID card's proportions; the
 * whole tile is the button, so a phone has a large target. The phone offers
 * its camera or its gallery, as it does for any picture.
 */
export function IdPictureField({
  label,
  value,
  onChange,
  messages,
}: {
  label: string;
  value: PickedPicture | null;
  onChange: (picked: PickedPicture) => void;
  messages: Messages;
}) {
  const t = messages.hedera.prize.verify;
  const picker = useRef<HTMLInputElement>(null);
  const [state, setState] = useState<"idle" | "busy" | "bad">("idle");

  const pick = async (file: File) => {
    setState("busy");
    try {
      const ready = await prepareIdPicture(file);
      onChange({ file: ready, preview: await readAsDataUrl(ready) });
      setState("idle");
    } catch {
      setState("bad");
    }
  };

  return (
    <div>
      <button
        type="button"
        onClick={() => picker.current?.click()}
        disabled={state === "busy"}
        aria-busy={state === "busy" || undefined}
        className="border-smoke focus-visible:outline-signal ease-gate relative grid aspect-[8/5] w-full cursor-pointer place-items-center overflow-hidden rounded-[0.1875rem] border border-dashed transition-colors duration-150 hover:border-white/70 focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-wait disabled:opacity-60"
      >
        {value ? (
          <>
            <Image src={value.preview} alt="" fill unoptimized sizes="(min-width: 640px) 17rem, 100vw" className="object-contain" />
            <span className="bg-pitch/85 font-body text-body-sm absolute inset-x-0 bottom-0 flex items-center justify-between gap-3 px-3 py-2 text-white">
              <span>{label}</span>
              <span className="text-[0.8125rem] tracking-wider">{t.changePicture}</span>
            </span>
          </>
        ) : (
          <span className="flex flex-col items-center gap-2.5 px-4 text-center">
            <ImagePlus aria-hidden className="size-7 text-white/60" strokeWidth={1.5} />
            <span className="font-body text-body-sm text-white">{label}</span>
            <span className="font-body text-[0.8125rem] tracking-wider text-white/70">{t.addPicture}</span>
          </span>
        )}
      </button>
      <input
        ref={picker}
        type="file"
        accept={ID_PICTURE_ACCEPT}
        hidden
        onChange={(event) => {
          const file = event.target.files?.[0];
          // Cleared, so picking the same file again still counts.
          event.target.value = "";
          if (file) void pick(file);
        }}
      />
      {state === "bad" ? <Stopped className="mt-2">{t.badPicture}</Stopped> : null}
    </div>
  );
}
