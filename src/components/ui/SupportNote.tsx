import type { Messages } from "@/lib/utils/messages";

export function SupportNote({
  messages,
  layout,
  className,
}: {
  messages: Messages;
  layout: "stacked" | "plain";
  className?: string;
}) {
  const t = messages.support;
  const email = (
    <a
      href={`mailto:${t.email}`}
      className="text-menu-fg focus-visible:outline-signal font-semibold transition-opacity duration-150 ease-gate hover:opacity-70 focus-visible:outline-2 focus-visible:outline-offset-2"
    >
      {t.email}
    </a>
  );

  if (layout === "stacked") {
    return (
      <div className={className}>
        <h2 className="font-display text-menu-fg shrink-0 text-[1.0625rem] leading-none font-semibold tracking-[0.01em] uppercase">
          {t.title}
        </h2>
        <p className="text-menu-fg/85 font-body text-body-sm mt-2.25 max-w-100 leading-[1.4375rem]">{t.body}</p>
        <p className="font-body text-body-sm mt-6.5 leading-none">{email}</p>
      </div>
    );
  }

  return (
    <div className={className}>
      <p className="text-menu-fg/85 font-body text-body-sm max-w-100 leading-[1.4375rem]">
        {t.body} {email}
      </p>
    </div>
  );
}
