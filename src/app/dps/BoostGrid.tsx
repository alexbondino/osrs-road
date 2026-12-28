/* eslint-disable @next/next/no-img-element */
import type { CombatKind } from '@/lib/dps/calc';
import { wikiImage } from '@/lib/dps/data';

export interface Boost {
  name: string;
  image: string;
  column: CombatKind | 'all';
  // Sube fuerza y ataque: va centrado entre las dos columnas de melee
  wide?: boolean;
}

const COLUMNS: CombatKind[] = ['magic', 'ranged', 'melee'];

const title = {
  textTransform: 'capitalize' as const,
  textAlign: 'center' as const,
  gridColumn: '1 / -1',
};

export default function BoostGrid({
  items,
  active,
  kind,
  onToggle,
}: {
  items: Boost[];
  active: string[];
  kind: CombatKind;
  onToggle: (name: string) => void;
}) {
  const unused =
    active.length > 0 &&
    !items.some(
      i => active.includes(i.name) && (i.column === kind || i.column === 'all')
    );
  const shared = items.filter(i => i.column === 'all');

  const button = ({ name, image, wide }: Boost) => (
    <button
      key={name}
      type="button"
      title={name}
      aria-label={name}
      aria-pressed={active.includes(name)}
      onClick={() => onToggle(name)}
      className="cursor-pointer hover:bg-zinc-800"
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        width: 44,
        height: 44,
        borderRadius: 8,
        gridColumn: wide ? '1 / -1' : undefined,
      }}
    >
      {/* El círculo claro que marca lo activo, como en el juego */}
      <span
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          width: 38,
          height: 38,
          borderRadius: '50%',
          background: active.includes(name)
            ? 'rgba(255, 236, 160, 0.55)'
            : 'transparent',
        }}
      >
        <img src={wikiImage(image)} alt="" />
      </span>
    </button>
  );

  return (
    <>
      <div
        style={{
          display: 'grid',
          gap: 12,
          gridTemplateColumns: '56px 56px auto',
          justifyContent: 'center',
          alignItems: 'start',
        }}
      >
        {COLUMNS.map(column => (
          <div
            key={column}
            // Melee usa dos columnas: fuerza y ataque en la misma fila
            style={{
              display: 'grid',
              gridTemplateColumns: `repeat(${column === 'melee' ? 2 : 1}, 44px)`,
              justifyContent: 'center',
              justifyItems: 'center',
              gap: 4,
            }}
          >
            <span className="text-xs text-zinc-500" style={title}>
              {column}
            </span>
            {items.filter(i => i.column === column).map(button)}
          </div>
        ))}
      </div>
      {shared.length > 0 && (
        <div>
          <p className="text-xs text-zinc-500" style={{ textAlign: 'center' }}>
            All styles
          </p>
          <div className="flex justify-center" style={{ gap: 4, marginTop: 4 }}>
            {shared.map(button)}
          </div>
        </div>
      )}
      <p className="text-xs text-zinc-500" style={{ textAlign: 'center' }}>
        {active.join(' + ') || 'None active'}
      </p>
      {unused && (
        <p className="text-xs text-amber-500" style={{ textAlign: 'center' }}>
          Not used by your current {kind} attack.
        </p>
      )}
    </>
  );
}
