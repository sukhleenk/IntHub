import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getLogs, clearLogs } from '../lib/api';
import { LogEntry } from '../types';
import { ScrollText, Trash2, Search, RefreshCw } from 'lucide-react';
import { format } from 'date-fns';

type LevelFilter = 'all' | 'info' | 'warn' | 'error';

const LEVEL_BADGE: Record<string, string> = {
  info:  'badge-info',
  warn:  'badge-warn',
  error: 'badge-error',
  debug: 'badge-pending',
};

const LEVEL_ROW_STYLE: Record<string, string> = {
  error: 'rgba(239,68,68,0.04)',
  warn:  'rgba(234,179,8,0.04)',
  info:  'transparent',
  debug: 'transparent',
};

export default function LogsPage() {
  const qc = useQueryClient();
  const [levelFilter, setLevelFilter] = useState<LevelFilter>('all');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(0);
  const limit = 50;

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['logs', levelFilter, search, page],
    queryFn: () => getLogs({
      ...(levelFilter !== 'all' ? { level: levelFilter } : {}),
      ...(search ? { search } : {}),
      limit,
      offset: page * limit,
    }),
    refetchInterval: 15_000,
  });

  const clearMut = useMutation({
    mutationFn: () => clearLogs(7),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['logs'] }),
  });

  const logs: LogEntry[] = data?.data ?? [];
  const total: number = data?.count ?? 0;
  const totalPages = Math.ceil(total / limit);

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-ink">System Logs</h1>
          <p className="text-sm mt-0.5" style={{ color: 'var(--muted)' }}>Real-time log stream from all integrations</p>
        </div>
        <div className="flex gap-2">
          <button className="btn-ghost text-xs py-1.5" onClick={() => refetch()}>
            <RefreshCw className="w-3.5 h-3.5" /> Refresh
          </button>
          <button
            className="btn-danger text-xs py-1.5"
            onClick={() => { if (confirm('Clear logs older than 7 days?')) clearMut.mutate(); }}
            disabled={clearMut.isPending}
          >
            <Trash2 className="w-3.5 h-3.5" /> Clear Old
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-3 flex-wrap">
        <div className="flex gap-1">
          {(['all', 'info', 'warn', 'error'] as LevelFilter[]).map((l) => (
            <button
              key={l}
              onClick={() => { setLevelFilter(l); setPage(0); }}
              className="px-3 py-1.5 rounded-lg text-xs font-medium transition-all capitalize"
              style={
                levelFilter === l
                  ? { backgroundColor: '#4f46e5', color: '#fff' }
                  : { backgroundColor: 'var(--hover)', color: 'var(--muted)' }
              }
            >
              {l}
            </button>
          ))}
        </div>
        <div className="relative flex-1 max-w-xs">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5" style={{ color: 'var(--faint)' }} />
          <input
            className="input pl-8 py-1.5 text-xs"
            placeholder="Search messages…"
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(0); }}
          />
        </div>
        <span className="text-xs" style={{ color: 'var(--faint)' }}>{total.toLocaleString()} entries</span>
      </div>

      {/* Log stream */}
      <div className="rounded-xl border overflow-hidden" style={{ borderColor: 'var(--edge)', backgroundColor: 'var(--panel)' }}>
        {isLoading ? (
          <div className="p-4 space-y-2">
            {Array.from({ length: 10 }).map((_, i) => (
              <div key={i} className="h-8 rounded animate-pulse" style={{ backgroundColor: 'var(--hover)' }} />
            ))}
          </div>
        ) : logs.length === 0 ? (
          <div className="text-center py-16">
            <ScrollText className="w-10 h-10 mx-auto mb-3" style={{ color: 'var(--faint)' }} />
            <p className="font-medium text-ink">No logs found</p>
          </div>
        ) : (
          <div className="font-mono text-xs">
            {logs.map((log) => (
              <div
                key={log.id}
                className="flex items-start gap-3 px-4 py-2.5"
                style={{
                  backgroundColor: LEVEL_ROW_STYLE[log.level] ?? 'transparent',
                  borderBottom: '1px solid var(--edge)',
                }}
              >
                <span className="flex-shrink-0 tabular-nums" style={{ minWidth: 130, color: 'var(--faint)' }}>
                  {format(new Date(log.created_at), 'MM-dd HH:mm:ss.SSS')}
                </span>
                <span className={`badge flex-shrink-0 ${LEVEL_BADGE[log.level] ?? 'badge-pending'}`} style={{ minWidth: 44 }}>
                  {log.level}
                </span>
                <span className="text-ink break-all">{log.message}</span>
                {Object.keys(log.metadata ?? {}).length > 0 && (
                  <details className="ml-auto flex-shrink-0" style={{ color: 'var(--faint)' }}>
                    <summary className="cursor-pointer hover:text-ink list-none">meta</summary>
                    <pre className="mt-1 rounded p-2 whitespace-pre-wrap text-[10px] max-w-xs" style={{ backgroundColor: 'var(--hover)', color: 'var(--muted)' }}>
                      {JSON.stringify(log.metadata, null, 2)}
                    </pre>
                  </details>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-between text-sm">
          <span style={{ color: 'var(--muted)' }}>Page {page + 1} of {totalPages}</span>
          <div className="flex gap-2">
            <button className="btn-ghost py-1.5 text-xs" onClick={() => setPage((p) => Math.max(0, p - 1))} disabled={page === 0}>Previous</button>
            <button className="btn-ghost py-1.5 text-xs" onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))} disabled={page >= totalPages - 1}>Next</button>
          </div>
        </div>
      )}
    </div>
  );
}
