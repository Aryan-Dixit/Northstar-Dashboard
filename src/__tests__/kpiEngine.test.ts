/**
 * kpiEngine.test.ts
 * Unit tests for the pure data layer. No DOM / React dependencies.
 */

import { describe, it, expect } from 'vitest';
import { buildIndex, deriveKpiCards, deriveDrillDown } from '../data/kpiEngine';
import type { RawRow } from '../types';

// ---------------------------------------------------------------------------
// Minimal fixture dataset covering 3 quarters (4QFY25, 3QFY26, 4QFY26)
// ---------------------------------------------------------------------------
const q4fy25 = '4QFY25';
const q3fy26 = '3QFY26';
const q4fy26 = '4QFY26';

function makeRow(overrides: Partial<RawRow>): RawRow {
  return {
    KPI: 'Bookings',
    KPI_VALUE: 100,
    FISCAL_QUARTER_NAME: q4fy26,
    FISCAL_QUARTER_KEY: 20264,
    FISCAL_MONTH_NAME: 'Jan FY26',
    FISCAL_MONTH_KEY: 202601,
    FISCAL_YEAR_NAME: 'FY26',
    THEATER: 'Americas',
    PRODUCT: 'FA',
    SEGMENT: 'Enterprise',
    OPPORTUNITY_ID: 'OPP001',
    ACCOUNT_ID: 'ACC001',
    ACCOUNT_NAME: 'Acme',
    RECORD_TYPE: 'ES2 Opportunity',
    NEW_LOGO_FLAG: 'N',
    DEAL_VELOCITY: 30,
    SYMBOL: '$',
    ...overrides,
  };
}

const FIXTURES: RawRow[] = [
  // 4QFY26 — current quarter
  makeRow({ KPI_VALUE: 500_000, FISCAL_QUARTER_KEY: 20264, FISCAL_QUARTER_NAME: q4fy26, OPPORTUNITY_ID: 'OPP001' }),
  makeRow({ KPI_VALUE: 300_000, FISCAL_QUARTER_KEY: 20264, FISCAL_QUARTER_NAME: q4fy26, OPPORTUNITY_ID: 'OPP002' }),
  // 4QFY26 New Logo
  makeRow({ KPI_VALUE: 200_000, FISCAL_QUARTER_KEY: 20264, FISCAL_QUARTER_NAME: q4fy26, OPPORTUNITY_ID: 'OPP003', ACCOUNT_ID: 'ACC_NEW', NEW_LOGO_FLAG: 'Y' }),

  // 3QFY26 — prior quarter (QoQ)
  makeRow({ KPI_VALUE: 400_000, FISCAL_QUARTER_KEY: 20263, FISCAL_QUARTER_NAME: q3fy26, OPPORTUNITY_ID: 'OPP004' }),

  // 4QFY25 — YoY quarter
  makeRow({ KPI_VALUE: 600_000, FISCAL_QUARTER_KEY: 20254, FISCAL_QUARTER_NAME: q4fy25, OPPORTUNITY_ID: 'OPP005' }),

  // Atbats — for win rate
  makeRow({ KPI: 'Atbats', KPI_VALUE: 2_000_000, FISCAL_QUARTER_KEY: 20264, FISCAL_QUARTER_NAME: q4fy26, OPPORTUNITY_ID: 'AB001' }),
  makeRow({ KPI: 'Atbats', KPI_VALUE: 2_000_000, FISCAL_QUARTER_KEY: 20263, FISCAL_QUARTER_NAME: q3fy26, OPPORTUNITY_ID: 'AB002' }),
  makeRow({ KPI: 'Atbats', KPI_VALUE: 3_000_000, FISCAL_QUARTER_KEY: 20254, FISCAL_QUARTER_NAME: q4fy25, OPPORTUNITY_ID: 'AB003' }),

  // Open Pipeline
  makeRow({ KPI: 'Open Pipeline', KPI_VALUE: 1_000_000, FISCAL_QUARTER_KEY: 20264, FISCAL_QUARTER_NAME: q4fy26, OPPORTUNITY_ID: 'OP001' }),
];

describe('kpiEngine', () => {
  const idx = buildIndex(FIXTURES);

  describe('buildIndex', () => {
    it('groups rows by KPI and quarter key', () => {
      const bookings = idx.get('Bookings');
      expect(bookings).toBeDefined();
      expect(bookings!.has(20264)).toBe(true);
      expect(bookings!.get(20264)!.length).toBe(3);
    });
  });

  describe('deriveKpiCards — Bookings', () => {
    const cards = deriveKpiCards(idx);
    const bookings = cards.find((c) => c.id === 'Bookings')!;

    it('sums KPI_VALUE for current quarter', () => {
      // 500k + 300k + 200k = 1,000,000
      expect(bookings.value).toBe(1_000_000);
    });

    it('computes QoQ delta correctly', () => {
      // current 1M, prior 400k → delta = 600k
      expect(bookings.qoqDelta).toBe(600_000);
    });

    it('computes QoQ % correctly', () => {
      // 600k / 400k = 1.5 (150%)
      expect(bookings.qoqPct).toBeCloseTo(1.5, 5);
    });

    it('computes YoY delta correctly', () => {
      // 1M - 600k = 400k
      expect(bookings.yoyDelta).toBe(400_000);
    });

    it('computes YoY % correctly', () => {
      // 400k / 600k ≈ 0.6667
      expect(bookings.yoyPct).toBeCloseTo(0.6667, 3);
    });
  });

  describe('deriveKpiCards — Average Deal Size', () => {
    const cards = deriveKpiCards(idx);
    const ads = cards.find((c) => c.id === 'Average Deal Size')!;

    it('divides total bookings by distinct opportunity count', () => {
      // 1,000,000 / 3 distinct opps
      expect(ads.value).toBeCloseTo(333_333.33, 0);
    });
  });

  describe('deriveKpiCards — New Logos', () => {
    const cards = deriveKpiCards(idx);
    const nl = cards.find((c) => c.id === 'New Logos')!;

    it('counts distinct account IDs where NEW_LOGO_FLAG = Y', () => {
      expect(nl.value).toBe(1);
    });
  });

  describe('deriveKpiCards — Win Rate by Value', () => {
    const cards = deriveKpiCards(idx);
    const wr = cards.find((c) => c.id === 'Win Rate by Value')!;

    it('divides Bookings sum by Atbats sum', () => {
      // 1,000,000 / 2,000,000 = 0.5
      expect(wr.value).toBeCloseTo(0.5, 5);
    });
  });

  describe('zero-denominator guard', () => {
    it('returns 0 for win rate when no atbats exist', () => {
      const noAtbats = FIXTURES.filter((r) => r.KPI !== 'Atbats');
      const emptyIdx = buildIndex(noAtbats);
      const cards = deriveKpiCards(emptyIdx);
      const wr = cards.find((c) => c.id === 'Win Rate by Value')!;
      expect(wr.value).toBe(0);
    });
  });

  describe('deriveDrillDown', () => {
    const dd = deriveDrillDown('Bookings', idx);

    it('builds a time series with correct length', () => {
      // 3 quarters in fixture
      expect(dd.timeSeries.length).toBe(3);
    });

    it('produces byTheater breakdown', () => {
      expect(dd.byTheater.length).toBeGreaterThan(0);
    });
  });
});
