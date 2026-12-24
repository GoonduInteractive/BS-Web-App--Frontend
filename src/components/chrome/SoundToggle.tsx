"use client";

import Image from "next/image";

import { useSound } from "@/components/chrome/SoundProvider";

export function SoundToggle({ onLabel, offLabel }: { onLabel: string; offLabel: string }) {
  const { on, toggle } = useSound();

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={on}
      aria-label={on ? offLabel : onLabel}
      className="focus-visible:outline-signal relative grid size-14 place-items-center transition-opacity duration-200 hover:opacity-80 focus-visible:outline-2 focus-visible:outline-offset-2"
    >
      {on ? (
        <Image
          src="/assets/ornaments/audio-icon-container.svg"
          alt=""
          aria-hidden
          width={56}
          height={53}
          className="absolute inset-0 size-full select-none"
        />
      ) : (
        <span aria-hidden className="border-menu-fg absolute inset-[2px] border" />
      )}

      <Image
        src={on ? "/assets/ornaments/audio-icon-on.svg" : "/assets/ornaments/audio-icon.svg"}
        alt=""
        aria-hidden
        width={36}
        height={36}
        className="relative size-6 select-none"
      />

      {on ? (
        <span aria-hidden className="pointer-events-none absolute inset-0">
          <span className="bg-menu-fg sound-mote absolute top-[1.125rem] left-[0.9375rem] size-[3px]" />
          <span className="bg-menu-fg sound-mote absolute top-[1.375rem] right-[0.9375rem] size-[3px] [animation-delay:600ms]" />
          <span className="bg-menu-fg sound-mote absolute top-[0.875rem] left-1/2 size-[3px] [animation-delay:1200ms]" />
        </span>
      ) : null}
    </button>
  );
}
