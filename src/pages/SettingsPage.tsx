import { useState } from 'react';
import { Database, RotateCcw, ShieldCheck } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { PageHeader } from '@/components/ui/PageHeader';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import {
  CARD_DIRECTION_OPTIONS,
  COVERAGE_DISCLAIMER,
  DAILY_TARGET_PRESETS,
  FURIGANA_OPTIONS,
  MAX_DAILY_TARGET,
  MIN_DAILY_TARGET,
  PLANNED_DATA_SOURCES,
  STUDY_LEVEL_OPTIONS,
  THEME_OPTIONS,
} from '@/constants/studyOptions';
import { usePreferences } from '@/hooks/usePreferences';
import { clampDailyTarget } from '@/services/preferencesStorage';

export function SettingsPage() {
  const { preferences, resolvedTheme, updatePreferences, resetPreferences } = usePreferences();
  const [statusMessage, setStatusMessage] = useState<string>('');

  const handleDailyTargetInput = (rawValue: string) => {
    const parsed = Number.parseInt(rawValue, 10);
    if (!Number.isNaN(parsed)) {
      updatePreferences({ dailyNewWordTarget: clampDailyTarget(parsed) });
    }
  };

  const handleReset = () => {
    resetPreferences();
    setStatusMessage('Study and display preferences reset to defaults.');
  };

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Preferences & Provenance"
        title="Settings"
        description="Configure your daily new-word goal, default JLPT level, flashcard direction, furigana display, and light/dark appearance."
        actions={<Badge variant="accent">Active theme: {resolvedTheme}</Badge>}
      />

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="space-y-6">
          <div className="space-y-1">
            <h2 className="text-lg font-semibold text-ink">Study preferences</h2>
            <p className="text-xs leading-relaxed text-ink-muted">
              Changes save immediately in local storage and will sync to IndexedDB when the Dexie
              settings store is wired in Phase 2.
            </p>
          </div>

          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label htmlFor="daily-target-input" className="text-sm font-medium text-ink">
                Daily new-word target
              </label>
              <span className="text-xs font-medium text-ink-muted tabular-nums">
                {preferences.dailyNewWordTarget} new words / day
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {DAILY_TARGET_PRESETS.map((preset) => {
                const selected = preferences.dailyNewWordTarget === preset;
                return (
                  <button
                    key={preset}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => updatePreferences({ dailyNewWordTarget: preset })}
                    className={`min-h-[40px] min-w-[44px] rounded-xl border px-3 text-sm font-medium tabular-nums transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                      selected
                        ? 'border-accent bg-accent/10 text-accent'
                        : 'border-border bg-canvas text-ink-muted hover:text-ink'
                    }`}
                  >
                    {preset}
                  </button>
                );
              })}

              <input
                id="daily-target-input"
                type="number"
                min={MIN_DAILY_TARGET}
                max={MAX_DAILY_TARGET}
                value={preferences.dailyNewWordTarget}
                onChange={(event) => handleDailyTargetInput(event.target.value)}
                aria-label="Custom daily new-word target"
                className="min-h-[40px] w-24 rounded-xl border border-border bg-canvas px-3 text-sm text-ink tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              />
            </div>
            <p className="text-xs text-ink-muted">
              Choose between {MIN_DAILY_TARGET} and {MAX_DAILY_TARGET} new words per day. Due
              reviews are always prioritized first.
            </p>
          </div>

          <div className="space-y-2">
            <span className="block text-sm font-medium text-ink">Default JLPT level</span>
            <SegmentedControl
              label="Default JLPT level"
              value={preferences.defaultLevel}
              options={STUDY_LEVEL_OPTIONS}
              onChange={(defaultLevel) => updatePreferences({ defaultLevel })}
            />
          </div>

          <fieldset className="space-y-2.5">
            <legend className="text-sm font-medium text-ink">Default flashcard direction</legend>
            <div className="grid gap-2.5">
              {CARD_DIRECTION_OPTIONS.map((option) => {
                const selected = preferences.cardDirection === option.value;
                return (
                  <label
                    key={option.value}
                    className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 transition-colors duration-150 ${
                      selected
                        ? 'border-accent bg-accent/10'
                        : 'border-border bg-canvas hover:bg-surface-subtle/60'
                    }`}
                  >
                    <input
                      type="radio"
                      name="card-direction"
                      value={option.value}
                      checked={selected}
                      onChange={() => updatePreferences({ cardDirection: option.value })}
                      className="mt-1 h-4 w-4 accent-[rgb(var(--color-accent))]"
                    />
                    <span className="space-y-0.5">
                      <span className="block text-sm font-medium text-ink">{option.label}</span>
                      <span className="block text-xs text-ink-muted">{option.description}</span>
                    </span>
                  </label>
                );
              })}
            </div>
          </fieldset>
        </Card>

        <Card className="space-y-6">
          <div className="space-y-1">
            <h2 className="text-lg font-semibold text-ink">Display &amp; reading aids</h2>
            <p className="text-xs leading-relaxed text-ink-muted">
              Customize light/dark contrast and how kana readings (furigana) appear during study.
            </p>
          </div>

          <div className="space-y-2">
            <span className="block text-sm font-medium text-ink">Theme</span>
            <SegmentedControl
              label="Application theme"
              value={preferences.theme}
              options={THEME_OPTIONS}
              onChange={(theme) => updatePreferences({ theme })}
            />
          </div>

          <fieldset className="space-y-2.5">
            <legend className="text-sm font-medium text-ink">Furigana preference</legend>
            <div className="grid gap-2.5">
              {FURIGANA_OPTIONS.map((option) => {
                const selected = preferences.furigana === option.value;
                return (
                  <label
                    key={option.value}
                    className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 transition-colors duration-150 ${
                      selected
                        ? 'border-accent bg-accent/10'
                        : 'border-border bg-canvas hover:bg-surface-subtle/60'
                    }`}
                  >
                    <input
                      type="radio"
                      name="furigana-preference"
                      value={option.value}
                      checked={selected}
                      onChange={() => updatePreferences({ furigana: option.value })}
                      className="mt-1 h-4 w-4 accent-[rgb(var(--color-accent))]"
                    />
                    <span className="space-y-0.5">
                      <span className="block text-sm font-medium text-ink">{option.label}</span>
                      <span className="block text-xs text-ink-muted">{option.description}</span>
                    </span>
                  </label>
                );
              })}
            </div>
          </fieldset>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
            <Button variant="outline" size="sm" onClick={handleReset}>
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>Reset to defaults</span>
            </Button>
            {statusMessage ? (
              <p role="status" aria-live="polite" className="text-xs font-medium text-success">
                {statusMessage}
              </p>
            ) : null}
          </div>
        </Card>
      </div>

      <Card className="space-y-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-accent">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
              <h2 className="text-lg font-semibold text-ink">Data sources &amp; licenses</h2>
            </div>
            <p className="max-w-prose text-sm leading-relaxed text-ink-muted">
              {COVERAGE_DISCLAIMER}
            </p>
          </div>
          <Badge variant="neutral">
            <Database className="h-3.5 w-3.5" aria-hidden="true" />
            <span>IndexedDB ready (Phase 2)</span>
          </Badge>
        </div>

        <div className="grid gap-3 md:grid-cols-3">
          {PLANNED_DATA_SOURCES.map((source) => (
            <div
              key={source.name}
              className="flex flex-col justify-between gap-3 rounded-xl border border-border bg-canvas p-4"
            >
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold text-ink">{source.name}</h3>
                </div>
                <p className="text-xs leading-relaxed text-ink-muted">{source.role}</p>
              </div>
              <div className="space-y-1.5 border-t border-border pt-2.5">
                <p className="text-xs font-medium text-warning">{source.status}</p>
                <p className="text-[11px] leading-relaxed text-ink-muted">{source.policyNote}</p>
              </div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
