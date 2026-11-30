import React from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

const axis = {
  tick: { fill: 'var(--text-muted)', fontSize: 11 },
  axisLine: false,
  tickLine: false,
};

const tooltipStyle = {
  background: 'var(--surface)',
  border: '1px solid var(--line)',
  borderRadius: 10,
  boxShadow: 'var(--shadow-md)',
  fontSize: 12,
  color: 'var(--text)',
  padding: '8px 11px',
};

const tooltipLabel = { color: 'var(--text-muted)', fontSize: 11, marginBottom: 3 };

export function TrendChart({ data, height = 250, color = 'var(--forest)', label = 'Complaints' }) {
  return (
    <div className="chart-shell" style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 10, right: 8, left: -18, bottom: 0 }}>
          <defs>
            <linearGradient id={`trend-${label}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={color} stopOpacity={0.26} />
              <stop offset="100%" stopColor={color} stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke="var(--line)" strokeDasharray="3 5" vertical={false} />
          <XAxis dataKey="month" {...axis} dy={6} />
          <YAxis allowDecimals={false} {...axis} width={34} />
          <Tooltip
            contentStyle={tooltipStyle}
            labelStyle={tooltipLabel}
            cursor={{ stroke: 'var(--border-strong)', strokeDasharray: '3 4' }}
            formatter={(value) => [value, label]}
          />
          <Area
            type="monotone"
            dataKey="count"
            stroke={color}
            strokeWidth={2.2}
            fill={`url(#trend-${label})`}
            animationDuration={1000}
            animationEasing="ease-out"
            activeDot={{ r: 4, strokeWidth: 2, stroke: 'var(--surface)', fill: color }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function CategoryChart({ data, height = 240 }) {
  const rows = data.slice(0, 6);
  return (
    <div className="chart-shell" style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={rows} layout="vertical" margin={{ top: 4, right: 18, left: 4, bottom: 0 }}>
          <CartesianGrid stroke="var(--line)" strokeDasharray="3 5" horizontal={false} />
          <XAxis type="number" allowDecimals={false} {...axis} />
          <YAxis
            type="category"
            dataKey="label"
            {...axis}
            width={78}
            tick={{ fill: 'var(--text-soft)', fontSize: 11 }}
          />
          <Tooltip
            contentStyle={tooltipStyle}
            labelStyle={tooltipLabel}
            cursor={{ fill: 'var(--surface-2)' }}
            formatter={(value) => [value, 'Complaints']}
          />
          <Bar dataKey="count" radius={[0, 6, 6, 0]} animationDuration={900} barSize={14}>
            {rows.map((entry, index) => (
              <Cell
                key={entry.id}
                fill={['var(--terracotta)', 'var(--gold)', 'var(--forest)', 'var(--olive)', 'var(--brick)', 'var(--border-strong)'][index % 6]}
              />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function StatusDonut({ data, total, height = 220 }) {
  const colors = {
    pending: 'var(--gold)',
    in_progress: 'var(--terracotta)',
    resolved: 'var(--forest)',
  };
  const items = data.filter((item) => item.count > 0);
  const sum = total ?? data.reduce((accumulator, item) => accumulator + item.count, 0);

  return (
    <div style={{ position: 'relative', height }}>
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={items.length ? items : [{ status: 'empty', count: 1 }]}
            dataKey="count"
            nameKey="status"
            innerRadius="62%"
            outerRadius="88%"
            paddingAngle={items.length > 1 ? 3 : 0}
            stroke="var(--surface)"
            strokeWidth={3}
            animationDuration={900}
          >
            {(items.length ? items : [{ status: 'empty', count: 1 }]).map((entry) => (
              <Cell
                key={entry.status}
                fill={entry.status === 'empty' ? 'var(--surface-2)' : colors[entry.status]}
              />
            ))}
          </Pie>
          <Tooltip
            contentStyle={tooltipStyle}
            labelStyle={tooltipLabel}
            formatter={(value, name) => [value, String(name).replace('_', ' ')]}
          />
        </PieChart>
      </ResponsiveContainer>
      <div
        style={{
          position: 'absolute',
          inset: 0,
          display: 'grid',
          placeItems: 'center',
          pointerEvents: 'none',
        }}
      >
        <div style={{ textAlign: 'center' }}>
          <div
            style={{
              fontFamily: 'var(--font-display)',
              fontSize: '1.9rem',
              lineHeight: 1,
              fontWeight: 600,
            }}
          >
            {sum}
          </div>
          <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)', marginTop: 3 }}>
            complaints
          </div>
        </div>
      </div>
    </div>
  );
}

export function MiniTrend({ data, color = 'var(--terracotta)' }) {
  return (
    <div style={{ height: 52, margin: '0 -4px' }}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 4, right: 0, left: 0, bottom: 0 }}>
          <Area
            type="monotone"
            dataKey="count"
            stroke={color}
            strokeWidth={1.6}
            fill="transparent"
            animationDuration={800}
            dot={false}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
