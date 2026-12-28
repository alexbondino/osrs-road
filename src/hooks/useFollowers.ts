'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';

async function fetchFollowers(
  ids: string[]
): Promise<Record<string, number> | null> {
  const { data, error } = await supabase.rpc('get_roadmap_followers', { ids });
  if (error) {
    console.warn('[useFollowers]', error.message);
    return null;
  }
  const rows = data as { roadmap_id: string; followers: number }[];
  return Object.fromEntries(rows.map(r => [r.roadmap_id, r.followers]));
}

// Al cambiar refreshKey se vuelven a pedir los totales
export function useFollowers(roadmapIds: string[], refreshKey: string) {
  // null hasta que la base responde (o si falta ejecutar el SQL)
  const [followers, setFollowers] = useState<Record<string, number> | null>(
    null
  );
  const key = roadmapIds.join(',');

  useEffect(() => {
    if (!key) return;
    let stale = false;
    fetchFollowers(key.split(',')).then(result => {
      if (!stale) setFollowers(result);
    });
    return () => {
      stale = true;
    };
  }, [key, refreshKey]);

  const followersOf = (roadmapId: string) =>
    followers ? (followers[roadmapId] ?? 0) : null;

  return { followersOf };
}
