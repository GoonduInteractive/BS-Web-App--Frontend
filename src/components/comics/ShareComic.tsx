import { ComicShareMarks } from "@/components/comics/ComicShareMarks";
import type { Messages } from "@/lib/utils/messages";

export function ShareComic({ title, chapterId, messages }: { title: string; chapterId?: string; messages: Messages }) {
  const t = messages.comics.reader;

  return (
    <section aria-labelledby="comic-share-heading" className="flex flex-col items-center px-6 text-center">
      <h2
        id="comic-share-heading"
        className="font-display text-menu-fg text-[2.0625rem] leading-none font-semibold tracking-[-0.06em] uppercase"
      >
        {t.shareHeading}
      </h2>
      <p className="text-menu-fg/80 font-body text-body mt-3 whitespace-pre-line">{t.shareSub}</p>

      <ComicShareMarks
        chapterId={chapterId}
        title={title}
        labels={t.share}
        className="mt-9.5 justify-center gap-[2.125rem] md:gap-9"
        markClassName="size-8 md:size-10"
      />
    </section>
  );
}
