interface ProgressBarProps {
  value: number;
  max: number;
  label: string;
  showValueText?: string;
  tone?: 'accent' | 'seal' | 'success';
}

const TONE_CLASSES: Record<NonNullable<ProgressBarProps['tone']>, string> = {
  accent: 'bg-accent',
  seal: 'bg-seal',
  success: 'bg-success',
};

export function ProgressBar({
  value,
  max,
  label,
  showValueText,
  tone = 'accent',
}: ProgressBarProps) {
  const safeMax = max > 0 ? max : 1;
  const clampedValue = Math.max(0, Math.min(value, safeMax));
  const percent = max > 0 ? Math.round((clampedValue / safeMax) * 100) : 0;

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2 text-sm">
        <span className="font-medium text-ink">{label}</span>
        <span className="tabular-nums text-ink-muted">{showValueText ?? `${value} / ${max}`}</span>
      </div>
      <div
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={max > 0 ? max : 0}
        aria-valuenow={Math.max(0, value)}
        className="h-2.5 w-full overflow-hidden rounded-full bg-surface-subtle"
      >
        <div
          className={`h-full rounded-full transition-[width] duration-300 ease-out motion-reduce:transition-none ${TONE_CLASSES[tone]}`}
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  );
}
