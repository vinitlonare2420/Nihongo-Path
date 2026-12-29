import { describe, expect, it } from 'vitest';
import {
  computeDeterministicChecksum,
  normalizeEnglishGlossForComparison,
  normalizeJapaneseForComparison,
  normalizeToNfc,
} from '@/services/import/unicode';

describe('Unicode NFC normalization and checksum helpers', () => {
  it('normalizes NFD Japanese kana to NFC while recording original spelling', () => {
    const nfd = 'か\u3099くせい';
    const result = normalizeToNfc(nfd);

    expect(result.changedByNfc).toBe(true);
    expect(result.original).toBe(nfd);
    expect(result.normalized).toBe('がくせい');
  });

  it('uses NFC rather than NFKC so distinct width/compatibility scripts are not destroyed', () => {
    const halfwidth = 'ｶﾀｶﾅ';
    const result = normalizeToNfc(halfwidth);

    expect(result.changedByNfc).toBe(false);
    expect(result.normalized).toBe('ｶﾀｶﾅ');
  });

  it('computes identical checksums regardless of object key order', () => {
    const a = { z: 1, a: { second: 'b', first: 'a' } };
    const b = { a: { first: 'a', second: 'b' }, z: 1 };

    expect(computeDeterministicChecksum(a)).toBe(computeDeterministicChecksum(b));
    expect(normalizeEnglishGlossForComparison('  To   Eat ')).toBe('to eat');
    expect(normalizeJapaneseForComparison(' か\u3099 く せい ')).toBe('がくせい');
  });
});
