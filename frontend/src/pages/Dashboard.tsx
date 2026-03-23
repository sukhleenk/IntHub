import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, PieChart, Pie, Cell, Legend,
} from 'recharts';
import { RefreshCw, TrendingUp, Cloud, Users, Loader2 } from 'lucide-react';
import { getMetrics, getLatestData, triggerAllJobs } from '../lib/api';
import { useTheme } from '../lib/theme';
import { MetricsSummary, DataRecord, NormalizedRecord } from '../types';
import { formatDistanceToNow } from 'date-fns';

const TYPE_COLORS: Record<string, string> = {
  weather: '#38bdf8',
  finance: '#34d399',
  crm:     '#a78bfa',
};

const TYPE_ICONS: Record<string, React.ReactNode> = {
  weather: <Cloud className="w-4 h-4" />,
  finance: <TrendingUp className="w-4 h-4" />,
  crm:     <Users className="w-4 h-4" />,
};

function StatCard({ label, value, sub, accent = '#6366f1' }: {
  label: string; value: string | number; sub?: string; accent?: string;
}) {
  return (
    <div className="card flex flex-col gap-1">
      <span className="text-xs font-medium uppercase tracking-wide" style={{ color: 'var(--muted)' }}>{label}</span>
      <span className="text-3xl font-bold" style={{ color: accent }}>{value}</span>
      {sub && <span className="text-xs" style={{ color: 'var(--faint)' }}>{sub}</span>}
    </div>
  );
}

export default function DashboardPage() {
  const qc = useQueryClient();
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  // Theme-aware chart colors
  const gridColor  = isDark ? '#242424' : '#e8e8e8';
  const axisColor  = isDark ? '#555555' : '#aaaaaa';
  const tooltipBg  = isDark ? '#111111' : '#ffffff';
  const tooltipBdr = isDark ? '#242424' : '#e0e0e0';
  const tooltipTxt = isDark ? '#888888' : '#555555';

  const { data: metrics, isLoading: mLoading } = useQuery<MetricsSummary>({
    queryKey: ['metrics'],
    queryFn: getMetrics,
    refetchInterval: 60_000,
  });

  const { data: latestRaw, isLoading: dLoading } = useQuery<unknown[]>({
    queryKey: ['latest-data'],
    queryFn: getLatestData,
    refetchInterval: 60_000,
  });

  const triggerAll = useMutation({
    mutationFn: triggerAllJobs,
    onSuccess: () => {
      setTimeout(() => {
        qc.invalidateQueries({ queryKey: ['metrics'] });
        qc.invalidateQueries({ queryKey: ['latest-data'] });
      }, 3000);
    },
  });

  const latestData = latestRaw as Array<{
    integration: { id: string; name: string; type: string };
    records: DataRecord[];
  }> | undefined;

  const pieData = Object.entries(metrics?.recordsByType ?? {}).map(([name, value]) => ({ name, value }));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-ink">Dashboard</h1>
          <p className="text-sm mt-0.5" style={{ color: 'var(--muted)' }}>Live overview of all integrations</p>
        </div>
        <button className="btn-primary" onClick={() => triggerAll.mutate()} disabled={triggerAll.isPending}>
          {triggerAll.isPending
            ? <Loader2 className="w-4 h-4 animate-spin" />
            : <RefreshCw className="w-4 h-4" />}
          Sync All
        </button>
      </div>

      {/* Stat cards */}
      {mLoading ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="card h-24 animate-pulse" style={{ backgroundColor: 'var(--hover)' }} />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard label="Integrations" value={metrics?.totalIntegrations ?? 0} sub={`${metrics?.activeIntegrations ?? 0} active`} accent="#6366f1" />
          <StatCard label="Total Records" value={(metrics?.totalRecords ?? 0).toLocaleString()} sub="all time" accent="#34d399" />
          <StatCard label="Total Jobs" value={metrics?.totalJobs ?? 0} sub="sync runs" accent="#38bdf8" />
          <StatCard label="Failed Jobs" value={metrics?.failedJobs ?? 0} sub="need attention" accent={metrics?.failedJobs ? '#f87171' : '#34d399'} />
        </div>
      )}

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Sync history */}
        <div className="card lg:col-span-2">
          <h2 className="text-sm font-semibold mb-4 text-ink">Sync Activity — Last 7 Days</h2>
          {mLoading ? (
            <div className="h-48 rounded animate-pulse" style={{ backgroundColor: 'var(--hover)' }} />
          ) : (
            <ResponsiveContainer width="100%" height={200}>
              <AreaChart data={metrics?.syncHistory ?? []}>
                <defs>
                  <linearGradient id="gSuccess" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%"  stopColor="#34d399" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="#34d399" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="gFailed" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%"  stopColor="#f87171" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="#f87171" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
                <XAxis dataKey="date" tick={{ fill: axisColor, fontSize: 11 }} tickLine={false} axisLine={false} />
                <YAxis tick={{ fill: axisColor, fontSize: 11 }} tickLine={false} axisLine={false} />
                <Tooltip contentStyle={{ backgroundColor: tooltipBg, border: `1px solid ${tooltipBdr}`, borderRadius: 8 }} labelStyle={{ color: tooltipTxt }} />
                <Area type="monotone" dataKey="success" stroke="#34d399" fill="url(#gSuccess)" strokeWidth={2} name="Successful" />
                <Area type="monotone" dataKey="failed"  stroke="#f87171" fill="url(#gFailed)"  strokeWidth={2} name="Failed" />
                <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 11, color: axisColor }} />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Records by type */}
        <div className="card">
          <h2 className="text-sm font-semibold mb-4 text-ink">Records by Type</h2>
          {mLoading ? (
            <div className="h-48 rounded animate-pulse" style={{ backgroundColor: 'var(--hover)' }} />
          ) : (
            <div className="flex flex-col gap-4">
              <ResponsiveContainer width="100%" height={160}>
                <PieChart>
                  <Pie data={pieData} cx="50%" cy="50%" innerRadius={45} outerRadius={70} paddingAngle={3} dataKey="value">
                    {pieData.map((entry) => (
                      <Cell key={entry.name} fill={TYPE_COLORS[entry.name] ?? '#6366f1'} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={{ backgroundColor: tooltipBg, border: `1px solid ${tooltipBdr}`, borderRadius: 8 }} labelStyle={{ color: tooltipTxt }} />
                </PieChart>
              </ResponsiveContainer>
              <div className="space-y-1.5">
                {pieData.map((d) => (
                  <div key={d.name} className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full" style={{ backgroundColor: TYPE_COLORS[d.name] ?? '#6366f1' }} />
                      <span className="capitalize" style={{ color: 'var(--muted)' }}>{d.name}</span>
                    </div>
                    <span className="font-mono text-ink">{d.value.toLocaleString()}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Latest data per integration */}
      <div>
        <h2 className="text-sm font-semibold text-ink mb-3">Latest Data per Integration</h2>
        {dLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="card h-40 animate-pulse" style={{ backgroundColor: 'var(--hover)' }} />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {(latestData ?? []).map(({ integration, records }) => (
              <div key={integration.id} className="card space-y-3">
                <div className="flex items-center gap-2">
                  <span style={{ color: TYPE_COLORS[integration.type] }}>
                    {TYPE_ICONS[integration.type]}
                  </span>
                  <span className="text-sm font-semibold truncate text-ink">{integration.name}</span>
                  <span
                    className="badge ml-auto capitalize"
                    style={{ backgroundColor: `${TYPE_COLORS[integration.type]}22`, color: TYPE_COLORS[integration.type] }}
                  >
                    {integration.type}
                  </span>
                </div>

                <div className="space-y-1.5">
                  {records.slice(0, 4).map((r) => {
                    const nd = r.normalized_data as NormalizedRecord;
                    return (
                      <div
                        key={r.id}
                        className="flex items-center justify-between text-xs rounded-lg px-3 py-2"
                        style={{ backgroundColor: 'var(--hover)' }}
                      >
                        <span className="truncate max-w-[60%] text-ink">{nd.title}</span>
                        <span className="font-mono font-medium text-ink">
                          {typeof nd.value === 'number'
                            ? nd.value.toLocaleString(undefined, { maximumFractionDigits: 2 })
                            : nd.value}
                          {nd.unit && <span className="ml-0.5" style={{ color: 'var(--muted)' }}>{nd.unit}</span>}
                        </span>
                      </div>
                    );
                  })}
                  {records.length === 0 && (
                    <p className="text-xs text-center py-2" style={{ color: 'var(--faint)' }}>
                      No records yet — run a sync
                    </p>
                  )}
                </div>

                {records[0] && (
                  <p className="text-[10px]" style={{ color: 'var(--faint)' }}>
                    Updated {formatDistanceToNow(new Date(records[0].fetched_at))} ago
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
