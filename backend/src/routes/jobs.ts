import { Router, Request, Response } from 'express';
import { supabase } from '../config/database';
import { syncAllIntegrations } from '../jobs/syncJob';
import { log } from '../utils/logger';

const router = Router();

// GET /api/jobs?status=failed&limit=50
router.get('/', async (req: Request, res: Response) => {
  const { status, integration_id, limit = '50', offset = '0' } = req.query;

  let query = supabase
    .from('sync_jobs')
    .select('*, integration:integrations(id, name, type)', { count: 'exact' })
    .order('started_at', { ascending: false })
    .range(Number(offset), Number(offset) + Number(limit) - 1);

  if (status) query = query.eq('status', status);
  if (integration_id) query = query.eq('integration_id', integration_id);

  const { data, error, count } = await query;

  if (error) return res.status(500).json({ error: error.message });
  res.json({ data, count, limit: Number(limit), offset: Number(offset) });
});

// GET /api/jobs/:id
router.get('/:id', async (req: Request, res: Response) => {
  const { data, error } = await supabase
    .from('sync_jobs')
    .select('*, integration:integrations(id, name, type)')
    .eq('id', req.params.id)
    .single();

  if (error) return res.status(404).json({ error: 'Job not found' });
  res.json(data);
});

// POST /api/jobs/trigger-all — manually kick off all enabled integrations
router.post('/trigger-all', async (_req: Request, res: Response) => {
  log('info', 'Manual trigger-all sync initiated via API');

  syncAllIntegrations().catch((err) => {
    log('error', 'trigger-all failed', { error: String(err) });
  });

  res.json({ message: 'Sync triggered for all enabled integrations' });
});

export default router;
