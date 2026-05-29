import React, { useState, useRef, useEffect } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Cell,
  LineChart,
  Line,
  ReferenceLine,
} from 'recharts';
import type { DrillDownData, Dimension } from '../../types';
import { formatValue, formatDelta, formatPct } from '../../utils/formatters';
import { DeltaBadge } from '../ui/DeltaBadge';

interface DrillDownPanelProps {
  data: DrillDownData;
  onBack: () => void;
}

const DIMENSION_OPTIONS: { value: Dimension; label: string }[] = [
  { value: 'THEATER', label: 'Theater' },
  { value: 'PRODUCT', label: 'Product' },
  { value: 'SEGMENT', label: 'Segment' },
];

const KPI_LABELS: Record<string, string> = {
  Bookings: 'Bookings',
  'Open Pipeline': 'Open Pipeline',
  'IQC Pipeline': 'IQC Pipeline',
  'Renewal Bookings': 'Renewal Bookings',
  'Average Deal Size': 'Avg Deal Size',
  'New Logos': 'New Logos',
  'Win Rate by Value': 'Win Rate',
};

export const DrillDownPanel: React.FC<DrillDownPanelProps> = ({ data, onBack }) => {
  const [activeDim, setActiveDim] = useState<Dimension>('THEATER');
  const backBtnRef = useRef<HTMLButtonElement>(null);

  // Move focus to the back button when panel mounts (keyboard accessibility)
  useEffect(() => {
    backBtnRef.current?.focus();
  }, []);

  const dimData = activeDim === 'THEATER'
    ? data.byTheater
    : activeDim === 'PRODUCT'
    ? data.byProduct
    : data.bySegment;

  const tooltipStyle = {
    background: 'var(--bg-surface)',
    border: '1px solid var(--border)',
    borderRadius: '8px',
    color: 'var(--text-primary)',
    fontSize: '12px',
  };

  // Derive the "prior" value for the growth table.
  // For percent-format KPIs the prior value is also a ratio — keep it as such.
  const qoqPriorValue = data.currentValue - data.qoqDelta;
  const yoyPriorValue = data.currentValue - data.yoyDelta;

  const deltaColorClass = (delta: number): string => {
    const isPositive = delta >= 0;
    return isPositive
      ? data.positiveIsGood ? 'cell-good' : 'cell-bad'
      : data.positiveIsGood ? 'cell-bad' : 'cell-good';
  };

  return (
    <div className="drilldown" role="main" aria-label={`${KPI_LABELS[data.kpi]} drill-down`}>
      {/* Back nav — receives focus on mount; Escape is handled at page level */}
      <button
        ref={backBtnRef}
        className="drilldown__back"
        onClick={onBack}
        aria-label="Back to KPI grid"
      >
        <span aria-hidden="true">←</span> All KPIs
      </button>

      {/* Header */}
      <div className="drilldown__header">
        <div>
          <h2 className="drilldown__title">{KPI_LABELS[data.kpi]}</h2>
          <p className="drilldown__quarter">{data.currentQuarter}</p>
        </div>
        <div className="drilldown__hero-value">
          {formatValue(data.currentValue, data.format)}
        </div>
      </div>

      {/* Delta stats */}
      <div className="drilldown__deltas">
        <div className="delta-stat">
          <span className="delta-stat__label">vs Prior Quarter (QoQ)</span>
          <div className="delta-stat__values">
            <DeltaBadge
              delta={data.qoqDelta}
              pct={data.qoqPct}
              format={data.format}
              positiveIsGood={data.positiveIsGood}
            />
            <span className="delta-stat__detail">
              {formatDelta(data.qoqDelta, data.format)} / {formatPct(data.qoqPct)}
            </span>
          </div>
        </div>

        <div className="delta-stat__divider" aria-hidden="true" />

        <div className="delta-stat">
          <span className="delta-stat__label">vs Same Quarter Last Year (YoY)</span>
          <div className="delta-stat__values">
            <DeltaBadge
              delta={data.yoyDelta}
              pct={data.yoyPct}
              format={data.format}
              positiveIsGood={data.positiveIsGood}
            />
            <span className="delta-stat__detail">
              {formatDelta(data.yoyDelta, data.format)} / {formatPct(data.yoyPct)}
            </span>
          </div>
        </div>
      </div>

      {/* Charts row */}
      <div className="drilldown__charts">
        {/* Time series */}
        <div className="chart-card">
          <h3 className="chart-card__title">Quarterly Trend</h3>
          <ResponsiveContainer width="100%" height={220}>
            <LineChart data={data.timeSeries} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis
                dataKey="quarter"
                tick={{ fill: 'var(--text-muted)', fontSize: 11 }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                tickFormatter={(v) => formatValue(v, data.format)}
                tick={{ fill: 'var(--text-muted)', fontSize: 10 }}
                axisLine={false}
                tickLine={false}
                width={70}
              />
              <Tooltip
                contentStyle={tooltipStyle}
                formatter={(v) => [formatValue(v as number, data.format), KPI_LABELS[data.kpi]]}
              />
              <ReferenceLine
                x={data.currentQuarter}
                stroke="var(--accent-blue)"
                strokeDasharray="4 2"
                opacity={0.5}
              />
              <Line
                type="monotone"
                dataKey="value"
                stroke="var(--accent-blue)"
                strokeWidth={2.5}
                dot={{ r: 4, fill: 'var(--accent-blue)', strokeWidth: 0 }}
                activeDot={{ r: 6, fill: 'var(--accent-blue)' }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Dimension breakdown */}
        <div className="chart-card">
          <div className="chart-card__header">
            <h3 className="chart-card__title">Breakdown — {data.currentQuarter}</h3>
            <div className="dim-toggle" role="group" aria-label="Select breakdown dimension">
              {DIMENSION_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  className={`dim-btn ${activeDim === opt.value ? 'dim-btn--active' : ''}`}
                  onClick={() => setActiveDim(opt.value)}
                  aria-pressed={activeDim === opt.value}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={dimData} layout="vertical" margin={{ top: 4, right: 16, left: 16, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="var(--border)" />
              <XAxis
                type="number"
                tickFormatter={(v) => formatValue(v, data.format)}
                tick={{ fill: 'var(--text-muted)', fontSize: 10 }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                type="category"
                dataKey="label"
                tick={{ fill: 'var(--text-primary)', fontSize: 12 }}
                axisLine={false}
                tickLine={false}
                width={90}
              />
              <Tooltip
                contentStyle={tooltipStyle}
                formatter={(v) => [formatValue(v as number, data.format), KPI_LABELS[data.kpi]]}
              />
              <Bar dataKey="value" radius={[0, 4, 4, 0]}>
                {dimData.map((_, index) => (
                  <Cell
                    key={index}
                    fill={
                      index === 0
                        ? 'var(--accent-blue)'
                        : index === 1
                        ? 'var(--accent-teal)'
                        : 'var(--accent-purple)'
                    }
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Growth summary table */}
      <div className="growth-table-wrap">
        <h3 className="chart-card__title" style={{ marginBottom: '12px' }}>Growth Summary</h3>
        <table className="growth-table" aria-label="Growth summary table">
          <thead>
            <tr>
              <th scope="col">Comparison</th>
              <th scope="col">Current ({data.currentQuarter})</th>
              <th scope="col">Prior Period</th>
              <th scope="col">Δ Absolute</th>
              <th scope="col">Δ %</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>QoQ (vs 3QFY26)</td>
              <td>{formatValue(data.currentValue, data.format)}</td>
              <td>{formatValue(qoqPriorValue, data.format)}</td>
              <td className={deltaColorClass(data.qoqDelta)}>
                {formatDelta(data.qoqDelta, data.format)}
              </td>
              <td className={deltaColorClass(data.qoqDelta)}>
                {formatPct(data.qoqPct)}
              </td>
            </tr>
            <tr>
              <td>YoY (vs 4QFY25)</td>
              <td>{formatValue(data.currentValue, data.format)}</td>
              <td>{formatValue(yoyPriorValue, data.format)}</td>
              <td className={deltaColorClass(data.yoyDelta)}>
                {formatDelta(data.yoyDelta, data.format)}
              </td>
              <td className={deltaColorClass(data.yoyDelta)}>
                {formatPct(data.yoyPct)}
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
};
