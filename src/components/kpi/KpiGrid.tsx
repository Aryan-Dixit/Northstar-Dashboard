import React from 'react';
import type { KpiCard } from '../../types';
import { KpiCardItem } from './KpiCardItem';

interface KpiGridProps {
  cards: KpiCard[];
  onSelect: (id: KpiCard['id'], triggerEl: HTMLButtonElement) => void;
}

export const KpiGrid: React.FC<KpiGridProps> = ({ cards, onSelect }) => {
  return (
    <section className="kpi-grid" aria-label="KPI overview">
      {cards.map((card, i) => (
        <KpiCardItem
          key={card.id}
          card={card}
          onClick={onSelect}
          index={i}
        />
      ))}
    </section>
  );
};
