'use client';

import { useAuth } from '@/hooks/useAuth';
import type { Roadmap } from '@/lib/roadmaps';
import RoadmapList from '@/components/RoadmapList';

export default function CommunityRoadmapsSection({
  roadmaps,
}: {
  roadmaps: Roadmap[];
}) {
  const { user, loading } = useAuth();
  // Los propios ya aparecen en "My Roadmaps"
  const others = roadmaps.filter(r => r.user_id !== user?.id);

  const subtitle = () => {
    // Sin la sesión aún no se sabe cuáles ocultar
    if (loading) return 'Loading…';
    if (others.length > 0)
      return `${others.length} roadmap${others.length !== 1 ? 's' : ''} shared by adventurers`;
    return roadmaps.length > 0
      ? 'No roadmaps from other adventurers yet'
      : 'Be the first to share a roadmap!';
  };

  return (
    <section
      id="community"
      className="pb-24 mx-auto"
      // 14% por lado (72rem máx.); en pantallas angostas, 1.5rem por lado
      style={{ width: 'min(100% - 3rem, max(72%, 45rem), 72rem)' }}
    >
      <div className="mb-8 border-b border-zinc-800 pb-4">
        <h2 className="text-2xl font-bold text-white">Community Roadmaps</h2>
        <p className="text-zinc-500 text-sm mt-0.5">{subtitle()}</p>
      </div>

      {roadmaps.length === 0 ? (
        <div className="text-center py-20">
          <div className="text-5xl mb-4">🏕️</div>
          <p className="text-zinc-500 text-sm">
            No roadmaps yet. Create the first one!
          </p>
        </div>
      ) : (
        !loading && others.length > 0 && <RoadmapList roadmaps={others} />
      )}
    </section>
  );
}
