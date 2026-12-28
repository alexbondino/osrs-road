'use client';

import { useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';
import { useMyRoadmaps } from '@/hooks/useRoadmaps';
import RoadmapList from '@/components/RoadmapList';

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
    <section
      id="my-roadmaps"
      className="pb-20 mx-auto"
      // Mismo ancho que la sección de la comunidad en page.tsx
      style={{ width: 'min(100% - 3rem, max(72%, 45rem), 72rem)' }}
    >
      <div className="mb-8 border-b border-zinc-800 pb-4">
        <h2 className="text-2xl font-bold text-white">My Roadmaps</h2>
        <p className="text-zinc-500 text-sm mt-0.5">
          {loading && roadmaps.length === 0
            ? 'Loading…'
            : roadmaps.length > 0
              ? `${roadmaps.length} roadmap${roadmaps.length !== 1 ? 's' : ''} in your collection`
              : "You haven't created any roadmaps yet"}
        </p>
      </div>

      {roadmaps.length > 0 && (
        <RoadmapList
          roadmaps={roadmaps}
          editable={true}
          onDeleted={handleDeleted}
        />
      )}
    </section>
  );
}
