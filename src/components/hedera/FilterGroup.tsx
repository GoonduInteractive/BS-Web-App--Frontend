/**
 * A row of filter chips with an ALL first: the store's season, type and rarity
 * rows, and My Hedera Assets' season row. Pressed chips are `aria-pressed`.
 */
export function FilterGroup<V extends string>({
  label,
  all,
  options,
  value,
  onChange,
}: {
  label: string;
  all: string;
  options: readonly { value: V; label: string }[];
  value: V | null;
  onChange: (value: V | null) => void;
}) {
  const chip = (active: boolean) =>
    `font-body focus-visible:outline-signal h-9 cursor-pointer border px-3.5 text-body-sm leading-none transition-colors duration-150 ease-gate focus-visible:outline-2 focus-visible:outline-offset-2 ${
      active ? "bg-menu-fg border-menu-fg text-ink" : "border-menu-fg/35 text-menu-fg hover:bg-menu-fg/10"
    }`;
  return (
    <div role="group" aria-label={label} className="flex flex-wrap items-center gap-2.5">
      <span className="text-menu-fg/60 font-body text-body-sm mr-2 w-16 shrink-0">{label}</span>
      <button type="button" aria-pressed={value === null} onClick={() => onChange(null)} className={chip(value === null)}>
        {all}
      </button>
      {options.map((o) => (
        <button key={o.value} type="button" aria-pressed={value === o.value} onClick={() => onChange(o.value)} className={chip(value === o.value)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}
