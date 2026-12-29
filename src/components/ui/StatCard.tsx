import type { LucideIcon } from 'lucide-react';
import { Card } from '@/components/ui/Card';

interface StatCardProps {
  label: string;
  value: string | number;
  helperText: string;
  icon: LucideIcon;
  tone?: 'default' | 'accent' | 'seal' | 'success';
}

const ICON_TONE_CLASSES: Record<NonNullable<StatCardProps['tone']>, string> = {
  default: 'bg-surface-subtle text-ink-muted',
  accent: 'bg-accent/10 text-accent',
  seal: 'bg-seal/10 text-seal',
  success: 'bg-success/15 text-success',
};

export function StatCard({
  label,
  value,
  helperText,
  icon: Icon,
  tone = 'default',
}: StatCardProps) {
  return (
    <Card className="flex flex-col justify-between gap-3 p-4 sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <span className="text-sm font-medium text-ink-muted">{label}</span>
        <span
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${ICON_TONE_CLASSES[tone]}`}
        >
          <Icon className="h-4 w-4" aria-hidden="true" />
        </span>
      </div>
      <div className="space-y-1">
        <p className="text-2xl font-semibold tracking-tight text-ink tabular-nums sm:text-3xl">
          {value}
        </p>
        <p className="text-xs leading-relaxed text-ink-muted">{helperText}</p>
      </div>
    </Card>
  );
}
