'use client';

import { useAuth } from '@/hooks/useAuth';
import { useFollows } from '@/components/FollowsProvider';
import RoadmapList from '@/components/RoadmapList';
import { CONTENT_WIDTH } from '@/lib/layout';

export default function FollowedRoadmapsSection() {
  const { user } = useAuth();
  const { followed, loading } = useFollows();

  if (!user) return null;

  return (
    <section
      id="followed-roadmaps"
      className="pb-20 mx-auto"
      style={{ width: CONTENT_WIDTH }}
    >
      <div className="mb-8 border-b border-zinc-800 pb-4">
        <h2 className="text-2xl font-bold text-white">Followed Roadmaps</h2>
        <p className="text-zinc-500 text-sm mt-0.5">
          {loading && followed.length === 0
            ? 'Loading…'
            : followed.length > 0
              ? `${followed.length} roadmap${followed.length !== 1 ? 's' : ''} you follow`
              : "You aren't following any roadmaps yet"}
        </p>
      </div>

      {followed.length > 0 && <RoadmapList roadmaps={followed} />}
    </section>
  );
}
