'use client';

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  fullName,
  loadGameData,
  type GameData,
  type Monster,
} from '@/lib/dps/data';
import {
  MAX_SETS,
  packSetup,
  unpackSetup,
  type SetupData,
} from '@/lib/dps/saved';
import {
  evaluateSet,
  FIRST_SET,
  type SetChange,
  type SetState,
} from '@/lib/dps/sets';
import MonsterPanel from './MonsterPanel';
import SetPanel from './SetPanel';

export default function DpsCalculator({
  saved,
  toolbar,
}: {
  // Setup guardado con el que parte
  saved?: SetupData;
  toolbar?: (pack: () => SetupData, monster: Monster | null) => ReactNode;
}) {
  const [data, setData] = useState<GameData | null>(null);
  const [failed, setFailed] = useState(false);
  const [monsterKey, setMonsterKey] = useState('');
  const [sets, setSets] = useState<SetState[]>([FIRST_SET]);

  useEffect(() => {
    loadGameData()
      .then(game => {
        if (saved) {
          const unpacked = unpackSetup(saved, game);
          setSets(unpacked.sets);
          setMonsterKey(unpacked.monsterKey);
        }
        setData(game);
      })
      .catch(() => setFailed(true));
  }, [saved]);

  const monsterOptions = useMemo(
    () =>
      (data?.monsters ?? []).map((m, index) => ({
        key: String(index),
        label: fullName(m),
        detail: `lvl ${m.level}`,
        image: m.image,
      })),
    [data]
  );

  const updateSet = useCallback(
    (id: number, change: SetChange) =>
      setSets(all =>
        all.map(set =>
          set.id === id
            ? {
                ...set,
                ...(typeof change === 'function' ? change(set) : change),
              }
            : set
        )
      ),
    []
  );

  // La copia queda justo al lado del original
  const clone = (index: number) =>
    setSets(all => {
      const id = Math.max(...all.map(set => set.id)) + 1;
      return [
        ...all.slice(0, index + 1),
        { ...all[index], id },
        ...all.slice(index + 1),
      ];
    });

  if (failed) {
    return (
      <p role="alert" className="text-sm text-red-400">
        Could not load the item and monster data. Reload the page to retry.
      </p>
    );
  }
  if (!data) return <p className="text-sm text-zinc-500">Loading data…</p>;

  const monster = monsterKey ? data.monsters[Number(monsterKey)] : null;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {toolbar?.(() => packSetup(sets, monster), monster)}
      <MonsterPanel
        options={monsterOptions}
        onPick={key => {
          // Cada monstruo parte con sus stats completos
          setMonsterKey(key);
          setSets(all => all.map(set => ({ ...set, specs: [] })));
        }}
        monster={monster}
        sets={monster ? sets.map(set => evaluateSet(set, monster, data)) : []}
      />
      <div
        style={{
          display: 'grid',
          gap: 16,
          alignItems: 'start',
          gridTemplateColumns:
            'repeat(auto-fit, minmax(min(100%, 320px), 1fr))',
        }}
      >
        {sets.map((set, index) => (
          <SetPanel
            key={set.id}
            set={set}
            title={sets.length > 1 ? `Set ${index + 1}` : 'Your set'}
            data={data}
            monster={monster}
            autoLoad={!saved && set.id === 1}
            onChange={updateSet}
            onClone={sets.length < MAX_SETS ? () => clone(index) : undefined}
            onRemove={
              sets.length > 1
                ? () => setSets(all => all.filter(s => s.id !== set.id))
                : undefined
            }
          />
        ))}
      </div>
    </div>
  );
}
