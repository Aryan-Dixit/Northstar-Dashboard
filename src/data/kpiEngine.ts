/**
 * kpiEngine.ts
 * -----------
 * Pure data-layer module. All KPI derivations live here so they can be
 * unit-tested in isolation from any React component.
 *
 * Design decisions:
 *  - We pre-group rows by (KPI, quarter) once and reuse those groups for
 *    every calculation to avoid O(n) passes per KPI.
 *  - Each KPI compute function receives only the rows it needs, keeping
 *    the interface narrow and testable.
 *  - Percent deltas guard against zero denominators.
 */

import type {
  RawRow,
  KpiName,
  KpiCard,
  DrillDownData,
  QuarterlyValue,
  DimensionBreakdown,
  Dimension,
} from '../types';

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const CURRENT_QUARTER_KEY = 20264; // 4QFY26
const PRIOR_QUARTER_KEY = 20263;   // 3QFY26
const YOY_QUARTER_KEY = 20254;     // 4QFY25

/** Canonical display order for quarters */
const QUARTER_ORDER: Record<number, number> = {
  20254: 0,
  20261: 1,
  20262: 2,
  20263: 3,
  20264: 4,
};

// ---------------------------------------------------------------------------
// Low-level helpers
// ---------------------------------------------------------------------------

function safePct(numerator: number, denominator: number): number {
  if (denominator === 0) return 0;
  return numerator / denominator;
}

function sumRows(rows: RawRow[]): number {
  return rows.reduce((acc, r) => acc + r.KPI_VALUE, 0);
}

function distinctCount(rows: RawRow[], key: keyof RawRow): number {
  return new Set(rows.map((r) => r[key] as string)).size;
}

// ---------------------------------------------------------------------------
// Pre-grouping
// ---------------------------------------------------------------------------

type QuarterGroup = Map<number, RawRow[]>;
type KpiQuarterIndex = Map<string, QuarterGroup>;

export function buildIndex(rows: RawRow[]): KpiQuarterIndex {
  const idx: KpiQuarterIndex = new Map();
  for (const row of rows) {
    if (!idx.has(row.KPI)) idx.set(row.KPI, new Map());
    const qMap = idx.get(row.KPI)!;
    if (!qMap.has(row.FISCAL_QUARTER_KEY)) qMap.set(row.FISCAL_QUARTER_KEY, []);
    qMap.get(row.FISCAL_QUARTER_KEY)!.push(row);
  }
  return idx;
}

function getRows(idx: KpiQuarterIndex, kpi: string, qKey: number): RawRow[] {
  return idx.get(kpi)?.get(qKey) ?? [];
}

function getAllQuarterKeys(idx: KpiQuarterIndex, kpi: string): number[] {
  return Array.from(idx.get(kpi)?.keys() ?? []).sort((a, b) => QUARTER_ORDER[a] - QUARTER_ORDER[b]);
}

// ---------------------------------------------------------------------------
// Per-quarter KPI computers
// ---------------------------------------------------------------------------

function computeBookings(rows: RawRow[]): number {
  return sumRows(rows);
}

function computeOpenPipeline(rows: RawRow[]): number {
  return sumRows(rows);
}

function computeIqcPipeline(rows: RawRow[]): number {
  return sumRows(rows);
}

function computeRenewalBookings(rows: RawRow[]): number {
  return sumRows(rows);
}

function computeAverageDealSize(bookingRows: RawRow[]): number {
  const total = sumRows(bookingRows);
  const count = distinctCount(bookingRows, 'OPPORTUNITY_ID');
  return safePct(total, count);
}

function computeNewLogos(bookingRows: RawRow[]): number {
  const newLogoRows = bookingRows.filter((r) => r.NEW_LOGO_FLAG === 'Y');
  return distinctCount(newLogoRows, 'ACCOUNT_ID');
}

function computeWinRate(bookingRows: RawRow[], atbatRows: RawRow[]): number {
  return safePct(sumRows(bookingRows), sumRows(atbatRows));
}

// ---------------------------------------------------------------------------
// Unified dispatcher
// ---------------------------------------------------------------------------

function computeKpiForRows(
  kpiName: KpiName,
  idx: KpiQuarterIndex,
  qKey: number
): number {
  switch (kpiName) {
    case 'Bookings':
      return computeBookings(getRows(idx, 'Bookings', qKey));
    case 'Open Pipeline':
      return computeOpenPipeline(getRows(idx, 'Open Pipeline', qKey));
    case 'IQC Pipeline':
      return computeIqcPipeline(getRows(idx, 'IQC Pipeline', qKey));
    case 'Renewal Bookings':
      return computeRenewalBookings(getRows(idx, 'Renewal Bookings', qKey));
    case 'Average Deal Size':
      return computeAverageDealSize(getRows(idx, 'Bookings', qKey));
    case 'New Logos':
      return computeNewLogos(getRows(idx, 'Bookings', qKey));
    case 'Win Rate by Value':
      return computeWinRate(
        getRows(idx, 'Bookings', qKey),
        getRows(idx, 'Atbats', qKey)
      );
  }
}

// ---------------------------------------------------------------------------
// Quarter name lookup
// ---------------------------------------------------------------------------

function getQuarterName(idx: KpiQuarterIndex, qKey: number): string {
  for (const qMap of idx.values()) {
    const rows = qMap.get(qKey);
    if (rows && rows.length > 0) return rows[0].FISCAL_QUARTER_NAME;
  }
  return String(qKey);
}

// ---------------------------------------------------------------------------
// KPI metadata
// ---------------------------------------------------------------------------

interface KpiMeta {
  id: KpiName;
  label: string;
  format: 'currency' | 'number' | 'percent';
  positiveIsGood: boolean;
}

const KPI_META: KpiMeta[] = [
  { id: 'Bookings', label: 'Bookings', format: 'currency', positiveIsGood: true },
  { id: 'Open Pipeline', label: 'Open Pipeline', format: 'currency', positiveIsGood: true },
  { id: 'IQC Pipeline', label: 'IQC Pipeline', format: 'currency', positiveIsGood: true },
  { id: 'Renewal Bookings', label: 'Renewal Bookings', format: 'currency', positiveIsGood: true },
  { id: 'Average Deal Size', label: 'Avg Deal Size', format: 'currency', positiveIsGood: true },
  { id: 'New Logos', label: 'New Logos', format: 'number', positiveIsGood: true },
  { id: 'Win Rate by Value', label: 'Win Rate', format: 'percent', positiveIsGood: true },
];

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

export function deriveKpiCards(idx: KpiQuarterIndex): KpiCard[] {
  const currentQName = getQuarterName(idx, CURRENT_QUARTER_KEY);

  return KPI_META.map((meta) => {
    const current = computeKpiForRows(meta.id, idx, CURRENT_QUARTER_KEY);
    const prior = computeKpiForRows(meta.id, idx, PRIOR_QUARTER_KEY);
    const yoy = computeKpiForRows(meta.id, idx, YOY_QUARTER_KEY);

    const qoqDelta = current - prior;
    const qoqPct = safePct(qoqDelta, prior);
    const yoyDelta = current - yoy;
    const yoyPct = safePct(yoyDelta, yoy);

    // Build sparkline across all available quarters for this KPI's source data
    const baseKpi = meta.id === 'Average Deal Size' || meta.id === 'New Logos' || meta.id === 'Win Rate by Value'
      ? 'Bookings'
      : meta.id;
    const qKeys = getAllQuarterKeys(idx, baseKpi);
    const sparkline = qKeys.map((qk) => ({
      quarter: getQuarterName(idx, qk),
      value: computeKpiForRows(meta.id, idx, qk),
    }));

    return {
      id: meta.id,
      label: meta.label,
      value: current,
      format: meta.format,
      currentQuarter: currentQName,
      qoqDelta,
      qoqPct,
      yoyDelta,
      yoyPct,
      positiveIsGood: meta.positiveIsGood,
      sparkline,
    };
  });
}

function dimensionBreakdown(
  kpiName: KpiName,
  idx: KpiQuarterIndex,
  qKey: number,
  dimension: Dimension
): DimensionBreakdown[] {
  // Collect raw rows for this KPI / quarter
  const baseKpi =
    kpiName === 'Average Deal Size' || kpiName === 'New Logos'
      ? 'Bookings'
      : kpiName === 'Win Rate by Value'
      ? 'Bookings'
      : kpiName;

  const rows = getRows(idx, baseKpi, qKey);
  const atbatRows = kpiName === 'Win Rate by Value' ? getRows(idx, 'Atbats', qKey) : [];

  // Group by dimension
  const groups = new Map<string, RawRow[]>();
  for (const row of rows) {
    const key = row[dimension] as string;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key)!.push(row);
  }

  const results: DimensionBreakdown[] = [];
  for (const [label, dimRows] of groups) {
    let value: number;
    if (kpiName === 'Average Deal Size') {
      value = computeAverageDealSize(dimRows);
    } else if (kpiName === 'New Logos') {
      value = computeNewLogos(dimRows);
    } else if (kpiName === 'Win Rate by Value') {
      // For win rate by dimension: group atbats by same dimension
      const atbatGroups = new Map<string, RawRow[]>();
      for (const r of atbatRows) {
        const k = r[dimension] as string;
        if (!atbatGroups.has(k)) atbatGroups.set(k, []);
        atbatGroups.get(k)!.push(r);
      }
      value = computeWinRate(dimRows, atbatGroups.get(label) ?? []);
    } else {
      value = sumRows(dimRows);
    }
    results.push({ label, value });
  }

  return results.sort((a, b) => b.value - a.value);
}

export function deriveDrillDown(kpiName: KpiName, idx: KpiQuarterIndex): DrillDownData {
  const meta = KPI_META.find((m) => m.id === kpiName)!;

  const current = computeKpiForRows(kpiName, idx, CURRENT_QUARTER_KEY);
  const prior = computeKpiForRows(kpiName, idx, PRIOR_QUARTER_KEY);
  const yoy = computeKpiForRows(kpiName, idx, YOY_QUARTER_KEY);

  const qoqDelta = current - prior;
  const qoqPct = safePct(qoqDelta, prior);
  const yoyDelta = current - yoy;
  const yoyPct = safePct(yoyDelta, yoy);

  // Time series across all 5 quarters
  const baseKpi =
    kpiName === 'Average Deal Size' || kpiName === 'New Logos' || kpiName === 'Win Rate by Value'
      ? 'Bookings'
      : kpiName;
  const qKeys = getAllQuarterKeys(idx, baseKpi);
  const timeSeries: QuarterlyValue[] = qKeys.map((qk) => ({
    quarter: getQuarterName(idx, qk),
    quarterKey: qk,
    value: computeKpiForRows(kpiName, idx, qk),
  }));

  return {
    kpi: kpiName,
    format: meta.format,
    currentQuarter: getQuarterName(idx, CURRENT_QUARTER_KEY),
    currentValue: current,
    qoqDelta,
    qoqPct,
    yoyDelta,
    yoyPct,
    positiveIsGood: meta.positiveIsGood,
    timeSeries,
    byTheater: dimensionBreakdown(kpiName, idx, CURRENT_QUARTER_KEY, 'THEATER'),
    byProduct: dimensionBreakdown(kpiName, idx, CURRENT_QUARTER_KEY, 'PRODUCT'),
    bySegment: dimensionBreakdown(kpiName, idx, CURRENT_QUARTER_KEY, 'SEGMENT'),
  };
}
