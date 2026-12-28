'use client';

import { useState } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { useCreators } from '@/hooks/useCreators';
import { useFollowers } from '@/hooks/useFollowers';
import { useRatings } from '@/hooks/useRatings';
import type { Roadmap } from '@/lib/roadmaps';
import RoadmapRow from '@/components/RoadmapRow';
import { useFollows } from '@/components/FollowsProvider';

interface Props {
  roadmaps: Roadmap[];
  editable?: boolean;
  onDeleted?: (id: string) => void;
}

const SORTS = { followers: 'Followers', date: 'Date', score: 'Score' };
type Sort = keyof typeof SORTS;

export default function RoadmapList({ roadmaps, editable, onDeleted }: Props) {
  const { user } = useAuth();
  const ids = roadmaps.map(r => r.id);
  const { ratingOf } = useRatings(ids, user?.id);
  const { followed, busy, isFollowing, toggleFollow } = useFollows();
  const { followersOf } = useFollowers(ids, followed.map(r => r.id).join(','));

  const { creatorOf } = useCreators(roadmaps.map(r => r.user_id));

  const [sort, setSort] = useState<Sort>('followers');

  const votesOf = (r: Roadmap) => ratingOf(r.id).up + ratingOf(r.id).down;
  // Sin votos queda al final
  const scoreOf = (r: Roadmap) =>
    votesOf(r) ? ratingOf(r.id).up / votesOf(r) : -1;
  const byDate = (a: Roadmap, b: Roadmap) =>
    Date.parse(b.updated_at) - Date.parse(a.updated_at);
  const compare: Record<Sort, (a: Roadmap, b: Roadmap) => number> = {
    followers: (a, b) =>
      (followersOf(b.id) ?? 0) - (followersOf(a.id) ?? 0) || byDate(a, b),
    date: byDate,
    score: (a, b) =>
      scoreOf(b) - scoreOf(a) || votesOf(b) - votesOf(a) || byDate(a, b),
  };
  const sorted = [...roadmaps].sort(compare[sort]);

  return (
    <div className="flex flex-col gap-3">
      {roadmaps.length > 1 && (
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
      {sorted.map(r => (
        <RoadmapRow
          key={r.id}
          roadmap={r}
          creator={creatorOf(r.user_id)}
          editable={editable}
          onDeleted={onDeleted}
          rating={ratingOf(r.id)}
          followers={followersOf(r.id)}
          following={isFollowing(r.id)}
          followBusy={busy}
          onToggleFollow={toggleFollow}
        />
      ))}
    </div>
  );
}
