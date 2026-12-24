import Image from "next/image";
import Markdown, { type Components } from "react-markdown";

import { splitBlocks } from "@/lib/utils/markdown";

const PARAGRAPH = "text-menu-fg/85 font-body text-body-sm leading-[1.4375rem]";
const HEADING = "font-display text-menu-fg leading-none font-semibold tracking-[-0.03em] uppercase";

function dom<P extends { node?: unknown }>(props: P): Omit<P, "node"> {
  const rest = { ...props };
  delete rest.node;
  return rest;
}

const components: Components = {
  p: (props) => <p className={PARAGRAPH} {...dom(props)} />,
  h1: (props) => <h2 className={`${HEADING} text-h5`} {...dom(props)} />,
  h2: (props) => <h2 className={`${HEADING} text-h5`} {...dom(props)} />,
  h3: (props) => <h3 className={`${HEADING} text-h6`} {...dom(props)} />,
  h4: (props) => <h4 className={`${HEADING} text-h6`} {...dom(props)} />,
  a: (props) => (
    <a
      className="text-menu-fg decoration-menu-fg/50 hover:decoration-menu-fg focus-visible:outline-signal underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2"
      {...dom(props)}
    />
  ),
  strong: (props) => <strong className="text-menu-fg font-bold" {...dom(props)} />,
  ul: (props) => <ul className={`${PARAGRAPH} list-disc space-y-1 pl-5`} {...dom(props)} />,
  ol: (props) => <ol className={`${PARAGRAPH} list-decimal space-y-1 pl-5`} {...dom(props)} />,
  blockquote: (props) => <blockquote className="border-linen border-l-2 pl-4" {...dom(props)} />,
  hr: () => <hr className="border-menu-fg/20" />,
  img: ({ src, alt }) =>
    typeof src === "string" ? (
      <span className="relative block aspect-[737/348] w-full overflow-hidden">
        <Image src={src} alt={alt ?? ""} fill sizes="(max-width: 1023px) 92vw, 60vw" className="object-cover object-[50%_38%]" />
      </span>
    ) : null,
};

export { splitBlocks };

export function Prose({ blocks, className = "" }: { blocks: readonly string[]; className?: string }) {
  if (!blocks.length) return null;
  return (
    <div className={`[&>*+*]:mt-6 ${className}`}>
      {blocks.map((block, i) => (
        <Markdown key={i} components={components}>
          {block}
        </Markdown>
      ))}
    </div>
  );
}
