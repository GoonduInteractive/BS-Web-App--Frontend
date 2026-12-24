export function SeedIcon({ className = "size-5" }: { className?: string }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M12 2.75c3.9 2.7 6 6.4 6 10.1 0 4.4-2.7 8.4-6 8.4s-6-4-6-8.4c0-3.7 2.1-7.4 6-10.1Z" />
      <path d="M12.3 7.4c-1.6 3-1.9 7.3 0 11.6" />
    </svg>
  );
}

export function HbarIcon({ className = "size-9" }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 24 24" className={className}>
      <circle cx="12" cy="12" r="12" className="fill-menu-fg" />
      <path d="M8.4 6.4v11.2M15.6 6.4v11.2M8.4 10.6h7.2M8.4 13.6h7.2" className="stroke-ink" strokeWidth="1.9" strokeLinecap="square" fill="none" />
    </svg>
  );
}
