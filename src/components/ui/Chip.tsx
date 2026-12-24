export function Chip({ children }: { children: React.ReactNode }) {
  return (
    <span className="text-ink font-display font-bold text-caption inline-grid h-7.5 w-24 place-items-center bg-[url('/assets/ornaments/onu-uzo-chip.svg')] bg-size-[107%_123%] bg-center bg-no-repeat pb-px font-semibold tracking-[0.17em] select-none">
      {children}
    </span>
  );
}
