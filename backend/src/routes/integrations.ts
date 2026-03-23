import { Router, Request, Response } from 'express';
import { supabase } from '../config/database';
import { syncIntegration } from '../jobs/syncJob';
import { log } from '../utils/logger';
import { Integration } from '../types';

const router = Router();

// GET /api/integrations
router.get('/', async (_req: Request, res: Response) => {
  const { data, error } = await supabase
    .from('integrations')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    log('error', 'Failed to list integrations', { error: error.message });
    return res.status(500).json({ error: error.message });
  }

  res.json(data);
});

// GET /api/integrations/:id
router.get('/:id', async (req: Request, res: Response) => {
  const { data, error } = await supabase
    .from('integrations')
    .select('*')
    .eq('id', req.params.id)
    .single();

  if (error) return res.status(404).json({ error: 'Integration not found' });
  res.json(data);
});

// POST /api/integrations
router.post('/', async (req: Request, res: Response) => {
  const { name, type, config, enabled = true } = req.body as Partial<Integration>;

  if (!name || !type) {
    return res.status(400).json({ error: 'name and type are required' });
  }

  const validTypes = ['weather', 'finance', 'crm'];
  if (!validTypes.includes(type)) {
    return res.status(400).json({ error: `type must be one of: ${validTypes.join(', ')}` });
  }

  const { data, error } = await supabase
    .from('integrations')
    .insert({ name, type, config: config ?? {}, enabled })
    .select()
    .single();

  if (error) {
    log('error', 'Failed to create integration', { error: error.message });
    return res.status(500).json({ error: error.message });
  }

  log('info', `Integration created: ${name} (${type})`, { id: data.id });
  res.status(201).json(data);
});

// PUT /api/integrations/:id
router.put('/:id', async (req: Request, res: Response) => {
  const { name, type, config, enabled } = req.body as Partial<Integration>;
  const updates: Partial<Integration> = {};

  if (name !== undefined) updates.name = name;
  if (type !== undefined) updates.type = type;
  if (config !== undefined) updates.config = config;
  if (enabled !== undefined) updates.enabled = enabled;

  const { data, error } = await supabase
    .from('integrations')
    .update(updates)
    .eq('id', req.params.id)
    .select()
    .single();

  if (error) {
    log('error', 'Failed to update integration', { error: error.message });
    return res.status(500).json({ error: error.message });
  }

  log('info', `Integration updated: ${req.params.id}`);
  res.json(data);
});

// DELETE /api/integrations/:id
router.delete('/:id', async (req: Request, res: Response) => {
  const { error } = await supabase
    .from('integrations')
    .delete()
    .eq('id', req.params.id);

  if (error) {
    log('error', 'Failed to delete integration', { error: error.message });
    return res.status(500).json({ error: error.message });
  }

  log('info', `Integration deleted: ${req.params.id}`);
  res.status(204).send();
});

// POST /api/integrations/:id/sync — manual trigger
router.post('/:id/sync', async (req: Request, res: Response) => {
  const { data: integration, error } = await supabase
    .from('integrations')
    .select('*')
    .eq('id', req.params.id)
    .single();

  if (error || !integration) {
    return res.status(404).json({ error: 'Integration not found' });
  }

  // Fire-and-forget — don't block the response
  syncIntegration(integration as Integration).catch((err) => {
    log('error', 'Manual sync failed', { error: String(err), integrationId: req.params.id });
  });

  res.json({ message: 'Sync started', integrationId: req.params.id });
});

export default router;
