import { BookOpen, Home, Layers, LineChart, Settings } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

export interface NavItem {
  to: string;
  label: string;
  shortLabel: string;
  description: string;
  icon: LucideIcon;
  end?: boolean;
}

export const NAV_ITEMS: readonly NavItem[] = [
  {
    to: '/',
    label: 'Home',
    shortLabel: 'Home',
    description: 'Daily study overview and quick launch',
    icon: Home,
    end: true,
  },
  {
    to: '/vocabulary',
    label: 'Vocabulary',
    shortLabel: 'Vocab',
    description: 'Browse curated N5 and N4 entries',
    icon: BookOpen,
  },
  {
    to: '/study',
    label: 'Study',
    shortLabel: 'Study',
    description: 'Bidirectional flashcard review sessions',
    icon: Layers,
  },
  {
    to: '/progress',
    label: 'Progress',
    shortLabel: 'Progress',
    description: 'Retention status, N5/N4 breakdown, and activity',
    icon: LineChart,
  },
  {
    to: '/settings',
    label: 'Settings',
    shortLabel: 'Settings',
    description: 'Study targets, theme, and data licenses',
    icon: Settings,
  },
];
