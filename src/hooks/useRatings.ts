'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';

export type Vote = 1 | -1;

export interface Rating {
  up: number;
  down: number;
  myVote: Vote | null;
}

const EMPTY: Rating = { up: 0, down: 0, myVote: null };

async function fetchRatings(
  ids: string[]
): Promise<Record<string, Rating> | null> {
  const { data, error } = await supabase.rpc('get_roadmap_ratings', { ids });
  if (error) {
    console.warn('[useRatings]', error.message);
    return null;
  }
  const rows = data as {
    roadmap_id: string;
    up: number;
    down: number;
    my_vote: Vote | null;
  }[];
  return Object.fromEntries(
    rows.map(r => [
      r.roadmap_id,
      { up: r.up, down: r.down, myVote: r.my_vote },
    ])
  );
}

export function useRatings(roadmapIds: string[], userId: string | undefined) {
  // null hasta que la base responde (o si falta ejecutar el SQL)
  const [ratings, setRatings] = useState<Record<string, Rating> | null>(null);
  const [version, setVersion] = useState(0);
  const key = roadmapIds.join(',');

  // userId en las dependencias: myVote cambia al iniciar o cerrar sesión
  useEffect(() => {
    if (!key) return;
    let stale = false;
    fetchRatings(key.split(',')).then(result => {
      if (!stale) setRatings(result);
    });
    return () => {
      stale = true;
    };
  }, [key, userId, version]);

  const available = ratings !== null;
  const ratingOf = (roadmapId: string) => ratings?.[roadmapId] ?? EMPTY;

  // Votar lo mismo dos veces quita el voto
  const vote = async (roadmapId: string, value: Vote) => {
    if (!userId) return;
    const { error } =
      ratingOf(roadmapId).myVote === value
        ? await supabase
            .from('roadmap_ratings')
            .delete()
            .eq('user_id', userId)
            .eq('roadmap_id', roadmapId)
        : await supabase
            .from('roadmap_ratings')
            .upsert(
              { user_id: userId, roadmap_id: roadmapId, value },
              { onConflict: 'user_id,roadmap_id' }
            );
    if (error) throw error;
    setVersion(v => v + 1);
  };

  return { ratingOf, vote, available };
}
