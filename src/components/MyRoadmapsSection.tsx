'use client';

import { useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';
import { useMyRoadmaps } from '@/hooks/useRoadmaps';
import RoadmapCard from '@/components/RoadmapCard';

export default function MyRoadmapsSection() {
  const router = useRouter();
  const { user } = useAuth();
  const { roadmaps, loading, reload } = useMyRoadmaps(user?.id);

  if (!user) return null;

  const handleDeleted = () => {
    reload();
    router.refresh(); // the community list is server-rendered
  };

  return (
    <section id="my-roadmaps" className="px-6 pb-20 max-w-7xl mx-auto">
      <div className="mb-6">
        <h2 className="text-xl font-bold text-white">My Roadmaps</h2>
        <p className="text-zinc-500 text-sm mt-0.5">
          {loading && roadmaps.length === 0
            ? 'Loading…'
            : roadmaps.length > 0
              ? `${roadmaps.length} roadmap${roadmaps.length !== 1 ? 's' : ''} in your collection`
              : "You haven't created any roadmaps yet"}
        </p>
      </div>

      {roadmaps.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
          {roadmaps.map(r => (
            <RoadmapCard
              key={r.id}
              roadmap={r}
              editable={true}
              onDeleted={handleDeleted}
            />
          ))}
        </div>
      )}
    </section>
  );
}
