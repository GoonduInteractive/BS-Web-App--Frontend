import Image from "next/image";

import { TornDivider } from "@/components/ui/TornDivider";

export function CharacterCard({
  name,
  role,
  image,
  imageAlt,
  priority = false,
  variant = "souls",
  portraitClass,
  figureClass,
  onSelect,
}: {
  name: string;
  role?: string;
  image: string;
  imageAlt: string;
  priority?: boolean;
  variant?: "souls" | "roster";
  portraitClass?: string;
  figureClass?: string;
  onSelect?: () => void;
}) {
  const roster = variant === "roster";

  return (
    <article className="bg-scar group relative flex flex-col overflow-hidden">
      {onSelect ? (
        <button
          type="button"
          onClick={onSelect}
          aria-label={role ? `${name}, ${role}` : name}
          className="focus-visible:outline-signal absolute inset-0 z-20 cursor-pointer focus-visible:outline-2 focus-visible:-outline-offset-2"
        />
      ) : null}

      <div className="relative aspect-square w-full overflow-hidden">
        {portraitClass ? (
          <Image
            src={image}
            alt={imageAlt}
            width={1230}
            height={1539}
            priority={priority}
            sizes="(max-width: 767px) 90vw, (max-width: 1023px) 45vw, 30vw"
            className={`absolute h-auto max-w-none transition-transform duration-700 ease-out group-hover:scale-115 motion-reduce:transition-none motion-reduce:group-hover:scale-100 ${portraitClass}`}
          />
        ) : (
          <Image
            src={image}
            alt={imageAlt}
            fill
            priority={priority}
            sizes="(max-width: 767px) 90vw, (max-width: 1023px) 45vw, 30vw"
            className={`object-cover object-top transition-transform duration-700 ease-out group-hover:scale-115 motion-reduce:transition-none motion-reduce:group-hover:scale-100 ${figureClass ?? ""}`}
          />
        )}

        {roster ? <DoubleMarks /> : <SingleMarks />}
      </div>

      <TornDivider
        edge="top"
        seed={7311}
        className="text-clot relative z-10 -mt-14"
      />

      <div
        className={
          roster
            ? "bg-clot relative z-10 -mt-[27px] flex h-[130px] flex-col justify-center px-9"
            : "bg-clot relative z-10 px-9 pb-6"
        }
      >
        <h3
          className={
            roster
              ? "font-display text-menu-fg text-[2.9375rem] leading-none font-semibold tracking-[-0.065em] uppercase"
              : "font-display text-menu-fg text-[2.9375rem] leading-none font-semibold tracking-[-0.03em] uppercase"
          }
        >
          {name}
        </h3>
        {role ? <p className="text-menu-fg/85 font-body text-body mt-2">{role}</p> : null}
      </div>
    </article>
  );
}

function SingleMarks() {
  return (
    <>
      <span
        aria-hidden
        className="border-clot absolute top-[15px] left-[15px] z-10 h-10 w-11 border-t-2 border-l-2"
      />
      <span
        aria-hidden
        className="border-clot absolute top-3.75 right-[15px] z-10 h-10 w-11 border-t-2 border-r-2"
      />
      <span
        aria-hidden
        className="border-clot absolute bottom-[15px] left-[15px] z-10 h-10 w-11 border-b-2 border-l-2"
      />
      <span
        aria-hidden
        className="border-clot absolute right-[15px] bottom-[15px] z-10 h-10 w-11 border-r-2 border-b-2"
      />
    </>
  );
}

const CORNERS = [
  { side: "top-left", box: "border-t-2 border-l-2", near: "top-[17px] left-[21px]", far: "top-[23px] left-[15px]" },
  { side: "top-right", box: "border-t-2 border-r-2", near: "top-[17px] right-[21px]", far: "top-[23px] right-[15px]" },
  { side: "bottom-left", box: "border-b-2 border-l-2", near: "bottom-[17px] left-[21px]", far: "bottom-[23px] left-[15px]" },
  { side: "bottom-right", box: "border-b-2 border-r-2", near: "bottom-[17px] right-[21px]", far: "bottom-[23px] right-[15px]" },
] as const;

function DoubleMarks() {
  return (
    <>
      {CORNERS.map((c) => (
        <span key={c.side} aria-hidden>
          <span className={`border-clot absolute z-10 h-[35px] w-10 ${c.box} ${c.near}`} />
          <span className={`border-clot absolute z-10 h-[35px] w-10 ${c.box} ${c.far}`} />
        </span>
      ))}
    </>
  );
}
