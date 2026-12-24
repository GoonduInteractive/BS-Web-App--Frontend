import Image from "next/image";

import { BracketButton } from "@/components/ui/BracketButton";
import { TornPanel } from "@/components/ui/TornPanel";
import type { Locale } from "@/lib/utils/locales";
import type { Messages } from "@/lib/utils/messages";

export function LoginCard({ messages, locale }: { messages: Messages; locale: Locale }) {
  const t = messages.merch.login;

  return (
    <div className="flex flex-col lg:-mt-1.25">
      <div className="relative z-10 aspect-[453/333] w-full">
        <Image
          src="/assets/merch/red-nsibidi-bg.png"
          alt=""
          aria-hidden
          fill
          priority
          sizes="(max-width: 1023px) 92vw, 36vw"
          className="object-cover select-none"
        />
        <Image
          src="/assets/merch/red-nsibidi.svg"
          alt=""
          aria-hidden
          width={165}
          height={166}
          className="absolute top-1/2 left-1/2 w-[35%] -translate-x-1/2 -translate-y-1/2 select-none"
        />
      </div>

      <TornPanel className="text-menu-fg -mt-5 px-11 pt-14 pb-11.25">
        <p className="font-display text-scar text-[1.9375rem] leading-[2.375rem] font-semibold tracking-[-0.01em] uppercase">
          {t.pitch.split("\n").map((line) => (
            <span key={line} className="block">
              {line}
            </span>
          ))}
        </p>

        <div className="mt-12.75 -ml-1.25">
          <BracketButton href={`/${locale}/sign-in`} field="light" className="bg-ink px-4.75 py-[1.15rem] text-body tracking-normal">
            {t.cta}
          </BracketButton>
        </div>
      </TornPanel>
    </div>
  );
}
