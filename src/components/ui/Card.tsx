import type { ReactNode } from 'react';

interface CardProps {
  children: ReactNode;
  variant?: 'default' | 'subtle';
  className?: string;
}

export function Card({ children, variant = 'default', className = '' }: CardProps) {
  const surfaceClass =
    variant === 'subtle'
      ? 'bg-surface-subtle/80 border-border'
      : 'bg-surface border-border shadow-paper';

  return (
    <div className={`rounded-2xl border p-5 sm:p-6 ${surfaceClass} ${className}`}>{children}</div>
  );
}
