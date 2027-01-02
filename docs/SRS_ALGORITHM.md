# Spaced Repetition Scheduler — Algorithm & Contract

> **Scope note:** Nihongo Path uses a simple, explainable, deterministic SM-2-inspired scheduler for its local-first MVP (`src/services/studyScheduler.ts`). It does **not** claim scientifically precise retention probabilities without empirical evidence.

## State Model

Review state is stored **per lexeme** in IndexedDB (`reviewStates` table):

| Field | Type | Default / Bounds |
|---|---|---|
| `lexemeId` | `string` | Primary key |
| `status` | `'new' \| 'learning' \| 'review' \| 'known' \| 'suspended'` | `'new'` |
| `dueAt` | `number` (epoch ms) | `>= 0`, finite |
| `intervalDays` | `number` | `[0, 3650]` (`MAX_INTERVAL_DAYS`) |
| `ease` | `number` | `[1.3, 3.5]` (`MIN_EASE` to `MAX_EASE`), starts at `2.5` |
| `repetitions` | `number` (integer) | `>= 0` |
| `lapses` | `number` (integer) | `>= 0` |
| `lastReviewedAt` | `number` (optional epoch ms) | Set on each review |
| `lastRating` | `'again' \| 'hard' \| 'good' \| 'easy'` (optional) | Set on each review |

Each review attempt is appended to `reviewLogs` with its recall **`direction`** (`ja-en` or `en-ja`) recorded separately from the shared per-lexeme `reviewState`.

## Deterministic Rating Transitions

Given normalized prior state `(prevEase, prevReps, prevLapses, prevInterval, status)` and injected clock timestamp `nowMs`:

| Rating | `status` | `intervalDays` | `dueAt` | `ease` delta | `repetitions` | `lapses` |
|---|---|---|---|---|---|---|
| **`again`** | `'learning'` | `0` | `nowMs + 10 min` | `-0.20` (clamped `[1.3, 3.5]`) | `0` | `+1` if `prevReps > 0` or prior status was `'review'` / `'known'`, else unchanged |
| **`hard`** | `'learning'` if `prevReps === 0`, else `'review'` | `0.5` (12h) on first rep; else `clamp(max(1, round1(max(1, prevInterval) * 1.2)))` | `nowMs + round(intervalDays * 86_400_000)` | `-0.15` (clamped `[1.3, 3.5]`) | `prevReps + 1` | unchanged |
| **`good`** | `'review'` | `1` on rep 0; `3` on rep 1; else `clamp(max(3, round(max(1, prevInterval) * prevEase)))` | `nowMs + round(intervalDays * 86_400_000)` | `0` (clamped `[1.3, 3.5]`) | `prevReps + 1` | unchanged |
| **`easy`** | `'review'` | `4` on rep 0; else `clamp(max(4, round(max(1, prevInterval) * prevEase * 1.3)))` | `nowMs + round(intervalDays * 86_400_000)` | `+0.15` (clamped `[1.3, 3.5]`) | `prevReps + 1` | unchanged |

## Timezone & Clock Handling

- **Injectable clock:** `createSrsScheduler({ nowMs })` accepts any clock function for deterministic testing and simulation.
- **Monotonic UTC-ms scheduling:** All intervals are added strictly in elapsed epoch milliseconds (`86_400_000` ms/day). Schedules do not drift across DST transitions or browser timezone changes.
- **Calendar day keys:** `getStudyDayKey(timestampMs, timeZone = 'UTC')` formats `YYYY-MM-DD` via `Intl.DateTimeFormat` for explicit IANA timezone boundary calculations.

## Invalid State Recovery

`inspectAndNormalizeReviewState(lexemeId, state, nowMs)` deterministically repairs corrupted or partially migrated records without throwing:

- Missing/null state → fresh `'new'` baseline with `DEFAULT_EASE = 2.5`.
- Non-finite or non-positive `ease` → reset to `2.5`; out-of-range finite `ease` → clamped to `[1.3, 3.5]`.
- Non-finite, negative, or fractional `repetitions` / `lapses` → floored to `>= 0` integer.
- Non-finite or negative `intervalDays` → reset to `0`; values above `3650` → capped at `3650`.
- Non-finite or negative `dueAt` → reset to `nowMs`.
- Unknown `status` → reset to `'new'`.
- `lexemeId` mismatch → coerced to target `lexemeId`.
- Invalid `nowMs` (`NaN`, `Infinity`, `< 0`) → throws `RangeError` rather than persisting corrupt timestamps.
