import { CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { formatShort } from '../domain/dates';
import type { PlanPoint } from '../domain/progressStats';

/** Plan vs actual hours (Phase 1). Loaded lazily so Recharts stays out of the first load. */
export default function PlanChart({ points, today }: { points: PlanPoint[]; today: string }) {
  const data = points.map((p) => ({ ...p, label: formatShort(p.date).slice(4) }));
  const todayPoint = [...data].reverse().find((p) => p.date <= today);
  return (
    <ResponsiveContainer width="100%" height={220}>
      <LineChart data={data} margin={{ top: 8, right: 12, bottom: 0, left: -12 }}>
        <CartesianGrid stroke="#e2e8f0" vertical={false} />
        <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#5b6b80' }} interval={Math.ceil(data.length / 5)} tickLine={false} axisLine={{ stroke: '#c9d1dc' }} />
        <YAxis tick={{ fontSize: 11, fill: '#5b6b80' }} tickLine={false} axisLine={false} width={44} domain={[0, (max: number) => Math.ceil(max / 50) * 50]} allowDecimals={false} />
        <Tooltip
          formatter={(v, name) => [`${Math.round(Number(v) * 10) / 10} h`, name === 'planned' ? 'Planned' : 'Learned']}
          labelFormatter={(_, p) => (p?.[0] ? `Plan Day ${p[0].payload.planDay} · ${formatShort(p[0].payload.date)}` : '')}
        />
        {todayPoint && <ReferenceLine x={todayPoint.label} stroke="#224f92" strokeDasharray="2 3" label={{ value: 'Today', fontSize: 11, fill: '#224f92', position: 'insideTopRight' }} />}
        <Line type="linear" dataKey="planned" stroke="#9aa6b6" strokeWidth={2.5} strokeDasharray="7 5" dot={false} isAnimationActive={false} />
        <Line type="linear" dataKey="actual" stroke="#2e7cf6" strokeWidth={3} dot={false} connectNulls={false} isAnimationActive={false} />
      </LineChart>
    </ResponsiveContainer>
  );
}
