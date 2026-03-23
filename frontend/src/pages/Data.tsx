import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getData } from '../lib/api';
import { DataRecord, NormalizedRecord } from '../types';
import { formatDistanceToNow } from 'date-fns';
import { Database, ChevronDown, ChevronUp } from 'lucide-react';

type SourceType = 'all' | 'weather' | 'finance' | 'crm';

const TYPE_STYLES: Record<string, string> = {
  weather: 'badge-info',
  finance: 'badge-success',
  crm:     'badge-warn',
};

export default function DataPage() {
  const [filter, setFilter] = useState<SourceType>('all');
  const [page, setPage] = useState(0);
  const [expanded, setExpanded] = useState<string | null>(null);
  const limit = 25;

  const { data, isLoading } = useQuery({
    queryKey: ['data', filter, page],
    queryFn: () => getData({
      ...(filter !== 'all' ? { type: filter } : {}),
      limit,
      offset: page * limit,
    }),
    staleTime: 30_000,
  });

  const records: DataRecord[] = data?.data ?? [];
  const total: number = data?.count ?? 0;
  const totalPages = Math.ceil(total / limit);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-ink">Data Records</h1>
        <p className="text-sm mt-0.5" style={{ color: 'var(--muted)' }}>Normalized records from all integrations</p>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-2 flex-wrap">
        {(['all', 'weather', 'finance', 'crm'] as SourceType[]).map((t) => (
          <button
            key={t}
            onClick={() => { setFilter(t); setPage(0); }}
            className="px-3 py-1.5 rounded-lg text-xs font-medium transition-all capitalize"
            style={
              filter === t
                ? { backgroundColor: '#4f46e5', color: '#fff' }
                : { backgroundColor: 'var(--hover)', color: 'var(--muted)' }
            }
          >
            {t}
          </button>
        ))}
        <span className="text-xs ml-2" style={{ color: 'var(--faint)' }}>{total.toLocaleString()} records</span>
      </div>

      {isLoading ? (
        <div className="space-y-2">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="h-12 rounded-lg animate-pulse" style={{ backgroundColor: 'var(--panel)' }} />
          ))}
        </div>
      ) : records.length === 0 ? (
        <div className="card text-center py-16">
          <Database className="w-10 h-10 mx-auto mb-3" style={{ color: 'var(--faint)' }} />
          <p className="font-medium text-ink">No data records yet</p>
          <p className="text-sm mt-1" style={{ color: 'var(--muted)' }}>Run a sync from the Integrations page</p>
        </div>
      ) : (
        <div className="space-y-2">
          {records.map((record) => {
            const nd = record.normalized_data as NormalizedRecord;
            const isOpen = expanded === record.id;
            return (
              <div key={record.id} className="card py-3 px-4">
                <div
                  className="flex items-center gap-3 cursor-pointer"
                  onClick={() => setExpanded(isOpen ? null : record.id)}
                >
                  <span className={`badge ${TYPE_STYLES[record.source_type] ?? 'badge-info'} capitalize`}>
                    {record.source_type}
                  </span>
                  <span className="text-sm font-medium flex-1 truncate text-ink">{nd.title}</span>
                  <span className="font-mono text-sm text-ink">
                    {typeof nd.value === 'number'
                      ? nd.value.toLocaleString(undefined, { maximumFractionDigits: 2 })
                      : nd.value}
                    {nd.unit && <span className="ml-1 text-xs" style={{ color: 'var(--muted)' }}>{nd.unit}</span>}
                  </span>
                  <span className="text-xs hidden sm:block" style={{ color: 'var(--faint)' }}>
                    {formatDistanceToNow(new Date(record.fetched_at))} ago
                  </span>
                  {isOpen
                    ? <ChevronUp className="w-3.5 h-3.5" style={{ color: 'var(--muted)' }} />
                    : <ChevronDown className="w-3.5 h-3.5" style={{ color: 'var(--muted)' }} />}
                </div>

                {isOpen && (
                  <div className="mt-3 pt-3 grid grid-cols-2 gap-4" style={{ borderTop: '1px solid var(--edge)' }}>
                    <div>
                      <p className="text-xs font-medium mb-2" style={{ color: 'var(--muted)' }}>Normalized Data</p>
                      <pre className="font-mono text-xs text-ink whitespace-pre-wrap break-all">
                        {JSON.stringify(nd, null, 2)}
                      </pre>
                    </div>
                    <div>
                      <p className="text-xs font-medium mb-2" style={{ color: 'var(--muted)' }}>Raw Data (truncated)</p>
                      <pre className="font-mono text-xs whitespace-pre-wrap break-all max-h-48 overflow-y-auto" style={{ color: 'var(--faint)' }}>
                        {JSON.stringify(record.raw_data, null, 2).slice(0, 800)}…
                      </pre>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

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
