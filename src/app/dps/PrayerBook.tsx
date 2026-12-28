/* eslint-disable @next/next/no-img-element */
import { PRAYERS, togglePrayer, type CombatKind } from '@/lib/dps/calc';
import { wikiImage } from '@/lib/dps/data';

const COLUMNS: CombatKind[] = ['magic', 'ranged', 'melee'];

export default function PrayerBook({
  active,
  kind,
  onChange,
}: {
  active: string[];
  kind: CombatKind;
  onChange: (active: string[]) => void;
}) {
  const unused = PRAYERS.some(p => active.includes(p.name) && p.kind !== kind);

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
            <span
              className="text-xs text-zinc-500"
              style={{ gridColumn: '1 / -1', textTransform: 'capitalize' }}
            >
              {column}
            </span>
            {PRAYERS.filter(p => p.kind === column).map(prayer => {
              const { name } = prayer;
              const on = active.includes(name);
              // Los que suben ambos van centrados
              const both =
                column === 'melee' && prayer.accuracy && prayer.strength;
              return (
                <button
                  key={name}
                  type="button"
                  title={name}
                  aria-label={name}
                  aria-pressed={on}
                  onClick={() => onChange(togglePrayer(active, name))}
                  className="cursor-pointer hover:bg-zinc-800"
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    width: 44,
                    height: 44,
                    borderRadius: 8,
                    gridColumn: both ? '1 / -1' : undefined,
                  }}
                >
                  {/* El círculo claro que marca el rezo activo en el juego */}
                  <span
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      width: 38,
                      height: 38,
                      borderRadius: '50%',
                      background: on
                        ? 'rgba(255, 236, 160, 0.55)'
                        : 'transparent',
                    }}
                  >
                    <img src={wikiImage(`${name}.png`)} alt="" />
                  </span>
                </button>
              );
            })}
          </div>
        ))}
      </div>
      <p className="text-xs text-zinc-500" style={{ textAlign: 'center' }}>
        {active.join(' + ') || 'No prayer active'}
      </p>
      {unused && (
        <p className="text-xs text-amber-500" style={{ textAlign: 'center' }}>
          Not used by your current {kind} attack.
        </p>
      )}
    </>
  );
}
