'use client';

import type { Roadmap } from '@/lib/roadmaps';
import { ROADMAP_SOCIAL } from '@/lib/social';
import RankedList from '@/components/RankedList';
import RoadmapRow from '@/components/RoadmapRow';
import { useFollows } from '@/components/FollowsProvider';

interface Props {
  roadmaps: Roadmap[];
  editable?: boolean;
  onDeleted?: (id: string) => void;
}

export default function RoadmapList({ roadmaps, editable, onDeleted }: Props) {
  const { followed, busy, isFollowing, toggleFollow } = useFollows();

  return (
    <RankedList
      items={roadmaps}
      source={ROADMAP_SOCIAL}
      refreshKey={followed.map(r => r.id).join(',')}
      renderRow={(r, info) => (
        <RoadmapRow
          key={r.id}
          roadmap={r}
          {...info}
          editable={editable}
          onDeleted={onDeleted}
          following={isFollowing(r.id)}
          followBusy={busy}
          onToggleFollow={toggleFollow}
        />
      )}
    />
  );
}
