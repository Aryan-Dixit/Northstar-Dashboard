export interface RawRow {
  KPI: string;
  KPI_VALUE: number;
  FISCAL_QUARTER_NAME: string;
  FISCAL_QUARTER_KEY: number;
  FISCAL_MONTH_NAME: string;
  FISCAL_MONTH_KEY: number;
  FISCAL_YEAR_NAME: string;
  THEATER: string;
  PRODUCT: string;
  SEGMENT: string;
  OPPORTUNITY_ID: string;
  ACCOUNT_ID: string;
  ACCOUNT_NAME: string;
  RECORD_TYPE: string;
  NEW_LOGO_FLAG: 'Y' | 'N';
  DEAL_VELOCITY: number | null;
  SYMBOL: string;
}

export type KpiName =
  | 'Bookings'
  | 'Open Pipeline'
  | 'IQC Pipeline'
  | 'Renewal Bookings'
  | 'Average Deal Size'
  | 'New Logos'
  | 'Win Rate by Value';

export type Dimension = 'THEATER' | 'PRODUCT' | 'SEGMENT';

export interface KpiCard {
  id: KpiName;
  label: string;
  value: number;
  format: 'currency' | 'number' | 'percent';
  currentQuarter: string;
  qoqDelta: number;       // absolute
  qoqPct: number;         // percent
  yoyDelta: number;
  yoyPct: number;
  /** positive delta = good for this KPI */
  positiveIsGood: boolean;
  sparkline: { quarter: string; value: number }[];
}

export interface QuarterlyValue {
  quarter: string;
  quarterKey: number;
  value: number;
}

export interface DimensionBreakdown {
  label: string;
  value: number;
}

export interface DrillDownData {
  kpi: KpiName;
  format: 'currency' | 'number' | 'percent';
  currentQuarter: string;
  currentValue: number;
  qoqDelta: number;
  qoqPct: number;
  yoyDelta: number;
  yoyPct: number;
  positiveIsGood: boolean;
  timeSeries: QuarterlyValue[];
  byTheater: DimensionBreakdown[];
  byProduct: DimensionBreakdown[];
  bySegment: DimensionBreakdown[];
}

export type LoadState = 'idle' | 'loading' | 'success' | 'error';
