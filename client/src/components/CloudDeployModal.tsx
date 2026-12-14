import { Cloud, CloudOff, Copy, Database, RefreshCw, Server, X } from 'lucide-react';
import { useState } from 'react';
import toast from 'react-hot-toast';
import { api } from '../services/api';
import {
  getCloudConfig,
  getLocalSnapshot,
  pullSnapshotFromCloud,
  pushSnapshotToCloud,
  saveCloudConfig,
} from '../services/cloudSync';

interface CloudDeployModalProps {
  open: boolean;
  onClose: () => void;
  onSyncStatusChange?: () => void;
}

const SUPABASE_SQL_SNIPPET = `create table if not exists public.parkease_state (
  id text primary key,
  payload jsonb not null,
  updated_at timestamptz default now()
);
alter publication supabase_realtime add table public.parkease_state;`;

export function CloudDeployModal({
  open,
  onClose,
  onSyncStatusChange,
}: CloudDeployModalProps) {
  const initial = getCloudConfig();
  const [supabaseUrl, setSupabaseUrl] = useState(initial.supabaseUrl);
  const [supabaseAnonKey, setSupabaseAnonKey] = useState(initial.supabaseAnonKey);
  const [enabled, setEnabled] = useState(initial.enabled);
  const [syncing, setSyncing] = useState(false);

  if (!open) return null;

  const localSnap = getLocalSnapshot();

  const handleSaveConfig = () => {
    saveCloudConfig({ supabaseUrl, supabaseAnonKey, enabled });
    toast.success(
      enabled
        ? 'Supabase Cloud Sync configuration saved.'
        : 'Switched to localStorage offline fallback mode.'
    );
    onSyncStatusChange?.();
  };

  const handlePushNow = async () => {
    setSyncing(true);
    try {
      saveCloudConfig({ supabaseUrl, supabaseAnonKey, enabled });
      const [tRes, sRes] = await Promise.all([
        api.get('/zones/telemetry'),
        api.get('/slots'),
      ]);
      const result = await pushSnapshotToCloud({
        updatedAt: new Date().toISOString(),
        source: 'ParkEase Live Client',
        telemetry: tRes.data.data,
        slots: sRes.data.data,
      });
      if (result.ok) {
        toast.success(result.message);
      } else {
        toast(result.message);
      }
      onSyncStatusChange?.();
    } catch {
      toast.error('Unable to collect snapshot from local API.');
    } finally {
      setSyncing(false);
    }
  };

  const handlePullNow = async () => {
    setSyncing(true);
    try {
      saveCloudConfig({ supabaseUrl, supabaseAnonKey, enabled });
      const res = await pullSnapshotFromCloud();
      toast.success(res.message);
      onSyncStatusChange?.();
    } finally {
      setSyncing(false);
    }
  };

  const handleCopySql = async () => {
    await navigator.clipboard.writeText(SUPABASE_SQL_SNIPPET);
    toast.success('Supabase SQL schema copied!');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-xl w-full overflow-hidden">
        <div className="px-6 py-4 bg-[#0B1220] text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Cloud size={19} className="text-cyan-400" />
            <div>
              <h2 className="text-base font-bold">Free Cloud &amp; Deploy</h2>
              <p className="text-[11px] text-slate-400">
                Hybrid localStorage Fallback + Supabase PostgreSQL Realtime Sync
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
          >
            <X size={18} />
          </button>
        </div>

        <div className="p-6 space-y-5 max-h-[80vh] overflow-y-auto">
          {/* Status Banner */}
          <div
            className={`p-3.5 rounded-xl border flex items-center justify-between text-xs ${
              enabled && supabaseUrl && supabaseAnonKey
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-slate-50 border-slate-200 text-slate-700'
            }`}
          >
            <div className="flex items-center gap-2 font-semibold">
              {enabled && supabaseUrl && supabaseAnonKey ? (
                <>
                  <Cloud size={16} className="text-emerald-600" />
                  <span>Cloud Mode: Supabase PostgreSQL + Realtime Active</span>
                </>
              ) : (
                <>
                  <CloudOff size={16} className="text-slate-500" />
                  <span>Offline Fallback Mode: Express SQLite + localStorage Cache</span>
                </>
              )}
            </div>
            {localSnap && (
              <span className="font-mono text-[10px] text-slate-500">
                Cached: {new Date(localSnap.updatedAt).toLocaleTimeString()}
              </span>
            )}
          </div>

          {/* Supabase Settings */}
          <div className="space-y-3">
            <label className="flex items-center gap-2 text-sm font-medium text-slate-800">
              <input
                type="checkbox"
                checked={enabled}
                onChange={(e) => setEnabled(e.target.checked)}
                className="rounded border-slate-300 text-blue-600"
              />
              <span>Enable Supabase Cross-Device Realtime Sync</span>
            </label>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Supabase Project URL
              </label>
              <input
                type="url"
                value={supabaseUrl}
                onChange={(e) => setSupabaseUrl(e.target.value)}
                placeholder="https://xyzcompany.supabase.co"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Supabase Anon Public Key
              </label>
              <input
                type="password"
                value={supabaseAnonKey}
                onChange={(e) => setSupabaseAnonKey(e.target.value)}
                placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-mono"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button
                type="button"
                onClick={handleSaveConfig}
                className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold"
              >
                Save Settings
              </button>
              <button
                type="button"
                disabled={syncing}
                onClick={handlePushNow}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold disabled:opacity-60"
              >
                <RefreshCw size={13} className={syncing ? 'animate-spin' : ''} />
                <span>Push Snapshot</span>
              </button>
              <button
                type="button"
                disabled={syncing}
                onClick={handlePullNow}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold"
              >
                <Database size={13} />
                <span>Pull Cache</span>
              </button>
            </div>
          </div>

          {/* Supabase SQL Setup */}
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-800">
                1. Free Supabase Table &amp; Realtime SQL
              </span>
              <button
                type="button"
                onClick={handleCopySql}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-600 hover:text-blue-700"
              >
                <Copy size={12} /> Copy SQL
              </button>
            </div>
            <pre className="text-[11px] font-mono bg-slate-900 text-cyan-300 p-3 rounded-lg overflow-x-auto">
              {SUPABASE_SQL_SNIPPET}
            </pre>
          </div>

          {/* Free-Tier Deploy Stack */}
          <div className="rounded-xl border border-slate-200 p-3.5 space-y-1.5 text-xs text-slate-600">
            <p className="font-semibold text-slate-900 flex items-center gap-1.5">
              <Server size={14} className="text-blue-600" />
              <span>Zero-Cost Deployment Architecture</span>
            </p>
            <p>&bull; <strong>Frontend:</strong> Vercel or Netlify Free Tier (`client/dist`)</p>
            <p>&bull; <strong>Backend API:</strong> Render Free Web Service (`server/dist`)</p>
            <p>&bull; <strong>Cloud Sync DB:</strong> Supabase Free Tier PostgreSQL + Realtime</p>
          </div>
        </div>
      </div>
    </div>
  );
}
