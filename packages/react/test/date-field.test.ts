/**
 * Unit tests for the date-field segment helpers (spec/components/DatePicker.md §2).
 */
import { describe, it, expect } from 'vitest';
import { assemble, normalizeDigits, sanitize, segmentsFrom } from '../src/date-field';

describe('date-field — digit normalization', () => {
  it('maps Arabic-Indic digits to ASCII', () => {
    // ١٥/٠٣/٢٠٢٦
    expect(normalizeDigits('١٥')).toBe('15');
    expect(sanitize('day', '١٥')).toBe('15');
  });

  it('maps Devanagari digits to ASCII', () => {
    expect(sanitize('year', '२०२६')).toBe('2026');
  });

  it('keeps ASCII digits and drops separators', () => {
    expect(sanitize('month', '0/3')).toBe('03');
    expect(sanitize('day', '15/03/2026')).toBe('15');
  });

  it('assembles a date typed with Arabic-Indic digits', () => {
    const segments = {
      day: sanitize('day', '١٥'),
      month: sanitize('month', '٠٣'),
      year: sanitize('year', '٢٠٢٦')
    };
    expect(segmentsFrom(assemble(segments))).toEqual({
      day: '15',
      month: '03',
      year: '2026'
    });
  });
});
