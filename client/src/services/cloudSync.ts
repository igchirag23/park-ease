import { createClient, RealtimeChannel, SupabaseClient } from '@supabase/supabase-js';

export interface CloudConfig {
  supabaseUrl: string;
  supabaseAnonKey: string;
  enabled: boolean;
}

export interface FacilitySnapshot {
  updatedAt: string;
  source: string;
  telemetry?: {
    totalBays: number;
    availableNow: number;
    reservedCount: number;
    parkedCount: number;
    sessionRevenue: number;
  };
  slots?: unknown[];
  bookings?: unknown[];
}

const CONFIG_KEY = 'parkease_cloud_config';
const SNAPSHOT_KEY = 'parkease_offline_snapshot';

export function getCloudConfig(): CloudConfig {
  try {
    const raw = localStorage.getItem(CONFIG_KEY);
    if (!raw) return { supabaseUrl: '', supabaseAnonKey: '', enabled: false };
    return JSON.parse(raw) as CloudConfig;
  } catch {
    return { supabaseUrl: '', supabaseAnonKey: '', enabled: false };
  }
}

export function saveCloudConfig(config: CloudConfig) {
  localStorage.setItem(CONFIG_KEY, JSON.stringify(config));
}

export function saveLocalSnapshot(snapshot: FacilitySnapshot) {
  try {
    localStorage.setItem(SNAPSHOT_KEY, JSON.stringify(snapshot));
  } catch {
    // ignore storage quota errors
  }
}

export function getLocalSnapshot(): FacilitySnapshot | null {
  try {
    const raw = localStorage.getItem(SNAPSHOT_KEY);
    return raw ? (JSON.parse(raw) as FacilitySnapshot) : null;
  } catch {
    return null;
  }
}

let cachedClient: { url: string; key: string; client: SupabaseClient } | null = null;

export function getSupabaseClient(): SupabaseClient | null {
  const cfg = getCloudConfig();
  if (!cfg.enabled || !cfg.supabaseUrl.trim() || !cfg.supabaseAnonKey.trim()) {
    return null;
  }
  if (
    cachedClient &&
    cachedClient.url === cfg.supabaseUrl &&
    cachedClient.key === cfg.supabaseAnonKey
  ) {
    return cachedClient.client;
  }
  const client = createClient(cfg.supabaseUrl.trim(), cfg.supabaseAnonKey.trim());
  cachedClient = { url: cfg.supabaseUrl, key: cfg.supabaseAnonKey, client };
  return client;
}

export async function pushSnapshotToCloud(
  snapshot: FacilitySnapshot
): Promise<{ ok: boolean; mode: 'cloud' | 'local'; message: string }> {
  saveLocalSnapshot(snapshot);
  const supabase = getSupabaseClient();
  if (!supabase) {
    return {
      ok: true,
      mode: 'local',
      message: 'Saved to localStorage offline fallback.',
    };
  }

  try {
    const { error } = await supabase.from('parkease_state').upsert({
      id: 'facility-main',
      payload: snapshot,
      updated_at: snapshot.updatedAt,
    });
    if (error) {
      return {
        ok: false,
        mode: 'local',
        message: `Supabase sync warning (${error.message}). Local fallback preserved.`,
      };
    }
    return {
      ok: true,
      mode: 'cloud',
      message: 'Synced live snapshot to Supabase PostgreSQL.',
    };
  } catch (err) {
    return {
      ok: false,
      mode: 'local',
      message:
        err instanceof Error
          ? `${err.message} — kept localStorage fallback.`
          : 'Cloud unreachable — kept localStorage fallback.',
    };
  }
}

export async function pullSnapshotFromCloud(): Promise<{
  snapshot: FacilitySnapshot | null;
  mode: 'cloud' | 'local';
  message: string;
}> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    return {
      snapshot: getLocalSnapshot(),
      mode: 'local',
      message: 'Loaded from localStorage fallback.',
    };
  }

  try {
    const { data, error } = await supabase
      .from('parkease_state')
      .select('payload')
      .eq('id', 'facility-main')
      .single();

    if (error || !data?.payload) {
      return {
        snapshot: getLocalSnapshot(),
        mode: 'local',
        message: error?.message || 'No cloud snapshot found yet; using local cache.',
      };
    }

    const snapshot = data.payload as FacilitySnapshot;
    saveLocalSnapshot(snapshot);
    return {
      snapshot,
      mode: 'cloud',
      message: 'Pulled latest facility snapshot from Supabase PostgreSQL.',
    };
  } catch {
    return {
      snapshot: getLocalSnapshot(),
      mode: 'local',
      message: 'Offline fallback active; loaded localStorage cache.',
    };
  }
}

export function subscribeToCloudSync(
  onRemoteUpdate: (snapshot: FacilitySnapshot) => void
): () => void {
  const supabase = getSupabaseClient();
  if (!supabase) return () => {};

  const channel: RealtimeChannel = supabase
    .channel('parkease-sync')
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'parkease_state' },
      (payload) => {
        const record = payload.new as { payload?: FacilitySnapshot } | undefined;
        if (record?.payload) {
          saveLocalSnapshot(record.payload);
          onRemoteUpdate(record.payload);
        }
      }
    )
    .subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
}
