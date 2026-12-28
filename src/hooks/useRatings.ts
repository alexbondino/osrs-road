'use client';

import { useEffect, useState } from 'react';
import { ROADMAP_SOCIAL, type SocialSource } from '@/lib/social';
import { supabase } from '@/lib/supabase';

export type Vote = 1 | -1;

export interface Rating {
  up: number;
  down: number;
  myVote: Vote | null;
}

const EMPTY: Rating = { up: 0, down: 0, myVote: null };

async function fetchRatings(
  ids: string[],
  { column, ratingsRpc }: SocialSource
): Promise<Record<string, Rating> | null> {
  const { data, error } = await supabase.rpc(ratingsRpc, { ids });
  if (error) {
    console.warn('[useRatings]', error.message);
    return null;
  }
  const rows = data as (Record<string, string> & {
    up: number;
    down: number;
    my_vote: Vote | null;
  })[];
  return Object.fromEntries(
    rows.map(r => [
      r[column],
      { up: r.up, down: r.down, myVote: r.my_vote },
    ])
  );
}

export function useRatings(
  roadmapIds: string[],
  userId: string | undefined,
  source = ROADMAP_SOCIAL
) {
  // null hasta que la base responde (o si falta ejecutar el SQL)
  const [ratings, setRatings] = useState<Record<string, Rating> | null>(null);
  const [version, setVersion] = useState(0);
  const key = roadmapIds.join(',');

  // userId en las dependencias: myVote cambia al iniciar o cerrar sesión
  useEffect(() => {
    if (!key) return;
    let stale = false;
    fetchRatings(key.split(','), source).then(result => {
      if (!stale) setRatings(result);
    });
    return () => {
      stale = true;
    };
  }, [key, userId, version, source]);

  const available = ratings !== null;
  const ratingOf = (roadmapId: string) => ratings?.[roadmapId] ?? EMPTY;

  // Votar lo mismo dos veces quita el voto
  const vote = async (roadmapId: string, value: Vote) => {
    if (!userId) return;
    const { error } =
      ratingOf(roadmapId).myVote === value
        ? await supabase
            .from(source.ratingsTable)
            .delete()
            .eq('user_id', userId)
            .eq(source.column, roadmapId)
        : await supabase
            .from(source.ratingsTable)
            .upsert(
              { user_id: userId, [source.column]: roadmapId, value },
              { onConflict: `user_id,${source.column}` }
            );
    if (error) throw error;
    setVersion(v => v + 1);
  };

  return { ratingOf, vote, available };
}
