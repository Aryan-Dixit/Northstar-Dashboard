import React from 'react';
import { formatPct, formatDelta, type FormatType } from '../../utils/formatters';

interface DeltaBadgeProps {
  delta: number;
  pct: number;
  format: FormatType;
  positiveIsGood: boolean;
  size?: 'sm' | 'md';
}

export const DeltaBadge: React.FC<DeltaBadgeProps> = ({
  delta,
  pct,
  format,
  positiveIsGood,
  size = 'md',
}) => {
  const isPositive = delta >= 0;
  const isGood = positiveIsGood ? isPositive : !isPositive;

  const colorClass = isGood ? 'delta-good' : 'delta-bad';
  const arrow = isPositive ? '↑' : '↓';

  return (
    <span className={`delta-badge ${colorClass} delta-${size}`} aria-label={`${formatPct(pct)} change`}>
      <span className="delta-arrow" aria-hidden="true">{arrow}</span>
      <span className="delta-pct">{formatPct(pct)}</span>
      <span className="delta-abs">({formatDelta(delta, format)})</span>
    </span>
  );
};
