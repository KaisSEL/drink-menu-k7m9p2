import { createClient, type RealtimeChannel } from '@supabase/supabase-js';
import type { ActivityCategory, ActivityLogEntry, AppState } from '../types/costing';
import { isLocalEditorHost, ONLINE_LINK_KEY } from './accessControl';

export const SUPABASE_URL = 'https://wlajlcfvvjqqgmabwrwe.supabase.co';
export const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_tySOh72g4Z7vXXviUB7XTQ_dADhmBSV';
export const WORKSPACE_KEY = ONLINE_LINK_KEY;

export type CloudSyncStatus = 'connecting' | 'synced' | 'saving' | 'offline';

export const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
  auth: {
    persistSession: false,
    autoRefreshToken: false,
  },
  realtime: {
    params: {
      eventsPerSecond: 5,
    },
  },
});

const DEVICE_ID_STORAGE_KEY = 'gf_device_id_v1';

export function getDeviceId(): string {
  try {
    const existing = sessionStorage.getItem(DEVICE_ID_STORAGE_KEY);
    if (existing) return existing;
    const generated = `dev_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
    sessionStorage.setItem(DEVICE_ID_STORAGE_KEY, generated);
    return generated;
  } catch {
    return `dev_${Math.random().toString(36).slice(2, 8)}`;
  }
}

export function getDeviceLabel(): string {
  if (typeof window === 'undefined') return 'ระบบ';
  if (isLocalEditorHost()) return 'คอมหลัก';
  const ua = typeof navigator !== 'undefined' ? navigator.userAgent : '';
  if (/iPhone|iPad|Android|Mobile/i.test(ua)) return 'มือถือ';
  return 'เครื่องอื่น';
}

interface CloudActivityRow {
  id: string;
  workspace_key: string;
  category: string;
  summary: string;
  device_label: string;
  coalesce_key: string | null;
  created_at: string;
}

function rowToActivityLog(row: CloudActivityRow): ActivityLogEntry {
  const validCat: ActivityCategory =
    row.category === 'menu' ||
    row.category === 'ingredient' ||
    row.category === 'packaging' ||
    row.category === 'settings' ||
    row.category === 'note'
      ? row.category
      : 'note';

  return {
    id: row.id,
    timestamp: row.created_at,
    category: validCat,
    summary: row.summary,
    deviceLabel: row.device_label || undefined,
    coalesceKey: row.coalesce_key || undefined,
  };
}

export async function fetchCloudWorkspace(): Promise<{
  stateJson: Partial<AppState> | null;
  activityLogs: ActivityLogEntry[];
} | null> {
  try {
    const [wsRes, logsRes] = await Promise.all([
      supabase
        .from('shop_workspaces')
        .select('state_json, updated_at, updated_by')
        .eq('workspace_key', WORKSPACE_KEY)
        .maybeSingle(),
      supabase
        .from('shop_activity_logs')
        .select('id, workspace_key, category, summary, device_label, coalesce_key, created_at')
        .eq('workspace_key', WORKSPACE_KEY)
        .order('created_at', { ascending: false })
        .limit(200),
    ]);

    if (wsRes.error || logsRes.error) {
      return null;
    }

    const stateJson = (wsRes.data?.state_json as Partial<AppState> | undefined) ?? null;
    const activityLogs = Array.isArray(logsRes.data)
      ? (logsRes.data as CloudActivityRow[]).map(rowToActivityLog)
      : [];

    return { stateJson, activityLogs };
  } catch {
    return null;
  }
}

export async function pushCloudWorkspace(
  state: AppState,
  deviceId: string
): Promise<boolean> {
  try {
    // Store state without duplicating the activityLogs array (logs live in shop_activity_logs)
    const { activityLogs: _omit, ...stateWithoutLogs } = state;
    void _omit;

    const { error } = await supabase.from('shop_workspaces').upsert(
      {
        workspace_key: WORKSPACE_KEY,
        state_json: stateWithoutLogs,
        updated_by: deviceId,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'workspace_key' }
    );
    return !error;
  } catch {
    return false;
  }
}

export async function upsertCloudActivityLog(entry: ActivityLogEntry): Promise<boolean> {
  try {
    const { error } = await supabase.from('shop_activity_logs').upsert(
      {
        id: entry.id,
        workspace_key: WORKSPACE_KEY,
        category: entry.category,
        summary: entry.summary,
        device_label: entry.deviceLabel ?? getDeviceLabel(),
        coalesce_key: entry.coalesceKey ?? null,
        created_at: entry.timestamp,
      },
      { onConflict: 'id' }
    );
    return !error;
  } catch {
    return false;
  }
}

export async function clearCloudActivityLogs(): Promise<boolean> {
  try {
    const { error } = await supabase
      .from('shop_activity_logs')
      .delete()
      .eq('workspace_key', WORKSPACE_KEY);
    return !error;
  } catch {
    return false;
  }
}

export function subscribeCloudSync(
  selfDeviceId: string,
  callbacks: {
    onRemoteWorkspace: (stateJson: Partial<AppState>) => void;
    onRemoteActivityUpsert: (entry: ActivityLogEntry) => void;
    onRemoteActivityDelete: (id: string) => void;
    onStatusChange?: (connected: boolean) => void;
  }
): () => void {
  const channel: RealtimeChannel = supabase
    .channel(`shop-sync-${WORKSPACE_KEY}`)
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'shop_workspaces',
        filter: `workspace_key=eq.${WORKSPACE_KEY}`,
      },
      (payload) => {
        const rec = payload.new as
          | { state_json?: Partial<AppState>; updated_by?: string }
          | undefined;
        if (!rec?.state_json) return;
        if (rec.updated_by && rec.updated_by === selfDeviceId) return;
        callbacks.onRemoteWorkspace(rec.state_json);
      }
    )
    .on(
      'postgres_changes',
      {
        event: 'INSERT',
        schema: 'public',
        table: 'shop_activity_logs',
        filter: `workspace_key=eq.${WORKSPACE_KEY}`,
      },
      (payload) => {
        const rec = payload.new as CloudActivityRow | undefined;
        if (rec?.id) {
          callbacks.onRemoteActivityUpsert(rowToActivityLog(rec));
        }
      }
    )
    .on(
      'postgres_changes',
      {
        event: 'UPDATE',
        schema: 'public',
        table: 'shop_activity_logs',
        filter: `workspace_key=eq.${WORKSPACE_KEY}`,
      },
      (payload) => {
        const rec = payload.new as CloudActivityRow | undefined;
        if (rec?.id) {
          callbacks.onRemoteActivityUpsert(rowToActivityLog(rec));
        }
      }
    )
    .on(
      'postgres_changes',
      {
        event: 'DELETE',
        schema: 'public',
        table: 'shop_activity_logs',
      },
      (payload) => {
        const oldRec = payload.old as { id?: string } | undefined;
        if (oldRec?.id) {
          callbacks.onRemoteActivityDelete(oldRec.id);
        }
      }
    )
    .subscribe((status) => {
      if (status === 'SUBSCRIBED') {
        callbacks.onStatusChange?.(true);
      } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
        callbacks.onStatusChange?.(false);
      }
    });

  return () => {
    void supabase.removeChannel(channel);
  };
}
