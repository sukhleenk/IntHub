import { Router, Request, Response } from 'express';
import { supabase } from '../config/database';

const router = Router();

// GET /api/metrics — dashboard summary stats
router.get('/', async (_req: Request, res: Response) => {
  const [
    integrationsRes,
    recordsRes,
    jobsRes,
    recentJobsRes,
  ] = await Promise.all([
    supabase.from('integrations').select('id, enabled, type', { count: 'exact' }),
    supabase.from('data_records').select('source_type', { count: 'exact' }),
    supabase.from('sync_jobs').select('status', { count: 'exact' }),
    supabase
      .from('sync_jobs')
      .select('started_at, status, records_synced')
      .gte('started_at', new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString())
      .order('started_at', { ascending: true }),
  ]);

  const integrations = integrationsRes.data ?? [];
  const records = recordsRes.data ?? [];
  const jobs = jobsRes.data ?? [];
  const recentJobs = recentJobsRes.data ?? [];

  // Count by type
  const recordsByType: Record<string, number> = {};
  for (const r of records) {
    recordsByType[r.source_type] = (recordsByType[r.source_type] ?? 0) + 1;
  }

  // Sync history bucketed by day (last 7 days)
  const dayBuckets: Record<string, { count: number; success: number; failed: number }> = {};
  for (const job of recentJobs) {
    const day = job.started_at.slice(0, 10);
    if (!dayBuckets[day]) dayBuckets[day] = { count: 0, success: 0, failed: 0 };
    dayBuckets[day].count++;
    if (job.status === 'success') dayBuckets[day].success++;
    if (job.status === 'failed') dayBuckets[day].failed++;
  }
  const syncHistory = Object.entries(dayBuckets)
    .map(([date, vals]) => ({ date, ...vals }))
    .sort((a, b) => a.date.localeCompare(b.date));

  res.json({
    totalIntegrations: integrations.length,
    activeIntegrations: integrations.filter((i: { enabled: boolean }) => i.enabled).length,
    totalRecords: recordsRes.count ?? 0,
    totalJobs: jobsRes.count ?? 0,
    failedJobs: jobs.filter((j: { status: string }) => j.status === 'failed').length,
    recordsByType,
    syncHistory,
  });
});

export default router;
