import React from 'react';
import { ResponsiveContainer, LineChart, Line, Tooltip } from 'recharts';
import { formatValue, type FormatType } from '../../utils/formatters';

interface SparklineProps {
  data: { quarter: string; value: number }[];
  format: FormatType;
  positive?: boolean;
}

export const Sparkline: React.FC<SparklineProps> = ({ data, format, positive = true }) => {
  const color = positive ? 'var(--accent-green)' : 'var(--accent-red)';

  return (
    <ResponsiveContainer width="100%" height={44}>
      <LineChart data={data}>
        <Line
          type="monotone"
          dataKey="value"
          stroke={color}
          strokeWidth={2}
          dot={false}
          isAnimationActive={false}
        />
        <Tooltip
          contentStyle={{
            background: 'var(--bg-surface)',
            border: '1px solid var(--border)',
            borderRadius: '6px',
            fontSize: '11px',
            color: 'var(--text-primary)',
            padding: '4px 8px',
          }}
          formatter={(v) => [formatValue(v as number, format), ""]}
          labelStyle={{ color: 'var(--text-muted)', marginBottom: 2 }}
        />
      </LineChart>
    </ResponsiveContainer>
  );
};
