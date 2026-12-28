/* eslint-disable @next/next/no-img-element */
import { fullName, wikiImage, type Monster } from '@/lib/dps/data';
import type { Evaluation } from '@/lib/dps/sets';
import SearchList, { type Option } from './SearchList';
import { heading, panel, Stat, tile, Warning } from './ui';

interface Metric {
  label: string;
  get: (e: Evaluation) => number | null;
  format: (value: number) => string;
  // En estas, un número menor es mejor
  lowerIsBetter?: boolean;
  text?: (e: Evaluation) => string;
}

const seconds = (value: number) => `${value.toFixed(1)}s`;
const whole = (value: number) => value.toLocaleString('en-US');

const METRICS: Metric[] = [
  {
    label: 'DPS',
    get: e => e.result.dps,
    format: v => v.toFixed(2),
  },
  {
    label: 'Max hit',
    get: e => e.result.maxHits.reduce((sum, hit) => sum + hit, 0),
    text: e => e.result.maxHits.join(' + '),
    format: whole,
  },
  {
    label: 'Accuracy',
    get: e => e.result.accuracy * 100,
    format: v => `${v.toFixed(1)}%`,
  },
  {
    label: 'Avg. time to kill',
    get: e => e.result.timeToKill,
    format: seconds,
    lowerIsBetter: true,
  },
  {
    label: 'Attack speed',
    get: e => e.result.speed * 0.6,
    format: seconds,
    lowerIsBetter: true,
  },
  {
    label: 'Monster Defence',
    get: e => e.drained.skills.def,
    format: whole,
    lowerIsBetter: true,
  },
];

// Verde el mejor y rojo el peor; sin color si todos se ven iguales
function colors(metric: Metric, sets: Evaluation[]) {
  // Sin valor (nunca muere) cuenta como lo peor
  const scores = sets.map(set => {
    const value = metric.get(set);
    if (value === null) return -Infinity;
    const shown = Number(metric.format(value).replace(/[^0-9.]/g, ''));
    return metric.lowerIsBetter ? -shown : shown;
  });
  const best = Math.max(...scores);
  const worst = Math.min(...scores);
  return scores.map(score => {
    if (best === worst) return '#fff';
    if (score === best) return '#4ade80';
    return score === worst ? '#f87171' : '#fff';
  });
}

function Comparison({ sets }: { sets: Evaluation[] }) {
  const cell = {
    borderTop: '1px solid #27272a',
    padding: '6px 8px',
    textAlign: 'center' as const,
    verticalAlign: 'top' as const,
  };
  return (
    <>
      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr className="text-xs text-zinc-500">
              <th />
              {sets.map((_, index) => (
                <th key={index} style={{ padding: '0 8px 6px' }}>
                  Set {index + 1}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {METRICS.map(metric => {
              const color = colors(metric, sets);
              return (
                <tr key={metric.label}>
                  <th
                    scope="row"
                    className="text-xs text-zinc-500"
                    style={{ ...cell, textAlign: 'left', fontWeight: 400 }}
                  >
                    {metric.label}
                  </th>
                  {sets.map((set, index) => {
                    const value = metric.get(set);
                    return (
                      <td
                        key={index}
                        style={{
                          ...cell,
                          color: color[index],
                          fontSize: metric.label === 'DPS' ? 24 : 14,
                          fontWeight: 700,
                        }}
                      >
                        {metric.text?.(set) ??
                          (value === null ? '--' : metric.format(value))}
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {sets.map(
        ({ ammoWarning }, index) =>
          ammoWarning && (
            <Warning key={index} text={`Set ${index + 1}: ${ammoWarning}`} />
          )
      )}
    </>
  );
}

function Single({ set }: { set: Evaluation }) {
  const { result } = set;
  return (
    <>
      <div
        style={{
          ...tile,
          flex: '1 1 160px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          padding: 12,
          textAlign: 'center',
        }}
      >
        <p className="text-xs text-zinc-500">Damage per second</p>
        <p style={{ color: '#fbbf24', fontSize: 40, fontWeight: 700 }}>
          {result.dps.toFixed(2)}
        </p>
        {result.thrallDps > 0 && (
          <p className="text-xs text-zinc-500">
            Includes {result.thrallDps.toFixed(2)} from your thrall
          </p>
        )}
      </div>
      <div
        style={{
          flex: '3 1 330px',
          display: 'grid',
          gap: 6,
          gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
        }}
      >
        {METRICS.slice(1, -1).map(({ label, get, format, text }) => {
          const value = get(set);
          return (
            <Stat
              key={label}
              label={label}
              value={text?.(set) ?? (value === null ? '--' : format(value))}
            />
          );
        })}
      </div>
    </>
  );
}

export default function MonsterPanel({
  options,
  onPick,
  monster,
  sets,
}: {
  options: Option[];
  // Sin onPick el monstruo no se puede cambiar
  onPick?: (key: string) => void;
  monster: Monster | null;
  // Vacío mientras no hay monstruo
  sets: Evaluation[];
}) {
  const only = sets.length === 1 ? sets[0] : null;
  const def = only?.drained.skills.def;

  return (
    <section style={panel}>
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'flex-start',
          justifyContent: 'space-between',
          gap: 12,
        }}
      >
        <h2 style={{ ...heading, paddingTop: 8 }}>Monster</h2>
        {onPick && (
          <div style={{ flex: '0 1 360px' }}>
            <SearchList
              label="Search monsters"
              options={options}
              onPick={onPick}
            />
          </div>
        )}
      </div>
      {!monster && (
        <p className="text-sm text-zinc-500">
          {onPick
            ? 'Choose a monster to see the results.'
            : 'This setup has no monster.'}
        </p>
      )}
      {monster && (
        <>
          {only?.ammoWarning && <Warning text={only.ammoWarning} />}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
            <div
              className="flex items-center gap-3"
              style={{ flex: '1 1 200px' }}
            >
              <img
                src={wikiImage(monster.image)}
                alt=""
                style={{ width: 72, height: 72, objectFit: 'contain' }}
              />
              <div>
                <p className="text-sm font-semibold text-white">
                  {fullName(monster)}
                </p>
                <p className="text-xs text-zinc-500">
                  Level {monster.level} · {monster.skills.hp} HP ·{' '}
                  {monster.skills.def} Def
                  {def !== undefined && def !== monster.skills.def && (
                    <span style={{ color: '#fbbf24' }}> → {def}</span>
                  )}
                </p>
              </div>
            </div>
            {only && <Single set={only} />}
          </div>
          {sets.length > 1 && <Comparison sets={sets} />}
        </>
      )}
    </section>
  );
}
