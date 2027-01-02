import type { ReactNode } from 'react';

export type BadgeVariant = 'neutral' | 'accent' | 'seal' | 'n5' | 'n4' | 'success' | 'warning';

interface BadgeProps {
  children: ReactNode;
  variant?: BadgeVariant;
  className?: string;
}

const VARIANT_CLASSES: Record<BadgeVariant, string> = {
  neutral: 'bg-surface-subtle text-ink-muted border-border',
  accent: 'bg-accent/10 text-accent border-accent/25',
  seal: 'bg-seal/10 text-seal border-seal/25',
  n5: 'bg-accent/10 text-accent border-accent/30',
  n4: 'bg-seal/10 text-seal border-seal/30',
  success: 'bg-success/15 text-success border-success/30',
  warning: 'bg-warning/15 text-warning border-warning/30',
};

export function Badge({ children, variant = 'neutral', className = '' }: BadgeProps) {
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-medium tracking-wide ${VARIANT_CLASSES[variant]} ${className}`}
    >
      {children}
    </span>
  );
}
