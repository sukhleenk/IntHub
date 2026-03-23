import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Plus, Plug, RefreshCw, Trash2, Pencil,
  ChevronDown, ChevronUp, Loader2, X,
} from 'lucide-react';
import { getIntegrations, createIntegration, updateIntegration, deleteIntegration, syncIntegration } from '../lib/api';
import { Integration, IntegrationType } from '../types';
import { formatDistanceToNow } from 'date-fns';

const TYPE_DEFAULTS: Record<IntegrationType, Record<string, string>> = {
  weather: { apiKey: '', cities: 'New York,London,Tokyo' },
  finance: { apiKey: '', symbols: 'AAPL,GOOGL,MSFT' },
  crm:     { apiKey: '' },
};

const TYPE_LABELS: Record<IntegrationType, string> = {
  weather: 'OpenWeatherMap',
  finance: 'Alpha Vantage (Finance)',
  crm:     'Mock CRM',
};

interface IntegrationFormData {
  name: string;
  type: IntegrationType;
  config: Record<string, string>;
  enabled: boolean;
}

function IntegrationModal({
  initial, onClose, onSave,
}: {
  initial?: Integration;
  onClose: () => void;
  onSave: (data: IntegrationFormData) => void;
}) {
  const [form, setForm] = useState<IntegrationFormData>({
    name:    initial?.name    ?? '',
    type:    initial?.type    ?? 'weather',
    config:  initial?.config  ?? { ...TYPE_DEFAULTS['weather'] },
    enabled: initial?.enabled ?? true,
  });

  const handleTypeChange = (t: IntegrationType) => {
    setForm((f) => ({ ...f, type: t, config: { ...TYPE_DEFAULTS[t] } }));
  };

  const setConfig = (key: string, value: string) => {
    setForm((f) => ({ ...f, config: { ...f.config, [key]: value } }));
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
      <div className="w-full max-w-md rounded-xl border" style={{ backgroundColor: 'var(--panel)', borderColor: 'var(--edge)' }}>
        <div className="flex items-center justify-between p-5" style={{ borderBottom: '1px solid var(--edge)' }}>
          <h2 className="font-semibold text-ink">{initial ? 'Edit Integration' : 'New Integration'}</h2>
          <button onClick={onClose} className="btn-ghost p-1.5"><X className="w-4 h-4" /></button>
        </div>
        <form onSubmit={(e) => { e.preventDefault(); onSave(form); }} className="p-5 space-y-4">
          <div>
            <label className="label">Name</label>
            <input className="input" value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} placeholder="My Weather Integration" required />
          </div>
          <div>
            <label className="label">Type</label>
            <select className="input" value={form.type} onChange={(e) => handleTypeChange(e.target.value as IntegrationType)}>
              {Object.entries(TYPE_LABELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </div>

          {form.type === 'weather' && <>
            <div>
              <label className="label">OpenWeatherMap API Key</label>
              <input className="input font-mono text-xs" value={form.config.apiKey ?? ''} onChange={(e) => setConfig('apiKey', e.target.value)} placeholder="••••••••••••••••" />
            </div>
            <div>
              <label className="label">Cities (comma-separated)</label>
              <input className="input" value={form.config.cities ?? ''} onChange={(e) => setConfig('cities', e.target.value)} placeholder="New York,London,Tokyo" />
            </div>
          </>}

          {form.type === 'finance' && <>
            <div>
              <label className="label">Alpha Vantage API Key</label>
              <input className="input font-mono text-xs" value={form.config.apiKey ?? ''} onChange={(e) => setConfig('apiKey', e.target.value)} placeholder="••••••••••••••••" />
            </div>
            <div>
              <label className="label">Stock Symbols (comma-separated)</label>
              <input className="input" value={form.config.symbols ?? ''} onChange={(e) => setConfig('symbols', e.target.value)} placeholder="AAPL,GOOGL,MSFT" />
            </div>
          </>}

          {form.type === 'crm' && (
            <div>
              <label className="label">CRM API Key (mock — any value)</label>
              <input className="input font-mono text-xs" value={form.config.apiKey ?? ''} onChange={(e) => setConfig('apiKey', e.target.value)} placeholder="mock-key" />
            </div>
          )}

          <div className="flex items-center gap-3">
            <input type="checkbox" id="enabled" checked={form.enabled} onChange={(e) => setForm((f) => ({ ...f, enabled: e.target.checked }))} className="w-4 h-4 rounded accent-brand-500" />
            <label htmlFor="enabled" className="text-sm text-ink">Enable this integration</label>
          </div>

          <div className="flex gap-2 pt-2">
            <button type="button" onClick={onClose} className="btn-ghost flex-1 justify-center">Cancel</button>
            <button type="submit" className="btn-primary flex-1 justify-center">
              {initial ? 'Save Changes' : 'Create Integration'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function IntegrationsPage() {
  const qc = useQueryClient();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Integration | undefined>();
  const [expanded, setExpanded] = useState<string | null>(null);

  const { data: integrations = [], isLoading } = useQuery<Integration[]>({
    queryKey: ['integrations'],
    queryFn: getIntegrations,
  });

  const createMut = useMutation({
    mutationFn: createIntegration,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['integrations'] }); setModalOpen(false); },
  });
  const updateMut = useMutation({
    mutationFn: ({ id, data }: { id: string; data: unknown }) => updateIntegration(id, data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['integrations'] }); setEditing(undefined); setModalOpen(false); },
  });
  const deleteMut = useMutation({
    mutationFn: deleteIntegration,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['integrations'] }),
  });
  const syncMut = useMutation({
    mutationFn: syncIntegration,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['integrations'] }),
  });

  const handleSave = (data: IntegrationFormData) => {
    if (editing) updateMut.mutate({ id: editing.id, data });
    else createMut.mutate(data);
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-ink">Integrations</h1>
          <p className="text-sm mt-0.5" style={{ color: 'var(--muted)' }}>Manage your API connections</p>
        </div>
        <button className="btn-primary" onClick={() => { setEditing(undefined); setModalOpen(true); }}>
          <Plus className="w-4 h-4" /> New Integration
        </button>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="card h-20 animate-pulse" style={{ backgroundColor: 'var(--hover)' }} />
          ))}
        </div>
      ) : integrations.length === 0 ? (
        <div className="card text-center py-16">
          <Plug className="w-10 h-10 mx-auto mb-3" style={{ color: 'var(--faint)' }} />
          <p className="font-medium text-ink">No integrations yet</p>
          <p className="text-sm mt-1" style={{ color: 'var(--muted)' }}>Connect your first API to get started</p>
        </div>
      ) : (
        <div className="space-y-3">
          {integrations.map((intg) => (
            <div key={intg.id} className="card">
              <div className="flex items-center gap-3">
                <div className={`w-2 h-2 rounded-full flex-shrink-0 ${intg.enabled ? 'bg-emerald-500' : 'bg-gray-400'}`} />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-medium text-sm text-ink">{intg.name}</span>
                    <span className="badge badge-info capitalize">{intg.type}</span>
                    {!intg.enabled && (
                      <span className="badge" style={{ backgroundColor: 'var(--hover)', color: 'var(--muted)' }}>Disabled</span>
                    )}
                  </div>
                  <p className="text-xs mt-0.5" style={{ color: 'var(--faint)' }}>
                    {intg.last_sync ? `Last synced ${formatDistanceToNow(new Date(intg.last_sync))} ago` : 'Never synced'}
                  </p>
                </div>
                <div className="flex items-center gap-1.5 flex-shrink-0">
                  <button className="btn-ghost p-1.5" title="Sync now" onClick={() => syncMut.mutate(intg.id)} disabled={syncMut.isPending}>
                    <RefreshCw className={`w-3.5 h-3.5 ${syncMut.isPending ? 'animate-spin' : ''}`} />
                  </button>
                  <button className="btn-ghost p-1.5" title="Edit" onClick={() => { setEditing(intg); setModalOpen(true); }}>
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button className="btn-ghost p-1.5 hover:text-red-500" title="Delete" onClick={() => { if (confirm(`Delete "${intg.name}"?`)) deleteMut.mutate(intg.id); }}>
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                  <button className="btn-ghost p-1.5" onClick={() => setExpanded(expanded === intg.id ? null : intg.id)}>
                    {expanded === intg.id ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>

              {expanded === intg.id && (
                <div className="mt-4 pt-4 font-mono text-xs space-y-1" style={{ borderTop: '1px solid var(--edge)' }}>
                  <p className="font-sans text-xs font-medium mb-2" style={{ color: 'var(--muted)' }}>Configuration</p>
                  {Object.entries(intg.config).map(([k, v]) => (
                    <div key={k} className="flex gap-3">
                      <span className="w-20 flex-shrink-0" style={{ color: 'var(--muted)' }}>{k}:</span>
                      <span className="text-ink break-all">
                        {k.toLowerCase().includes('key') && v ? '••••••' + v.slice(-4) : v || '—'}
                      </span>
                    </div>
                  ))}
                  <div className="flex gap-3">
                    <span className="w-20 flex-shrink-0" style={{ color: 'var(--muted)' }}>id:</span>
                    <span style={{ color: 'var(--faint)' }}>{intg.id}</span>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {modalOpen && (
        <IntegrationModal
          initial={editing}
          onClose={() => { setModalOpen(false); setEditing(undefined); }}
          onSave={handleSave}
        />
      )}
    </div>
  );
}
