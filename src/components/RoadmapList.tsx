'use client';

import { useAuth } from '@/hooks/useAuth';
import { useRatings } from '@/hooks/useRatings';
import type { Roadmap } from '@/lib/roadmaps';
import RoadmapRow from '@/components/RoadmapRow';

interface Props {
  roadmaps: Roadmap[];
  editable?: boolean;
  onDeleted?: (id: string) => void;
}

export default function RoadmapList({ roadmaps, editable, onDeleted }: Props) {
  const { user } = useAuth();
  const { ratingOf } = useRatings(
    roadmaps.map(r => r.id),
    user?.id
  );

  return (
    <div className="flex flex-col gap-3">
      {roadmaps.map(r => (
        <RoadmapRow
          key={r.id}
          roadmap={r}
          editable={editable}
          onDeleted={onDeleted}
          rating={ratingOf(r.id)}
        />
      ))}
    </div>
  );
}
