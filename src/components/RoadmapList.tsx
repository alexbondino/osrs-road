'use client';

import { useAuth } from '@/hooks/useAuth';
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

export default function RoadmapList({ roadmaps, editable, onDeleted }: Props) {
  const { user } = useAuth();
  const ids = roadmaps.map(r => r.id);
  const { ratingOf } = useRatings(ids, user?.id);
  const { followed, busy, isFollowing, toggleFollow } = useFollows();
  const { followersOf } = useFollowers(ids, followed.map(r => r.id).join(','));

  return (
    <div className="flex flex-col gap-3">
      {roadmaps.map(r => (
        <RoadmapRow
          key={r.id}
          roadmap={r}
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
