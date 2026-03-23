import { Router, Request, Response } from 'express';
import { supabase } from '../config/database';

const router = Router();

// GET /api/logs?level=error&limit=100&offset=0
router.get('/', async (req: Request, res: Response) => {
  const { level, limit = '100', offset = '0', search } = req.query;

  let query = supabase
    .from('logs')
    .select('*', { count: 'exact' })
    .order('created_at', { ascending: false })
    .range(Number(offset), Number(offset) + Number(limit) - 1);

  if (level) query = query.eq('level', level);
  if (search) query = query.ilike('message', `%${search}%`);

  const { data, error, count } = await query;

  if (error) return res.status(500).json({ error: error.message });
  res.json({ data, count, limit: Number(limit), offset: Number(offset) });
});

// DELETE /api/logs — clear all logs older than N days
router.delete('/', async (req: Request, res: Response) => {
  const { days = '7' } = req.query;
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - Number(days));

  const { error } = await supabase
    .from('logs')
    .delete()
    .lt('created_at', cutoff.toISOString());

  if (error) return res.status(500).json({ error: error.message });
  res.json({ message: `Logs older than ${days} days cleared` });
});

export default router;
