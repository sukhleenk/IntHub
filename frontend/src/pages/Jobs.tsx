import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getJobs, triggerAllJobs } from '../lib/api';
import { SyncJob } from '../types';
import { Clock, CheckCircle2, XCircle, Loader2, PlayCircle } from 'lucide-react';
import { formatDistanceToNow, format } from 'date-fns';

const STATUS_BADGE: Record<string, string> = {
  success: 'badge-success',
  failed:  'badge-error',
  running: 'badge-running',
  pending: 'badge-pending',
};

const STATUS_ICON: Record<string, React.ReactNode> = {
  success: <CheckCircle2 className="w-3.5 h-3.5" />,
  failed:  <XCircle className="w-3.5 h-3.5" />,
  running: <Loader2 className="w-3.5 h-3.5 animate-spin" />,
  pending: <Clock className="w-3.5 h-3.5" />,
};

type StatusFilter = 'all' | 'success' | 'failed' | 'running' | 'pending';

export default function JobsPage() {
  const qc = useQueryClient();
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [page, setPage] = useState(0);
  const limit = 30;

  const { data, isLoading } = useQuery({
    queryKey: ['jobs', statusFilter, page],
    queryFn: () => getJobs({
      ...(statusFilter !== 'all' ? { status: statusFilter } : {}),
      limit,
      offset: page * limit,
    }),
    refetchInterval: 10_000,
  });

  const triggerAll = useMutation({
    mutationFn: triggerAllJobs,
    onSuccess: () => { setTimeout(() => qc.invalidateQueries({ queryKey: ['jobs'] }), 2000); },
  });

  const jobs: SyncJob[] = data?.data ?? [];
  const total: number = data?.count ?? 0;
  const totalPages = Math.ceil(total / limit);

  const duration = (job: SyncJob): string => {
    if (!job.completed_at) return '—';
    const ms = new Date(job.completed_at).getTime() - new Date(job.started_at).getTime();
    return ms < 1000 ? `${ms}ms` : `${(ms / 1000).toFixed(1)}s`;
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-ink">Sync Jobs</h1>
          <p className="text-sm mt-0.5" style={{ color: 'var(--muted)' }}>History of all data sync runs</p>
        </div>
        <button className="btn-primary" onClick={() => triggerAll.mutate()} disabled={triggerAll.isPending}>
          {triggerAll.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <PlayCircle className="w-4 h-4" />}
          Trigger All
        </button>
      </div>

      {/* Filter tabs */}
      <div className="flex items-center gap-2 flex-wrap">
        {(['all', 'success', 'failed', 'running', 'pending'] as StatusFilter[]).map((s) => (
          <button
            key={s}
            onClick={() => { setStatusFilter(s); setPage(0); }}
            className="px-3 py-1.5 rounded-lg text-xs font-medium transition-all capitalize"
            style={
              statusFilter === s
                ? { backgroundColor: '#4f46e5', color: '#fff' }
                : { backgroundColor: 'var(--hover)', color: 'var(--muted)' }
            }
          >
            {s}
          </button>
        ))}
        <span className="text-xs ml-2" style={{ color: 'var(--faint)' }}>{total.toLocaleString()} jobs</span>
      </div>

      {isLoading ? (
        <div className="space-y-2">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="h-14 rounded-lg animate-pulse" style={{ backgroundColor: 'var(--panel)' }} />
          ))}
        </div>
      ) : jobs.length === 0 ? (
        <div className="card text-center py-16">
          <Clock className="w-10 h-10 mx-auto mb-3" style={{ color: 'var(--faint)' }} />
          <p className="font-medium text-ink">No sync jobs yet</p>
          <p className="text-sm mt-1" style={{ color: 'var(--muted)' }}>Trigger a sync or wait for the scheduler</p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs" style={{ borderBottom: '1px solid var(--edge)', color: 'var(--muted)' }}>
                <th className="pb-3 pr-4 font-medium">Status</th>
                <th className="pb-3 pr-4 font-medium">Integration</th>
                <th className="pb-3 pr-4 font-medium">Started</th>
                <th className="pb-3 pr-4 font-medium">Duration</th>
                <th className="pb-3 pr-4 font-medium">Records</th>
                <th className="pb-3 font-medium">Error</th>
              </tr>
            </thead>
            <tbody>
              {jobs.map((job) => (
                <tr key={job.id} className="hover:bg-hover transition-colors" style={{ borderBottom: '1px solid var(--edge)' }}>
                  <td className="py-3 pr-4">
                    <span className={`badge ${STATUS_BADGE[job.status] ?? 'badge-pending'}`}>
                      {STATUS_ICON[job.status]}
                      {job.status}
                    </span>
                  </td>
                  <td className="py-3 pr-4">
                    <span className="text-ink">{job.integration?.name ?? 'Unknown'}</span>
                    {job.integration?.type && (
                      <span className="ml-2 text-xs capitalize" style={{ color: 'var(--muted)' }}>{job.integration.type}</span>
                    )}
                  </td>
                  <td className="py-3 pr-4 text-xs" style={{ color: 'var(--muted)' }}>
                    <span title={format(new Date(job.started_at), 'PPpp')}>
                      {formatDistanceToNow(new Date(job.started_at))} ago
                    </span>
                  </td>
                  <td className="py-3 pr-4 font-mono text-xs" style={{ color: 'var(--muted)' }}>{duration(job)}</td>
                  <td className="py-3 pr-4 font-mono text-xs text-ink">{job.records_synced}</td>
                  <td className="py-3 text-xs text-red-500 max-w-xs truncate">{job.error_message ?? '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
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
