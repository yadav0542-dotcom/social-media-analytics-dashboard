import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { AnalyticsOverviewResponse } from '../../types';
import { compactNumber, shortDate } from '../../utils/format';

export function AnalyticsChart({ trend }: { trend: AnalyticsOverviewResponse['trend'] }) {
  if (!trend.length) return <div className="grid h-[250px] place-items-center rounded-xl bg-paper px-5 text-center text-sm text-muted">No content performance data is available for this period.</div>;
  return <div className="h-[250px] w-full"><ResponsiveContainer width="100%" height="100%"><AreaChart data={trend} margin={{ top: 12, right: 8, left: -18, bottom: 0 }}>
    <defs><linearGradient id="engagementFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#56c7a5" stopOpacity={0.28} /><stop offset="95%" stopColor="#56c7a5" stopOpacity={0.015} /></linearGradient><linearGradient id="reachFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#ef7d69" stopOpacity={0.22} /><stop offset="95%" stopColor="#ef7d69" stopOpacity={0.015} /></linearGradient></defs>
    <CartesianGrid stroke="#e9eeea" strokeDasharray="3 4" vertical={false} />
    <XAxis dataKey="date" tickFormatter={shortDate} tickLine={false} axisLine={false} tick={{ fill: '#89938d', fontSize: 10 }} dy={9} minTickGap={24} />
    <YAxis yAxisId="reach" tickFormatter={compactNumber} tickLine={false} axisLine={false} tick={{ fill: '#89938d', fontSize: 10 }} />
    <YAxis yAxisId="engagement" orientation="right" tickFormatter={compactNumber} tickLine={false} axisLine={false} tick={{ fill: '#89938d', fontSize: 10 }} width={36} />
    <Tooltip labelFormatter={(label) => shortDate(String(label))} formatter={(value, name) => [compactNumber(Number(value)), name]} contentStyle={{ border: '1px solid #e3e9e5', borderRadius: 10, fontSize: 12 }} />
    <Area yAxisId="reach" type="monotone" dataKey="reach" name="Reach" stroke="#d96c59" strokeWidth={2.5} fill="url(#reachFill)" activeDot={{ r: 4, fill: '#d96c59', stroke: '#fff', strokeWidth: 2 }} />
    <Area yAxisId="engagement" type="monotone" dataKey="engagement" name="Engagement" stroke="#248b6a" strokeWidth={2.5} fill="url(#engagementFill)" activeDot={{ r: 4, fill: '#248b6a', stroke: '#fff', strokeWidth: 2 }} />
  </AreaChart></ResponsiveContainer></div>;
}

export function AudienceChart({ trend }: { trend: AnalyticsOverviewResponse['audienceTrend'] }) {
  if (!trend.length) return <div className="grid h-[250px] place-items-center rounded-xl bg-paper px-5 text-center text-sm text-muted">Audience history will appear here after follower metrics have been synced.</div>;
  return <div className="h-[250px] w-full"><ResponsiveContainer width="100%" height="100%"><AreaChart data={trend} margin={{ top: 12, right: 8, left: -18, bottom: 0 }}>
    <defs><linearGradient id="audienceFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#9b8be2" stopOpacity={0.26} /><stop offset="95%" stopColor="#9b8be2" stopOpacity={0.015} /></linearGradient></defs>
    <CartesianGrid stroke="#e9eeea" strokeDasharray="3 4" vertical={false} />
    <XAxis dataKey="date" tickFormatter={shortDate} tickLine={false} axisLine={false} tick={{ fill: '#89938d', fontSize: 10 }} dy={9} minTickGap={24} />
    <YAxis tickFormatter={compactNumber} tickLine={false} axisLine={false} tick={{ fill: '#89938d', fontSize: 10 }} />
    <Tooltip labelFormatter={(label) => shortDate(String(label))} formatter={(value) => [compactNumber(Number(value)), 'Followers']} contentStyle={{ border: '1px solid #e3e9e5', borderRadius: 10, fontSize: 12 }} />
    <Area type="monotone" dataKey="followers" name="Followers" stroke="#8372ce" strokeWidth={2.5} fill="url(#audienceFill)" activeDot={{ r: 4, fill: '#8372ce', stroke: '#fff', strokeWidth: 2 }} />
  </AreaChart></ResponsiveContainer></div>;
}
