import type { Metadata } from 'next';
import { CONTENT_WIDTH } from '@/lib/layout';
import DpsCalculator from './DpsCalculator';

export const metadata: Metadata = {
  title: 'DPS Calculator - OSRS',
  description: 'Old School RuneScape damage per second calculator',
};

export default function DpsPage() {
  return (
    <main className="min-h-screen bg-zinc-950">
      <div
        className="mx-auto"
        style={{ width: CONTENT_WIDTH, padding: '48px 0 96px' }}
      >
        <div
          className="border-b border-zinc-800"
          style={{ marginBottom: 32, paddingBottom: 16 }}
        >
          <h1 className="text-2xl font-bold text-white">DPS Calculator</h1>
          <p className="mt-0.5 text-sm text-zinc-500">
            Pick your gear and a monster to see how much damage you deal.
          </p>
        </div>
        <DpsCalculator />
        <p className="text-xs text-zinc-500" style={{ marginTop: 24 }}>
          Item and monster data from the OSRS Wiki DPS calculator. Special
          attacks, bolt effects and raid or boss-specific mechanics are not
          included yet.
        </p>
      </div>
    </main>
  );
}
