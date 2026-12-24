import { Prose, splitBlocks } from "@/components/ui/Prose";

export { splitBlocks };

export function ArticleBody({ blocks, className }: { blocks: readonly string[]; className?: string }) {
  return <Prose blocks={blocks} className={className} />;
}
