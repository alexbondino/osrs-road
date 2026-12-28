// Server-safe: sin 'use client'. Se puede importar desde Server Components y Client Components.
import { supabase } from '@/lib/supabase';
import type { Node, Edge } from '@xyflow/react';

export interface Roadmap {
  id: string;
  user_id: string;
  name: string;
  thumbnail_url: string | null;
  nodes: Node[];
  edges: Edge[];
  created_at: string;
  updated_at: string;
  is_public: boolean;
}

// ── Supabase REST helpers (bypass postgrest-js JSON.stringify) ────────────
// postgrest-js calls JSON.stringify(this.body) internally and fails when
// ReactFlow nodes contain cyclic internal references. Using raw fetch lets
// us control serialization completely.

const REST_URL = process.env.NEXT_PUBLIC_SUPABASE_URL! + '/rest/v1';
const ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

async function getAuthHeaders(): Promise<Record<string, string>> {
  const {
    data: { session },
  } = await supabase.auth.getSession();
  const token = session?.access_token ?? ANON_KEY;
  return {
    'Content-Type': 'application/json',
    apikey: ANON_KEY,
    Authorization: `Bearer ${token}`,
  };
}

// Cycle-safe JSON.stringify (breaks circular refs instead of throwing).
function safeStringify(value: unknown): string {
  const seen = new WeakSet();
  return JSON.stringify(value, (_key, val) => {
    if (typeof val === 'bigint') return Number(val);
    if (typeof val === 'object' && val !== null) {
      if (seen.has(val as object)) return undefined;
      seen.add(val as object);
    }
    return val;
  });
}

// ── Fetch all roadmaps (home, server component) ───────────────────────────
export async function fetchAllRoadmaps(): Promise<Roadmap[]> {
  const { data, error } = await supabase
    .from('roadmaps')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) throw error;
  return ((data ?? []) as Roadmap[]).filter(r => r.is_public !== false);
}

// ── Fetch un roadmap por id ────────────────────────────────────────────────
export async function fetchRoadmapById(id: string): Promise<Roadmap | null> {
  const { data } = await supabase
    .from('roadmaps')
    .select('*')
    .eq('id', id)
    .maybeSingle();
  if (data) return data as Roadmap;

  // Privado: RLS no lo lista, pero se puede abrir conociendo el link
  const { data: linked } = await supabase
    .rpc('get_roadmap_by_link', { link_id: id })
    .maybeSingle();
  return linked as Roadmap | null;
}

// ── Guardar (insert) un nuevo roadmap ─────────────────────────────────────
export async function saveRoadmap(payload: {
  user_id: string;
  name: string;
  thumbnail_url?: string | null;
  nodes: object[];
  edges: object[];
  is_public: boolean;
}): Promise<{ id: string } | null> {
  const headers = await getAuthHeaders();
  const res = await fetch(`${REST_URL}/roadmaps`, {
    method: 'POST',
    headers: { ...headers, Prefer: 'return=representation' },
    body: safeStringify(payload),
  });
  if (!res.ok) throw new Error(await res.text());
  const data = await res.json();
  const row = Array.isArray(data) ? data[0] : data;
  return row ? { id: row.id } : null;
}

// ── Actualizar un roadmap existente ───────────────────────────────────────
export async function updateRoadmap(
  id: string,
  payload: {
    name: string;
    thumbnail_url?: string | null;
    nodes: object[];
    edges: object[];
    is_public: boolean;
  }
): Promise<void> {
  const headers = await getAuthHeaders();
  const res = await fetch(
    `${REST_URL}/roadmaps?id=eq.${encodeURIComponent(id)}`,
    {
      method: 'PATCH',
      headers: { ...headers, Prefer: 'return=minimal' },
      body: safeStringify(payload),
    }
  );
  if (!res.ok) throw new Error(await res.text());
}

// ── Eliminar un roadmap ───────────────────────────────────────────────────
export async function deleteRoadmap(id: string): Promise<void> {
  const { error } = await supabase.from('roadmaps').delete().eq('id', id);
  if (error) throw error;
}

// ── Follows ───────────────────────────────────────────────────────────────
export async function followRoadmap(
  userId: string,
  roadmapId: string
): Promise<void> {
  const { error } = await supabase
    .from('roadmap_follows')
    .insert({ user_id: userId, roadmap_id: roadmapId });
  if (error) throw error;
}

export async function unfollowRoadmap(
  userId: string,
  roadmapId: string
): Promise<void> {
  const { error } = await supabase
    .from('roadmap_follows')
    .delete()
    .eq('user_id', userId)
    .eq('roadmap_id', roadmapId);
  if (error) throw error;
}

export async function checkIsFollowing(
  userId: string,
  roadmapId: string
): Promise<boolean> {
  const { data } = await supabase
    .from('roadmap_follows')
    .select('roadmap_id')
    .eq('user_id', userId)
    .eq('roadmap_id', roadmapId)
    .maybeSingle();
  return data !== null;
}

export async function fetchFollowedRoadmaps(
  userId: string
): Promise<Roadmap[]> {
  const { data, error } = await supabase
    .from('roadmap_follows')
    .select(
      'roadmap_id, roadmaps(*)'
    )
    .eq('user_id', userId)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return ((data ?? []) as unknown as { roadmaps: Roadmap }[]).map(
    row => row.roadmaps
  );
}

// ── Progreso de nodos completados ───────────────────────────────────────
// Prefijo usado en checklist_state para guardar item progress de GroupNodes
const ITEM_PROGRESS_PREFIX = '__i__';

export async function fetchProgress(
  userId: string,
  roadmapId: string
): Promise<{
  completedNodes: string[];
  checklistState: Record<string, boolean[]>;
  itemProgress: Record<string, string[]>;
}> {
  // Try fetching with checklist_state first; fall back if column doesn't exist.
  const { data, error } = await supabase
    .from('roadmap_progress')
    .select('completed_nodes, checklist_state')
    .eq('user_id', userId)
    .eq('roadmap_id', roadmapId)
    .maybeSingle();

  if (!error) {
    const raw = (data?.checklist_state as Record<string, unknown>) ?? {};
    const checklistState: Record<string, boolean[]> = {};
    const itemProgress: Record<string, string[]> = {};
    Object.entries(raw).forEach(([k, v]) => {
      if (k.startsWith(ITEM_PROGRESS_PREFIX)) {
        itemProgress[k.slice(ITEM_PROGRESS_PREFIX.length)] = v as string[];
      } else {
        checklistState[k] = v as boolean[];
      }
    });
    return {
      completedNodes: (data?.completed_nodes as string[]) ?? [],
      checklistState,
      itemProgress,
    };
  }

  // Fallback: column checklist_state may not exist yet — fetch only completed_nodes.
  console.warn(
    '[fetchProgress] retrying without checklist_state:',
    error.message
  );
  const { data: data2, error: error2 } = await supabase
    .from('roadmap_progress')
    .select('completed_nodes')
    .eq('user_id', userId)
    .eq('roadmap_id', roadmapId)
    .maybeSingle();
  if (error2) console.error('[fetchProgress]', error2.message);
  return {
    completedNodes: (data2?.completed_nodes as string[]) ?? [],
    checklistState: {},
    itemProgress: {},
  };
}

export async function saveProgress(
  userId: string,
  roadmapId: string,
  completedNodes: string[],
  checklistState: Record<string, boolean[]> = {},
  itemProgress: Record<string, string[]> = {}
): Promise<void> {
  // Merge checklist state and item progress into a single JSONB object
  const mergedState: Record<string, unknown> = { ...checklistState };
  Object.entries(itemProgress).forEach(([nodeId, labels]) => {
    mergedState[`${ITEM_PROGRESS_PREFIX}${nodeId}`] = labels;
  });

  const { error } = await supabase.from('roadmap_progress').upsert(
    {
      user_id: userId,
      roadmap_id: roadmapId,
      completed_nodes: completedNodes,
      checklist_state: mergedState,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'user_id,roadmap_id' }
  );

  if (!error) return;

  // Fallback: checklist_state column may not exist — save only completed_nodes.
  console.warn(
    '[saveProgress] retrying without checklist_state:',
    error.message
  );
  const { error: error2 } = await supabase.from('roadmap_progress').upsert(
    {
      user_id: userId,
      roadmap_id: roadmapId,
      completed_nodes: completedNodes,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'user_id,roadmap_id' }
  );
  if (error2) console.error('[saveProgress]', error2.message);
}
