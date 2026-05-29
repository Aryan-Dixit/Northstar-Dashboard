/**
 * useKpiData.ts
 * -------------
 * Loads the CSV once and memoises the derived KPI cards and index.
 * Components never call the data layer directly.
 */

import { useState, useEffect, useMemo } from 'react';
import { loadCsv } from '../data/loader';
import { buildIndex, deriveKpiCards, deriveDrillDown } from '../data/kpiEngine';
import type { KpiCard, DrillDownData, KpiName, LoadState } from '../types';

interface UseKpiDataReturn {
  cards: KpiCard[];
  getDrillDown: (kpi: KpiName) => DrillDownData;
  loadState: LoadState;
  error: string | null;
}

export function useKpiData(): UseKpiDataReturn {
  const [loadState, setLoadState] = useState<LoadState>('idle');
  const [error, setError] = useState<string | null>(null);
  const [rawRows, setRawRows] = useState<Awaited<ReturnType<typeof loadCsv>>>([]);

  useEffect(() => {
    let cancelled = false;
    setLoadState('loading');

    loadCsv()
      .then((rows) => {
        if (!cancelled) {
          setRawRows(rows);
          setLoadState('success');
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Unknown error loading data');
          setLoadState('error');
        }
      });

    return () => { cancelled = true; };
  }, []);

  const idx = useMemo(() => buildIndex(rawRows), [rawRows]);
  const cards = useMemo(() => (rawRows.length > 0 ? deriveKpiCards(idx) : []), [idx, rawRows]);

  const getDrillDown = useMemo(
    () => (kpi: KpiName) => deriveDrillDown(kpi, idx),
    [idx]
  );

  return { cards, getDrillDown, loadState, error };
}
