'use client';

import { usePathname } from 'next/navigation';
import { CONTENT_WIDTH } from '@/lib/layout';

export default function Footer() {
  const pathname = usePathname();
  // El editor y el visor ocupan toda la pantalla
  if (/^\/(roadmap|create_roadmap)(\/|$)/.test(pathname)) return null;

  const updated = new Date(process.env.LAST_UPDATE!).toLocaleDateString(
    'en-US',
    { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' }
  );

  return (
    // 75px: el mismo alto que la Topbar
    <footer
      className="w-full flex items-center bg-zinc-900 border-t border-zinc-700 py-3"
      style={{ minHeight: 75 }}
    >
      <div
        className="mx-auto flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-500"
        style={{ width: CONTENT_WIDTH }}
      >
        <p>
          Old School RuneScape and all related content © Jagex Ltd. All rights
          reserved by Jagex.
        </p>
        <p>Last updated: {updated}</p>
      </div>
    </footer>
  );
}
