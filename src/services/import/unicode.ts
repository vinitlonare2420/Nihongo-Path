export interface NfcNormalizationResult {
  original: string;
  normalized: string;
  changedByNfc: boolean;
}

/**
 * Normalizes text to Unicode NFC while tracking whether the original input changed.
 * Never uses NFKC or destructive case-folding so original Japanese spelling variants remain intact.
 */
export function normalizeToNfc(value: string): NfcNormalizationResult {
  const trimmed = value.trim();
  const normalized = trimmed.normalize('NFC');
  return {
    original: trimmed,
    normalized,
    changedByNfc: trimmed !== normalized,
  };
}

export function normalizeJapaneseForComparison(value: string): string {
  return value.normalize('NFC').trim().replace(/\s+/g, '');
}

export function normalizeEnglishGlossForComparison(value: string): string {
  return value.normalize('NFC').trim().toLowerCase().replace(/\s+/g, ' ');
}

function stableSortValue(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(stableSortValue);
  }
  if (value !== null && typeof value === 'object') {
    const record = value as Record<string, unknown>;
    const sorted: Record<string, unknown> = {};
    for (const key of Object.keys(record).sort()) {
      sorted[key] = stableSortValue(record[key]);
    }
    return sorted;
  }
  return value;
}

/**
 * Computes a deterministic 64-bit FNV-1a checksum over canonical JSON for idempotent imports.
 */
export function computeDeterministicChecksum(value: unknown): string {
  const serialized = JSON.stringify(stableSortValue(value));
  let h1 = 0x811c9dc5;
  let h2 = 0x01000193;

  for (let i = 0; i < serialized.length; i += 1) {
    const code = serialized.charCodeAt(i);
    h1 ^= code;
    h1 = Math.imul(h1, 0x01000193) >>> 0;
    h2 ^= (code + i) & 0xffff;
    h2 = Math.imul(h2, 0x01000193) >>> 0;
  }

  return `fnv1a-${h1.toString(16).padStart(8, '0')}${h2.toString(16).padStart(8, '0')}`;
}
