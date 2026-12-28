/* eslint-disable @next/next/no-img-element */
import { wikiImage, type Item, type Monster } from '@/lib/dps/data';
import { drainMonster, SPECS, type Spec, type SpecStep } from '@/lib/dps/specs';

const STATS: [string, (m: Monster) => number][] = [
  ['Attack', m => m.skills.atk],
  ['Strength', m => m.skills.str],
  ['Defence', m => m.skills.def],
  ['Magic', m => m.skills.magic],
  ['Ranged', m => m.skills.ranged],
  ['Magic Defence', m => m.defensive.magic],
];

const changes = (before: Monster, after: Monster) =>
  STATS.filter(([, get]) => get(before) !== get(after)).map(([label, get]) => ({
    label,
    from: get(before),
    to: get(after),
  }));

const control = {
  width: 22,
  height: 28,
  borderRadius: 6,
  border: '1px solid #27272a',
};

export default function SpecPanel({
  items,
  steps,
  onChange,
  monster,
  drained,
}: {
  items: Item[];
  steps: SpecStep[];
  onChange: (steps: SpecStep[]) => void;
  monster: Monster | null;
  drained: Monster | null;
}) {
  const image = (name: string) =>
    wikiImage(items.find(i => i.name === name)?.image ?? `${name}.png`);

  const update = (id: number, changed: Partial<SpecStep>) =>
    onChange(steps.map(s => (s.id === id ? { ...s, ...changed } : s)));

  const add = (name: string, input: Spec['input']) => {
    // Repetir la última arma suma un hit en vez de otra fila
    const last = steps.at(-1);
    if (input === 'hits' && last?.name === name) {
      return update(last.id, { hits: Math.min(20, last.hits + 1) });
    }
    const id = Math.max(0, ...steps.map(s => s.id)) + 1;
    onChange([...steps, { id, name, hits: 1, damage: 0 }]);
  };

  const move = (index: number, by: number) => {
    const next = [...steps];
    [next[index], next[index + by]] = [next[index + by], next[index]];
    onChange(next);
  };

  // El monstruo tras cada spec, para mostrar cuánto baja cada uno
  const after = monster
    ? steps.map((_, i) => drainMonster(monster, steps.slice(0, i + 1)))
    : [];
  const totals = monster && drained ? changes(monster, drained) : [];

  return (
    <>
      <div className="flex flex-wrap justify-center" style={{ gap: 4 }}>
        {SPECS.map(({ name, input, effect }) => (
          <button
            key={name}
            type="button"
            title={`${name}: ${effect}`}
            aria-label={`Add ${name}`}
            onClick={() => add(name, input)}
            className="cursor-pointer hover:bg-zinc-800"
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: 44,
              height: 44,
              borderRadius: 8,
              border: '1px solid #27272a',
            }}
          >
            <img
              src={image(name)}
              alt=""
              style={{ width: 30, height: 30, objectFit: 'contain' }}
            />
          </button>
        ))}
      </div>
      <p className="text-xs text-zinc-500" style={{ textAlign: 'center' }}>
        {steps.length === 0
          ? 'Click the weapons in the order you use their specs.'
          : 'Applied from top to bottom.'}
      </p>
      {steps.length > 0 && (
        <ol style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {steps.map(({ id, name, hits, damage }, index) => {
            const spec = SPECS.find(s => s.name === name)!;
            const lowered = monster
              ? changes(index ? after[index - 1] : monster, after[index])
              : [];
            return (
              <li
                key={id}
                style={{ display: 'flex', alignItems: 'center', gap: 6 }}
              >
                <span className="text-xs text-zinc-500">{index + 1}</span>
                <img
                  src={image(name)}
                  alt=""
                  style={{ width: 24, height: 24, objectFit: 'contain' }}
                />
                <span style={{ flex: 1, minWidth: 0 }}>
                  <span
                    className="text-sm text-white"
                    style={{ display: 'block' }}
                  >
                    {name}
                  </span>
                  <span className="text-xs text-zinc-500">
                    {!monster
                      ? spec.effect
                      : lowered
                          .map(c => `${c.label} ${c.from} → ${c.to}`)
                          .join(', ') ||
                        (spec.input === 'damage' && !damage
                          ? 'Enter the damage dealt'
                          : 'No effect')}
                  </span>
                </span>
                {spec.input !== 'once' && (
                  <label className="text-xs text-zinc-500">
                    {spec.input === 'hits' ? 'Hits' : 'Damage'}
                    <input
                      type="number"
                      min={0}
                      max={spec.input === 'hits' ? 20 : 999}
                      // El 0 se muestra vacío para poder escribir encima
                      value={(spec.input === 'hits' ? hits : damage) || ''}
                      onFocus={e => e.target.select()}
                      onChange={e => {
                        const max = spec.input === 'hits' ? 20 : 999;
                        const value = Math.min(
                          max,
                          Math.max(0, Math.floor(Number(e.target.value)))
                        );
                        update(
                          id,
                          spec.input === 'hits'
                            ? { hits: value }
                            : { damage: value }
                        );
                      }}
                      className="rounded-md border border-zinc-600 bg-zinc-800 px-2 py-1 text-sm text-white focus:border-amber-500 focus:outline-none"
                      style={{ display: 'block', width: 56 }}
                    />
                  </label>
                )}
                <span style={{ display: 'flex', gap: 2 }}>
                  <button
                    type="button"
                    aria-label={`Move ${name} up`}
                    disabled={index === 0}
                    onClick={() => move(index, -1)}
                    className="cursor-pointer text-zinc-400 hover:text-white disabled:cursor-default disabled:opacity-30"
                    style={control}
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    aria-label={`Move ${name} down`}
                    disabled={index === steps.length - 1}
                    onClick={() => move(index, 1)}
                    className="cursor-pointer text-zinc-400 hover:text-white disabled:cursor-default disabled:opacity-30"
                    style={control}
                  >
                    ↓
                  </button>
                  <button
                    type="button"
                    aria-label={`Remove ${name}`}
                    onClick={() => onChange(steps.filter(s => s.id !== id))}
                    className="cursor-pointer text-zinc-400 hover:text-red-400"
                    style={control}
                  >
                    ×
                  </button>
                </span>
              </li>
            );
          })}
        </ol>
      )}
      {totals.length > 0 && (
        <div style={{ borderTop: '1px solid #27272a', paddingTop: 8 }}>
          <p className="text-xs text-zinc-500">Total</p>
          <ul className="text-sm text-zinc-300">
            {totals.map(({ label, from, to }) => (
              <li key={label} className="flex justify-between">
                <span>{label}</span>
                <span>
                  {from} → <strong style={{ color: '#fbbf24' }}>{to}</strong>
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </>
  );
}
