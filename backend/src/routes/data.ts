import { Router, Request, Response } from 'express';
import { supabase } from '../config/database';

const router = Router();

// GET /api/data?type=weather&limit=50&offset=0
router.get('/', async (req: Request, res: Response) => {
  const { type, integration_id, limit = '50', offset = '0' } = req.query;

  let query = supabase
    .from('data_records')
    .select('*', { count: 'exact' })
    .order('fetched_at', { ascending: false })
    .range(Number(offset), Number(offset) + Number(limit) - 1);

  if (type) query = query.eq('source_type', type);
  if (integration_id) query = query.eq('integration_id', integration_id);

  const { data, error, count } = await query;

  if (error) return res.status(500).json({ error: error.message });
  res.json({ data, count, limit: Number(limit), offset: Number(offset) });
});

// GET /api/data/weather
router.get('/weather', async (req: Request, res: Response) => {
  const { limit = '20' } = req.query;

  const { data, error } = await supabase
    .from('data_records')
    .select('*')
    .eq('source_type', 'weather')
    .order('fetched_at', { ascending: false })
    .limit(Number(limit));

  if (error) return res.status(500).json({ error: error.message });
  res.json(data);
});

// GET /api/data/finance
router.get('/finance', async (req: Request, res: Response) => {
  const { limit = '20' } = req.query;

  const { data, error } = await supabase
    .from('data_records')
    .select('*')
    .eq('source_type', 'finance')
    .order('fetched_at', { ascending: false })
    .limit(Number(limit));

  if (error) return res.status(500).json({ error: error.message });
  res.json(data);
});

// GET /api/data/crm
router.get('/crm', async (req: Request, res: Response) => {
  const { limit = '20' } = req.query;

  const { data, error } = await supabase
    .from('data_records')
    .select('*')
    .eq('source_type', 'crm')
    .order('fetched_at', { ascending: false })
    .limit(Number(limit));

  if (error) return res.status(500).json({ error: error.message });
  res.json(data);
});

// GET /api/data/latest — one record per integration (most recent)
router.get('/latest', async (_req: Request, res: Response) => {
  // Get unique integrations and fetch the most recent record for each
  const { data: integrations, error: intErr } = await supabase
    .from('integrations')
    .select('id, name, type')
    .eq('enabled', true);

  if (intErr) return res.status(500).json({ error: intErr.message });

  const results = await Promise.allSettled(
    (integrations ?? []).map(async (integration: { id: string; name: string; type: string }) => {
      const { data } = await supabase
        .from('data_records')
        .select('*')
        .eq('integration_id', integration.id)
        .order('fetched_at', { ascending: false })
        .limit(5);
      return { integration, records: data ?? [] };
    })
  );

  const payload = results
    .filter((r) => r.status === 'fulfilled')
    .map((r) => (r as PromiseFulfilledResult<unknown>).value);

  res.json(payload);
});

export default router;
