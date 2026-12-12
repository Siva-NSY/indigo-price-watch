import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Activity } from 'lucide-react';
import { formatDateIST, formatDateTimeIST, formatINR, formatShortDateIST } from '../utils/formatters';

function CustomPriceTooltip({ active, payload }) {
  if (!active || !payload || !payload.length) return null;
  const point = payload[0].payload;

  return (
    <div className="rounded-xl border border-slate-200 bg-white/95 p-3 text-xs shadow-xl backdrop-blur-sm dark:border-slate-700 dark:bg-slate-900/95">
      <div className="font-semibold text-slate-900 dark:text-white">
        {formatDateIST(point.observationDate)}
      </div>
      <div className="font-mono-num mt-1 text-base font-bold text-blue-600 dark:text-blue-400">
        {formatINR(point.price)}
      </div>
      <div className="mt-1 space-y-0.5 text-[11px] text-slate-500 dark:text-slate-400">
        <div>Fare: {point.fareType} ({point.taxIncluded ? 'Tax Incl.' : 'Base'})</div>
        <div>Recorded: {formatDateTimeIST(point.recordedAt)}</div>
        <div>
          Source: {point.source === 'INDIGO_PARTNER_API' ? 'Partner Feed' : 'Simulated Dev Feed'}
        </div>
      </div>
    </div>
  );
}

export function PriceHistoryChart({ observations, loading, periodStats }) {
  if (loading) {
    return (
      <div className="flex h-80 items-center justify-center rounded-xl border border-slate-200 bg-slate-50/50 dark:border-slate-800 dark:bg-slate-950/30">
        <div className="text-sm text-slate-500 dark:text-slate-400">Loading historical observations...</div>
      </div>
    );
  }

  if (!observations || observations.length === 0) {
    return (
      <div className="flex h-80 flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50/40 p-6 text-center dark:border-slate-800 dark:bg-slate-950/20">
        <Activity className="h-8 w-8 text-slate-400" />
        <p className="mt-3 text-sm font-semibold text-slate-900 dark:text-white">
          No observations recorded in this time interval yet
        </p>
        <p className="mt-1 max-w-md text-xs text-slate-500 dark:text-slate-400">
          IndiGo Price Watch never fabricates retroactive prices. As daily background collections run, each recorded fare will appear chronologically on this chart.
        </p>
      </div>
    );
  }

  const data = observations.map((obs) => ({
    ...obs,
    dateLabel: formatShortDateIST(obs.observationDate || obs.recordedAt),
  }));

  const prices = data.map((d) => d.price);
  const minPrice = Math.min(...prices);
  const maxPrice = Math.max(...prices);
  const pad = Math.max(Math.round((maxPrice - minPrice) * 0.15), 250);

  return (
    <div className="h-80 w-full" aria-label="Historical flight price line graph">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 16, right: 20, left: 10, bottom: 8 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.25} />
          <XAxis
            dataKey="dateLabel"
            tick={{ fontSize: 11, fill: '#94a3b8' }}
            tickLine={false}
            axisLine={{ stroke: '#475569', opacity: 0.4 }}
          />
          <YAxis
            domain={[Math.max(0, minPrice - pad), maxPrice + pad]}
            tickFormatter={(val) => `₹${Math.round(val).toLocaleString('en-IN')}`}
            tick={{ fontSize: 11, fill: '#94a3b8' }}
            tickLine={false}
            axisLine={false}
            width={72}
          />
          <Tooltip content={<CustomPriceTooltip />} />
          {periodStats?.lowestPrice && (
            <ReferenceLine
              y={periodStats.lowestPrice}
              stroke="#10b981"
              strokeDasharray="4 4"
              strokeOpacity={0.6}
            />
          )}
          <Line
            type="monotone"
            dataKey="price"
            name="Fare (INR)"
            stroke="#3b82f6"
            strokeWidth={2.5}
            dot={{ r: 4, fill: '#3b82f6', strokeWidth: 2, stroke: '#ffffff' }}
            activeDot={{ r: 6, fill: '#2563eb', strokeWidth: 2, stroke: '#ffffff' }}
            isAnimationActive={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
