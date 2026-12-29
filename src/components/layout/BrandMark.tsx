export function BrandMark() {
  return (
    <span
      className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-accent/25 bg-accent text-accent-foreground shadow-sm"
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        className="h-5 w-5"
        stroke="currentColor"
        strokeWidth="1.9"
      >
        <path strokeLinecap="round" d="M5 7h14" />
        <path strokeLinecap="round" d="M7 10.5h10" />
        <path strokeLinecap="round" d="M9 7v11" />
        <path strokeLinecap="round" d="M15 7v11" />
      </svg>
      <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-surface bg-seal" />
    </span>
  );
}
