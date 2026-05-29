import React, { useState, useRef, useCallback } from 'react';
import { useKpiData } from '../hooks/useKpiData';
import { KpiGrid } from '../components/kpi/KpiGrid';
import { DrillDownPanel } from '../components/kpi/DrillDownPanel';
import type { KpiName } from '../types';

export const DashboardPage: React.FC = () => {
  const { cards, getDrillDown, loadState, error } = useKpiData();
  const [selectedKpi, setSelectedKpi] = useState<KpiName | null>(null);

  // Track which card button triggered the drill-down so we can return focus to it on close
  const lastFocusedCardRef = useRef<HTMLButtonElement | null>(null);

  const handleSelect = useCallback((id: KpiName, triggerEl: HTMLButtonElement) => {
    lastFocusedCardRef.current = triggerEl;
    setSelectedKpi(id);
  }, []);

  const handleBack = useCallback(() => {
    setSelectedKpi(null);
    // Return focus to the card that opened the drill-down
    requestAnimationFrame(() => {
      lastFocusedCardRef.current?.focus();
    });
  }, []);

  // Global Escape key closes drill-down
  React.useEffect(() => {
    if (!selectedKpi) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') handleBack();
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [selectedKpi, handleBack]);

  // --- Loading state ---
  if (loadState === 'idle' || loadState === 'loading') {
    return (
      <div className="state-screen" aria-live="polite" aria-busy="true">
        <div className="loader" aria-hidden="true">
          <div className="loader__ring" />
        </div>
        <p className="state-screen__text">Loading KPI data…</p>
      </div>
    );
  }

  // --- Error state ---
  if (loadState === 'error') {
    return (
      <div className="state-screen state-screen--error" role="alert">
        <span className="state-screen__icon" aria-hidden="true">⚠️</span>
        <h2 className="state-screen__heading">Failed to load data</h2>
        <p className="state-screen__text">{error}</p>
        <p className="state-screen__hint">
          Ensure <code>kpi_dataset.csv</code> is in the <code>/public</code> directory and restart the dev server.
        </p>
      </div>
    );
  }

  // --- Empty state ---
  if (cards.length === 0) {
    return (
      <div className="state-screen" role="status">
        <p className="state-screen__text">No KPI data found. Check the dataset.</p>
      </div>
    );
  }

  // --- Drill-down view ---
  if (selectedKpi) {
    const drillData = getDrillDown(selectedKpi);
    return (
      <div className="page-wrapper">
        <DrillDownPanel data={drillData} onBack={handleBack} />
      </div>
    );
  }

  // --- Grid view ---
  return (
    <div className="page-wrapper">
      <header className="dashboard-header">
        <div className="dashboard-header__brand">
          <span className="brand-star" aria-hidden="true">✦</span>
          <span className="brand-name">NorthStar</span>
          <span className="brand-sub">Analytics</span>
        </div>
        <div className="dashboard-header__meta">
          <span className="header-label">Executive KPI Dashboard</span>
          <span className="header-period">Current Period: <strong>4QFY26</strong></span>
        </div>
      </header>

      <KpiGrid cards={cards} onSelect={handleSelect} />
    </div>
  );
};
