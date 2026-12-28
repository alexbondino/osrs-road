'use client';

import { useState, type ReactNode } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { useCreators, type Creator } from '@/hooks/useCreators';
import { useFollowers } from '@/hooks/useFollowers';
import { useRatings, type Rating } from '@/hooks/useRatings';
import type { SocialSource } from '@/lib/social';

const SORTS = { followers: 'Followers', date: 'Date', score: 'Score' };
type Sort = keyof typeof SORTS;

interface Ranked {
  id: string;
  user_id: string;
  updated_at: string;
}

export interface RowInfo {
  /** null mientras no se conoce */
  creator: Creator | null;
  rating: Rating;
  /** null mientras no se conoce el total */
  followers: number | null;
}

// Lista ordenable por followers, fecha o puntaje
export default function RankedList<T extends Ranked>({
  items,
  source,
  refreshKey,
  renderRow,
}: {
  items: T[];
  source: SocialSource;
  refreshKey: string;
  renderRow: (item: T, info: RowInfo) => ReactNode;
}) {
  const { user } = useAuth();
  const ids = items.map(r => r.id);
  const { ratingOf } = useRatings(ids, user?.id, source);
  const { followersOf } = useFollowers(ids, refreshKey, source);
  const { creatorOf } = useCreators(items.map(r => r.user_id));

  const [sort, setSort] = useState<Sort>('followers');

  const votesOf = (r: T) => ratingOf(r.id).up + ratingOf(r.id).down;
  // Sin votos queda al final
  const scoreOf = (r: T) => (votesOf(r) ? ratingOf(r.id).up / votesOf(r) : -1);
  const byDate = (a: T, b: T) =>
    Date.parse(b.updated_at) - Date.parse(a.updated_at);
  const compare: Record<Sort, (a: T, b: T) => number> = {
    followers: (a, b) =>
      (followersOf(b.id) ?? 0) - (followersOf(a.id) ?? 0) || byDate(a, b),
    date: byDate,
    score: (a, b) =>
      scoreOf(b) - scoreOf(a) || votesOf(b) - votesOf(a) || byDate(a, b),
  };
  const sorted = [...items].sort(compare[sort]);

  return (
    <div className="flex flex-col gap-3">
      {items.length > 1 && (
        <label className="flex items-center gap-2 self-end text-xs text-zinc-500">
          Sort by
          <select
            value={sort}
            onChange={e => setSort(e.target.value as Sort)}
            className="cursor-pointer rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-xs font-semibold text-zinc-200"
          >
            {Object.entries(SORTS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
      )}
      {sorted.map(r =>
        renderRow(r, {
          creator: creatorOf(r.user_id),
          rating: ratingOf(r.id),
          followers: followersOf(r.id),
        })
      )}
    </div>
  );
}
