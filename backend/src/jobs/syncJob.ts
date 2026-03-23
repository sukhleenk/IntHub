import cron from 'node-cron';
import { supabase } from '../config/database';
import { fetchWeatherData } from '../services/weatherService';
import { fetchFinanceData } from '../services/financeService';
import { fetchCrmData } from '../services/crmService';
import { withRetry } from '../utils/retry';
import { log } from '../utils/logger';
import { Integration } from '../types';

export async function syncIntegration(integration: Integration): Promise<void> {
  const { id, type, config, name } = integration;

  const { data: job, error: jobErr } = await supabase
    .from('sync_jobs')
    .insert({
      integration_id: id,
      status: 'running',
      started_at: new Date().toISOString(),
    })
    .select()
    .single();

  if (jobErr || !job) {
    log('error', `Failed to create sync_job for integration ${name}`, { error: jobErr?.message });
    return;
  }

  log('info', `Starting sync for integration: ${name} (${type})`, { integrationId: id, jobId: job.id });

  try {
    let records: { raw: Record<string, unknown>; normalized: import('../types').NormalizedRecord }[] = [];

    switch (type) {
      case 'weather': {
        const apiKey = config.apiKey || process.env.OPENWEATHER_API_KEY || '';
        const cities = (config.cities || 'New York,London,Tokyo').split(',').map((c: string) => c.trim());
        const results = await withRetry(
          () => fetchWeatherData(apiKey, cities),
          `sync:weather:${name}`,
          { maxAttempts: 3 }
        );
        records = results.map(({ raw, normalized }) => ({
          raw: raw as unknown as Record<string, unknown>,
          normalized,
        }));
        break;
      }

      case 'finance': {
        const apiKey = config.apiKey || process.env.ALPHA_VANTAGE_API_KEY || '';
        const symbols = (config.symbols || 'AAPL,GOOGL,MSFT').split(',').map((s: string) => s.trim());
        const results = await withRetry(
          () => fetchFinanceData(apiKey, symbols),
          `sync:finance:${name}`,
          { maxAttempts: 3 }
        );
        records = results.map(({ raw, normalized }) => ({
          raw: raw as unknown as Record<string, unknown>,
          normalized,
        }));
        break;
      }

      case 'crm': {
        const apiKey = config.apiKey || 'mock-key';
        const results = await withRetry(
          () => fetchCrmData(apiKey),
          `sync:crm:${name}`,
          { maxAttempts: 3 }
        );
        records = results.map(({ raw, normalized }) => ({
          raw: raw as unknown as Record<string, unknown>,
          normalized,
        }));
        break;
      }

      default:
        throw new Error(`Unknown integration type: ${type}`);
    }

    if (records.length > 0) {
      const rows = records.map(({ raw, normalized }) => ({
        integration_id: id,
        source_type: type,
        raw_data: raw,
        normalized_data: normalized,
        fetched_at: new Date().toISOString(),
      }));

      const { error: insertErr } = await supabase.from('data_records').insert(rows);
      if (insertErr) {
        throw new Error(`DB insert failed: ${insertErr.message}`);
      }
    }

    await supabase
      .from('sync_jobs')
      .update({
        status: 'success',
        completed_at: new Date().toISOString(),
        records_synced: records.length,
      })
      .eq('id', job.id);

    await supabase
      .from('integrations')
      .update({ last_sync: new Date().toISOString() })
      .eq('id', id);

    log('info', `Sync complete for ${name}: ${records.length} records`, { integrationId: id, jobId: job.id });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    log('error', `Sync failed for ${name}: ${message}`, { integrationId: id, jobId: job.id });

    await supabase
      .from('sync_jobs')
      .update({
        status: 'failed',
        completed_at: new Date().toISOString(),
        error_message: message,
      })
      .eq('id', job.id);
  }
}

export async function syncAllIntegrations(): Promise<void> {
  log('info', 'Running scheduled sync for all enabled integrations');

  const { data: integrations, error } = await supabase
    .from('integrations')
    .select('*')
    .eq('enabled', true);

  if (error) {
    log('error', 'Failed to fetch integrations for scheduled sync', { error: error.message });
    return;
  }

  if (!integrations || integrations.length === 0) {
    log('info', 'No enabled integrations, skipping');
    return;
  }

  await Promise.allSettled(integrations.map((i: Integration) => syncIntegration(i)));
}

let cronTask: cron.ScheduledTask | null = null;

export function startScheduler(schedule = '*/15 * * * *'): void {
  if (cronTask) cronTask.stop();

  cronTask = cron.schedule(schedule, () => {
    syncAllIntegrations().catch((err) => {
      log('error', 'Unhandled error in scheduled sync', { error: String(err) });
    });
  });

  log('info', `Sync scheduler started (${schedule})`);
}

export function stopScheduler(): void {
  cronTask?.stop();
  log('info', 'Sync scheduler stopped');
}
