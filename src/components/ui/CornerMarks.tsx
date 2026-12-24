const CORNERS = [
  { side: "top-left", box: "border-t-2 border-l-2", a: "-top-[22px] -left-[26px]", b: "-top-[28px] -left-[20px]" },
  { side: "top-right", box: "border-t-2 border-r-2", a: "-top-[22px] -right-[26px]", b: "-top-[28px] -right-[20px]" },
  { side: "bottom-left", box: "border-b-2 border-l-2", a: "-bottom-[22px] -left-[26px]", b: "-bottom-[28px] -left-[20px]" },
  { side: "bottom-right", box: "border-b-2 border-r-2", a: "-bottom-[22px] -right-[26px]", b: "-bottom-[28px] -right-[20px]" },
] as const;

export function CornerMarks() {
  return (
    <>
      {CORNERS.map((c) => (
        <span key={c.side} aria-hidden>
          <span className={`border-menu-fg/30 absolute z-10 h-7.75 w-9.25 ${c.box} ${c.a}`} />
          <span className={`border-menu-fg/30 absolute z-10 h-7.75 w-9.25 ${c.box} ${c.b}`} />
        </span>
      ))}
    </>
  );
}
