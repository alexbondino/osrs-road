import type { ReactNode } from 'react';
import { CONTENT_WIDTH } from '@/lib/layout';

// Marco común de las páginas que muestran la calculadora
export default function CalculatorShell({
  header,
  children,
}: {
  header: ReactNode;
  children: ReactNode;
}) {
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
          {header}
        </div>
        {children}
        <p className="text-xs text-zinc-500" style={{ marginTop: 24 }}>
          Item and monster data from the OSRS Wiki DPS calculator. Special
          attacks only apply their stat drains (not their own damage). Bolt
          effects and most raid or boss-specific mechanics are not included yet.
        </p>
      </div>
    </main>
  );
}
