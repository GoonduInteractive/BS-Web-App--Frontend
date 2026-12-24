import { BracketButton } from "@/components/ui/BracketButton";
import { DOWNLOAD_GAME_URL } from "@/lib/links";

export function DownloadGameButton({
  label,
  className,
  field,
  tone,
}: {
  label: string;
  className?: string;
  field?: "dark" | "light";
  tone?: "signal" | "ink" | "outline" | "ghost";
}) {
  return (
    <BracketButton href={DOWNLOAD_GAME_URL} field={field} tone={tone} className={className}>
      {label}
    </BracketButton>
  );
}
