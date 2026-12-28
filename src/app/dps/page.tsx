import type { Metadata } from 'next';
import Link from 'next/link';
import SetupsHome from './SetupsHome';

export const metadata: Metadata = {
  title: 'DPS Calculator (beta) - OSRS',
  description: 'Old School RuneScape damage per second calculator',
};

export default function DpsPage() {
  return (
    <main className="min-h-screen bg-zinc-950">
      <section className="flex flex-col items-center text-center px-6 py-20">
        <h1 className="text-4xl md:text-5xl font-bold text-white mb-4 tracking-tight">
          DPS Calculator (beta)
        </h1>
        <p className="text-zinc-400 text-lg mb-8 max-w-xl">
          Compare your gear against any monster. Save your setups and share
          them.
        </p>
        <Link
          href="/dps/create"
          className="px-6 py-3 rounded-lg bg-amber-500 text-zinc-900 font-semibold text-sm hover:bg-amber-400 transition-colors shadow-lg"
        >
          Create Setup
        </Link>
      </section>
      <SetupsHome />
    </main>
  );
}
