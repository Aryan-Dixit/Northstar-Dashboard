import { describe, it, expect } from 'vitest';
import { formatValue, formatDelta, formatPct } from '../utils/formatters';

describe('formatters', () => {
  describe('formatValue — currency', () => {
    it('formats billions compactly', () => {
      expect(formatValue(1_500_000_000, 'currency')).toBe('$1.5B');
    });
    it('formats millions compactly', () => {
      expect(formatValue(59_700_000, 'currency')).toBe('$59.7M');
    });
    it('formats thousands compactly', () => {
      expect(formatValue(12_400, 'currency')).toBe('$12.4K');
    });
  });

  describe('formatValue — number', () => {
    it('formats plain numbers compactly', () => {
      expect(formatValue(1284, 'number')).toBe('1.3K');
    });
  });

  describe('formatValue — percent', () => {
    it('formats decimal ratios as percentage', () => {
      expect(formatValue(0.124, 'percent')).toBe('12.4%');
    });
  });

  describe('formatDelta', () => {
    it('prefixes positive deltas with +', () => {
      expect(formatDelta(500_000, 'currency')).toBe('+$500.0K');
    });
    it('does not double-minus negative values', () => {
      const result = formatDelta(-200_000, 'currency');
      expect(result.startsWith('-')).toBe(true);
    });
  });

  describe('formatPct', () => {
    it('adds + to positive pcts', () => {
      expect(formatPct(0.15)).toBe('+15.0%');
    });
    it('keeps - on negative pcts', () => {
      expect(formatPct(-0.05)).toBe('-5.0%');
    });
  });
});
