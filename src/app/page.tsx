import Link from 'next/link';
import { fetchAllRoadmaps } from '@/lib/roadmaps';
import RoadmapList from '@/components/RoadmapList';
import MyRoadmapsSection from '@/components/MyRoadmapsSection';

export const revalidate = 30; // revalidar cada 30 seg

export default async function Home() {
  const roadmaps = await fetchAllRoadmaps().catch(() => []);

  return (
    <main className="min-h-screen bg-zinc-950">
      {/* Hero */}
      <section className="relative flex flex-col items-center justify-center text-center px-6 py-20 overflow-hidden">
        {/* Ambient glow */}
        <div
          style={{
            position: 'absolute',
            top: '50%',
            left: '50%',
            transform: 'translate(-50%, -50%)',
            width: '600px',
            height: '300px',
            background:
              'radial-gradient(ellipse, rgba(245,158,11,0.07) 0%, transparent 70%)',
            pointerEvents: 'none',
          }}
        />

        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/logo.svg"
          alt="OSRS Roadmaps logo"
          width={120}
          height={120}
          style={{ width: 120, height: 120, marginBottom: '1.25rem' }}
        />

        <h1 className="text-4xl md:text-5xl font-bold text-white mb-4 tracking-tight">
          OSRS Road
        </h1>
        <p className="text-zinc-400 text-lg mb-8 max-w-xl">
          Plan your Old School RuneScape journey. Build and share skill, quest
          &amp; item progression roadmaps.
        </p>
        <Link
          href="/create_roadmap"
          className="px-6 py-3 rounded-lg bg-amber-500 text-zinc-900 font-semibold text-sm hover:bg-amber-400 transition-colors shadow-lg"
        >
          Create Roadmap
        </Link>
      </section>

      <MyRoadmapsSection />

      {/* Community roadmaps */}
      <section
        id="community"
        className="pb-24 mx-auto"
        // 14% por lado (72rem máx.); en pantallas angostas, 1.5rem por lado
        style={{ width: 'min(100% - 3rem, max(72%, 45rem), 72rem)' }}
      >
        <div className="flex items-center justify-between mb-8 border-b border-zinc-800 pb-4">
          <div>
            <h2 className="text-2xl font-bold text-white">Community Roadmaps</h2>
            <p className="text-zinc-500 text-sm mt-0.5">
              {roadmaps.length > 0
                ? `${roadmaps.length} roadmap${roadmaps.length !== 1 ? 's' : ''} shared by adventurers`
                : 'Be the first to share a roadmap!'}
            </p>
          </div>
        </div>

        {roadmaps.length === 0 ? (
          <div className="text-center py-20">
            <div className="text-5xl mb-4">🏕️</div>
            <p className="text-zinc-500 text-sm">
              No roadmaps yet. Create the first one!
            </p>
          </div>
        ) : (
          <RoadmapList roadmaps={roadmaps} />
        )}
      </section>
    </main>
  );
}
