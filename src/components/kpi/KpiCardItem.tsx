import React from 'react';
import type { KpiCard } from '../../types';
import { formatValue } from '../../utils/formatters';
import { DeltaBadge } from '../ui/DeltaBadge';
import { Sparkline } from '../ui/Sparkline';

interface KpiCardProps {
  card: KpiCard;
  onClick: (id: KpiCard['id'], triggerEl: HTMLButtonElement) => void;
  index: number;
}

export const KpiCardItem: React.FC<KpiCardProps> = ({ card, onClick, index }) => {
  const lastFiveSparkline = card.sparkline.slice(-5);
  const isPositiveTrend = card.qoqDelta >= 0;
  const isTrendGood = card.positiveIsGood ? isPositiveTrend : !isPositiveTrend;

  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    onClick(card.id, e.currentTarget);
  };

  return (
    <button
      className="kpi-card"
      onClick={handleClick}
      style={{ animationDelay: `${index * 60}ms` }}
      aria-label={`${card.label}: ${formatValue(card.value, card.format)}. Click to see details.`}
    >
      <div className="kpi-card__header">
        <span className="kpi-card__label">{card.label}</span>
        <span
          className={`kpi-card__trend-icon ${isTrendGood ? 'trend-good' : 'trend-bad'}`}
          aria-hidden="true"
        >
          {isPositiveTrend ? '↑' : '↓'}
        </span>
      </div>

      <div className="kpi-card__value" aria-label={`Value: ${formatValue(card.value, card.format)}`}>
        {formatValue(card.value, card.format)}
      </div>

      <div className="kpi-card__delta">
        <span className="delta-label">QoQ</span>
        <DeltaBadge
          delta={card.qoqDelta}
          pct={card.qoqPct}
          format={card.format}
          positiveIsGood={card.positiveIsGood}
          size="sm"
        />
      </div>

      <div className="kpi-card__sparkline" aria-hidden="true">
        <Sparkline
          data={lastFiveSparkline}
          format={card.format}
          positive={isTrendGood}
        />
      </div>

      <div className="kpi-card__footer">
        <span className="kpi-card__quarter">{card.currentQuarter}</span>
        <span className="kpi-card__cta" aria-hidden="true">View details →</span>
      </div>
    </button>
  );
};
