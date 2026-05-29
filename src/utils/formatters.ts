/**
 * Compact number/currency/percent formatters used throughout the dashboard.
 * All formatting is centralised here so the presentation layer never
 * needs to know about Intl.NumberFormat configuration details.
 */

const USD = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 1 });
const NUM = new Intl.NumberFormat('en-US', { maximumFractionDigits: 1 });
const PCT = new Intl.NumberFormat('en-US', { style: 'percent', minimumFractionDigits: 1, maximumFractionDigits: 1 });

function compactCurrency(value: number): string {
  const abs = Math.abs(value);
  const sign = value < 0 ? '-' : '';
  if (abs >= 1_000_000_000) return `${sign}$${(abs / 1_000_000_000).toFixed(1)}B`;
  if (abs >= 1_000_000) return `${sign}$${(abs / 1_000_000).toFixed(1)}M`;
  if (abs >= 1_000) return `${sign}$${(abs / 1_000).toFixed(1)}K`;
  return USD.format(value);
}

function compactNumber(value: number): string {
  const abs = Math.abs(value);
  const sign = value < 0 ? '-' : '';
  if (abs >= 1_000_000) return `${sign}${(abs / 1_000_000).toFixed(1)}M`;
  if (abs >= 1_000) return `${sign}${(abs / 1_000).toFixed(1)}K`;
  return NUM.format(value);
}

function compactPercent(value: number): string {
  // value is expected as a decimal ratio (0.124 = 12.4%)
  return PCT.format(value);
}

export type FormatType = 'currency' | 'number' | 'percent';

export function formatValue(value: number, format: FormatType): string {
  switch (format) {
    case 'currency': return compactCurrency(value);
    case 'number': return compactNumber(value);
    case 'percent': return compactPercent(value);
  }
}

export function formatDelta(value: number, format: FormatType): string {
  const sign = value > 0 ? '+' : '';
  switch (format) {
    case 'currency': return `${sign}${compactCurrency(value)}`;
    case 'number': return `${sign}${compactNumber(value)}`;
    case 'percent': return `${sign}${compactPercent(value)}`;
  }
}

export function formatPct(value: number): string {
  // value is a decimal ratio
  const sign = value > 0 ? '+' : '';
  return `${sign}${PCT.format(value)}`;
}
