import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
  note?: string;
  action?: ReactNode;
  className?: string;
  headingLevel?: 'h1' | 'h2';
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  note,
  action,
  className = '',
  headingLevel = 'h2',
}: EmptyStateProps) {
  const Heading = headingLevel;
  return (
    <div
      className={`flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-surface px-6 py-10 text-center ${className}`}
    >
      <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-surface-subtle text-accent">
        <Icon className="h-6 w-6" aria-hidden="true" />
      </div>
      <Heading className="text-lg font-semibold text-ink">{title}</Heading>
      <p className="mt-2 max-w-prose text-sm leading-relaxed text-ink-muted">{description}</p>
      {note ? (
        <p className="mt-3 max-w-prose rounded-lg bg-surface-subtle px-3 py-1.5 text-xs text-ink-muted">
          {note}
        </p>
      ) : null}
      {action ? (
        <div className="mt-5 flex flex-wrap items-center justify-center gap-3">{action}</div>
      ) : null}
    </div>
  );
}
