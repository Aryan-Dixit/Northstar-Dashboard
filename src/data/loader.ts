/**
 * loader.ts
 * ---------
 * Fetches and parses kpi_dataset.csv at runtime.
 * Returns typed RawRow[] so the rest of the app never touches raw strings.
 */

import Papa from 'papaparse';
import type { RawRow } from '../types';

export async function loadCsv(url = '/kpi_dataset.csv'): Promise<RawRow[]> {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to fetch CSV: ${response.status} ${response.statusText}`);
  }
  const text = await response.text();

  return new Promise((resolve, reject) => {
    Papa.parse<Record<string, string>>(text, {
      header: true,
      skipEmptyLines: true,
      complete: (result) => {
        if (result.errors.length > 0) {
          console.warn('CSV parse warnings:', result.errors);
        }
        const rows: RawRow[] = result.data.map((raw) => ({
          KPI: raw['KPI'] ?? '',
          KPI_VALUE: parseFloat(raw['KPI_VALUE']) || 0,
          FISCAL_QUARTER_NAME: raw['FISCAL_QUARTER_NAME'] ?? '',
          FISCAL_QUARTER_KEY: parseInt(raw['FISCAL_QUARTER_KEY'], 10) || 0,
          FISCAL_MONTH_NAME: raw['FISCAL_MONTH_NAME'] ?? '',
          FISCAL_MONTH_KEY: parseInt(raw['FISCAL_MONTH_KEY'], 10) || 0,
          FISCAL_YEAR_NAME: raw['FISCAL_YEAR_NAME'] ?? '',
          THEATER: raw['THEATER'] ?? '',
          PRODUCT: raw['PRODUCT'] ?? '',
          SEGMENT: raw['SEGMENT'] ?? '',
          OPPORTUNITY_ID: raw['OPPORTUNITY_ID'] ?? '',
          ACCOUNT_ID: raw['ACCOUNT_ID'] ?? '',
          ACCOUNT_NAME: raw['ACCOUNT_NAME'] ?? '',
          RECORD_TYPE: raw['RECORD_TYPE'] ?? '',
          NEW_LOGO_FLAG: (raw['NEW_LOGO_FLAG'] as 'Y' | 'N') ?? 'N',
          DEAL_VELOCITY: raw['DEAL_VELOCITY'] ? parseInt(raw['DEAL_VELOCITY'], 10) : null,
          SYMBOL: raw['SYMBOL'] ?? '',
        }));
        resolve(rows);
      },
      error: (err: Error) => reject(err),
    });
  });
}
