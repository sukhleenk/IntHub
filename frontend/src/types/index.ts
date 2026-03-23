export type IntegrationType = 'weather' | 'finance' | 'crm';

export interface Integration {
  id: string;
  name: string;
  type: IntegrationType;
  config: Record<string, string>;
  enabled: boolean;
  last_sync: string | null;
  created_at: string;
}

export interface SyncJob {
  id: string;
  integration_id: string;
  status: 'pending' | 'running' | 'success' | 'failed';
  started_at: string;
  completed_at: string | null;
  records_synced: number;
  error_message: string | null;
  integration?: Pick<Integration, 'id' | 'name' | 'type'>;
}

export interface NormalizedRecord {
  title: string;
  value: string | number;
  unit?: string;
  category: string;
  timestamp: string;
  metadata: Record<string, unknown>;
}

export interface DataRecord {
  id: string;
  integration_id: string;
  source_type: IntegrationType;
  raw_data: Record<string, unknown>;
  normalized_data: NormalizedRecord;
  fetched_at: string;
}

export interface LogEntry {
  id: string;
  level: 'info' | 'warn' | 'error' | 'debug';
  message: string;
  metadata: Record<string, unknown>;
  created_at: string;
}

export interface MetricsSummary {
  totalIntegrations: number;
  activeIntegrations: number;
  totalRecords: number;
  totalJobs: number;
  failedJobs: number;
  recordsByType: Record<string, number>;
  syncHistory: Array<{ date: string; count: number; success: number; failed: number }>;
}
