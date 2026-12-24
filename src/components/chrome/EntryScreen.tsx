import Image from "next/image";

import { NsibidiField } from "@/components/chrome/NsibidiField";
import { SoundToggle } from "@/components/chrome/SoundToggle";
import { EnterButton } from "@/components/chrome/EnterButton";
import type { Messages } from "@/lib/utils/messages";

export function EntryScreen({ messages }: { messages: Messages }) {
  const t = messages.entry;

  return (
    <main className="bg-entry relative grid min-h-dvh grid-rows-[auto_1fr] overflow-hidden">
      <NsibidiField />

      <header className="relative z-10 flex justify-center pt-16">
        <Image
          src="/assets/brand/goondu-logo.png"
          alt={t.wordmarkAlt}
          width={336}
          height={46}
          priority
          className="h-auto w-40 select-none md:w-55.5"
        />
      </header>

      <div className="relative z-10 flex flex-col items-center justify-center gap-15 px-6 pt-20">
        <Image
          src="/assets/brand/trial-of-the-gods.png"
          alt={t.lockupAlt}
          width={2916}
          height={1563}
          priority
          sizes="(max-width: 767px) 88vw, 42vw"
          className="h-auto w-full max-w-150 select-none"
        />
        <EnterButton label={t.enterIgbo} hoverLabel={t.enterEnglish} />
      </div>

      <footer className="absolute bottom-20 left-6 z-10 md:bottom-15 md:left-22.5">
        <SoundToggle onLabel={t.soundOn} offLabel={t.soundOff} />
      </footer>
    </main>
  );
}
