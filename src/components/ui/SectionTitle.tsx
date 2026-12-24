import { cn } from "@/lib/utils/cn";

export function SectionTitle({
  children,
  mutedBefore,
  mutedAfter,
  mutedClassName,
  as: Tag = "h2",
  className,
}: {
  children: React.ReactNode;
  mutedBefore?: string;
  mutedAfter?: string;
  mutedClassName?: string;
  as?: "h1" | "h2" | "h3";
  className?: string;
}) {
  return (
    <Tag
      className={cn(
        "font-display text-[2.5rem] leading-[0.95] font-semibold tracking-[-0.02em] uppercase md:text-[3.5rem]",
        className,
      )}
    >
      {mutedBefore ? <span className={cn("opacity-45", mutedClassName)}>{mutedBefore} </span> : null}
      {children}
      {mutedAfter ? <span className={cn("opacity-45", mutedClassName)}> {mutedAfter}</span> : null}
    </Tag>
  );
}
