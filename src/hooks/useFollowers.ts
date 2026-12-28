'use client';

import { useEffect, useState } from 'react';
import { ROADMAP_SOCIAL, type SocialSource } from '@/lib/social';
import { supabase } from '@/lib/supabase';

async function fetchFollowers(
  ids: string[],
  { column, followersRpc }: SocialSource
): Promise<Record<string, number> | null> {
  const { data, error } = await supabase.rpc(followersRpc, { ids });
  if (error) {
    console.warn('[useFollowers]', error.message);
    return null;
  }
  const rows = data as (Record<string, string> & { followers: number })[];
  return Object.fromEntries(rows.map(r => [r[column], r.followers]));
}

// Al cambiar refreshKey se vuelven a pedir los totales
export function useFollowers(
  roadmapIds: string[],
  refreshKey: string,
  source = ROADMAP_SOCIAL
) {
  // null hasta que la base responde (o si falta ejecutar el SQL)
  const [followers, setFollowers] = useState<Record<string, number> | null>(
    null
  );
  const key = roadmapIds.join(',');

  useEffect(() => {
    if (!key) return;
    let stale = false;
    fetchFollowers(key.split(','), source).then(result => {
      if (!stale) setFollowers(result);
    });
    return () => {
      stale = true;
    };
  }, [key, refreshKey, source]);

  const followersOf = (roadmapId: string) =>
    followers ? (followers[roadmapId] ?? 0) : null;

  return { followersOf };
}
