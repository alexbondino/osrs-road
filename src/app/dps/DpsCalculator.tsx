'use client';

/* eslint-disable @next/next/no-img-element */
import { useEffect, useMemo, useState } from 'react';
import { useAuth } from '@/hooks/useAuth';
import {
  calculate,
  isBlowpipe,
  kindOf,
  POTIONS,
  type Levels,
  type Loadout,
} from '@/lib/dps/calc';
import {
  fullName,
  loadGameData,
  wikiImage,
  type GameData,
  type Item,
  type Slot,
} from '@/lib/dps/data';
import { stylesFor } from '@/lib/dps/styles';
import type { Hiscores } from '@/lib/hiscores';
import { formatName } from '@/lib/names';
import { supabase } from '@/lib/supabase';
import PrayerBook from './PrayerBook';
import SearchList from './SearchList';

// La pestaña de equipo del juego, fila por fila
const SLOTS: (Slot | null)[] = [
  null,
  'head',
  null,
  'cape',
  'neck',
  'ammo',
  'weapon',
  'body',
  'shield',
  null,
  'legs',
  null,
  'hands',
  'feet',
  'ring',
];

const panel = {
  background: '#0f0f11',
  border: '1px solid #27272a',
  borderRadius: 14,
  padding: 16,
  display: 'flex',
  flexDirection: 'column' as const,
  gap: 12,
};

const tile = {
  background: '#18181b',
  border: '1px solid #27272a',
  borderRadius: 8,
};

const heading = { color: '#fff', fontSize: 14, fontWeight: 600 };

const field =
  'rounded-md border border-zinc-600 bg-zinc-800 px-3 py-2 text-sm text-white focus:border-amber-500 focus:outline-none';

function Select({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: string[];
  onChange: (value: string) => void;
}) {
  return (
    <label className="text-xs text-zinc-500">
      {label}
      <select
        value={value}
        onChange={e => onChange(e.target.value)}
        className={`${field} cursor-pointer`}
        style={{ display: 'block', width: '100%', marginTop: 4 }}
      >
        {options.map(option => (
          <option key={option}>{option}</option>
        ))}
      </select>
    </label>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div style={{ ...tile, padding: 10, textAlign: 'center' }}>
      <p className="text-xs text-zinc-500">{label}</p>
      <p style={{ color: '#fff', fontSize: 16, fontWeight: 700 }}>{value}</p>
    </div>
  );
}

function LevelLoader({ onLoad }: { onLoad: (levels: Levels) => void }) {
  const { user } = useAuth();
  const [rsn, setRsn] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  // Parte con la cuenta del perfil
  useEffect(() => {
    if (!user) return;
    supabase
      .from('profiles')
      .select('rsn')
      .eq('id', user.id)
      .single()
      .then(({ data }) => {
        if (data?.rsn) setRsn(current => current || formatName(data.rsn));
      });
  }, [user]);

  const load = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const res = await fetch(
        `/api/hiscores?player=${encodeURIComponent(rsn.trim())}`
      );
      const body = await res.json();
      if (!res.ok) {
        setError(body.error);
        return;
      }
      const { skills } = body as Hiscores;
      const level = (name: string) =>
        Math.max(1, skills.find(s => s.name === name)?.level ?? 1);
      onLoad({
        attack: level('Attack'),
        strength: level('Strength'),
        ranged: level('Ranged'),
        magic: level('Magic'),
      });
    } catch {
      setError('Could not load the stats.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={load}>
      <div className="flex gap-2">
        <input
          aria-label="RuneScape name"
          placeholder="RuneScape name"
          value={rsn}
          onChange={e => setRsn(e.target.value)}
          maxLength={12}
          autoComplete="off"
          className={`${field} flex-1 min-w-0`}
        />
        <button
          type="submit"
          disabled={busy || !rsn.trim()}
          className="cursor-pointer rounded-md bg-amber-500 px-3 py-2 text-sm font-semibold text-zinc-900 hover:bg-amber-400 disabled:cursor-not-allowed disabled:opacity-50"
        >
          Load stats
        </button>
      </div>
      {error && (
        <p role="alert" className="mt-2 text-xs text-red-400">
          {error}
        </p>
      )}
    </form>
  );
}

export default function DpsCalculator() {
  const [data, setData] = useState<GameData | null>(null);
  const [failed, setFailed] = useState(false);
  const [levels, setLevels] = useState<Levels>({
    attack: 99,
    strength: 99,
    ranged: 99,
    magic: 99,
  });
  const [loadout, setLoadout] = useState<Loadout>({});
  const [editing, setEditing] = useState<Slot | null>(null);
  const [styleName, setStyleName] = useState('');
  const [spellName, setSpellName] = useState('Fire Surge');
  const [dartName, setDartName] = useState('Dragon dart');
  const [prayers, setPrayers] = useState<string[]>([]);
  const [potion, setPotion] = useState('None');
  const [onTask, setOnTask] = useState(false);
  const [monsterKey, setMonsterKey] = useState('');

  useEffect(() => {
    loadGameData()
      .then(setData)
      .catch(() => setFailed(true));
  }, []);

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
  const itemOptions = useMemo(
    () =>
      (data?.items ?? [])
        .filter(i => i.slot === editing)
        .map(i => ({
          key: String(i.id),
          label: fullName(i),
          image: i.image,
        })),
    [data, editing]
  );
  const darts = useMemo(
    () =>
      (data?.items ?? []).filter(
        i =>
          / dart$/.test(i.name) &&
          i.bonuses.ranged_str > 0 &&
          ['', 'Unpoisoned'].includes(i.version)
      ),
    [data]
  );

  if (failed) {
    return (
      <p role="alert" className="text-sm text-red-400">
        Could not load the item and monster data. Reload the page to retry.
      </p>
    );
  }
  if (!data) return <p className="text-sm text-zinc-500">Loading data…</p>;

  const styles = stylesFor(loadout.weapon?.category);
  const style = styles.find(s => s.name === styleName) ?? styles[0];
  const kind = kindOf(style);
  const potions = Object.keys(POTIONS[kind]);
  const activePotion = potions.includes(potion) ? potion : 'None';
  const monster = monsterKey ? data.monsters[Number(monsterKey)] : null;
  const dart = darts.find(d => d.name === dartName) ?? null;

  const result =
    monster &&
    calculate(
      {
        levels,
        loadout,
        style,
        spell: data.spells.find(s => s.name === spellName) ?? null,
        dart,
        prayers,
        potion: activePotion,
        onTask,
        monster,
      },
      data.spells
    );

  const equip = (item: Item) => {
    setLoadout(current => {
      const next = { ...current, [item.slot]: item };
      // Las armas de dos manos no dejan usar escudo
      if (item.slot === 'weapon' && item.isTwoHanded) delete next.shield;
      if (item.slot === 'shield' && next.weapon?.isTwoHanded) {
        delete next.weapon;
      }
      return next;
    });
    setEditing(null);
  };

  const unequip = (slot: Slot) =>
    setLoadout(current => {
      const next = { ...current };
      delete next[slot];
      return next;
    });

  return (
    <div
      style={{
        display: 'grid',
        gap: 16,
        alignItems: 'start',
        gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))',
      }}
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <section style={panel}>
          <h2 style={heading}>Player</h2>
          <LevelLoader onLoad={setLevels} />
          <div
            style={{
              display: 'grid',
              gap: 8,
              gridTemplateColumns: '1fr 1fr',
            }}
          >
            {(Object.keys(levels) as (keyof Levels)[]).map(skill => (
              <label key={skill} className="text-xs text-zinc-500">
                {formatName(skill)}
                <input
                  type="number"
                  min={1}
                  max={99}
                  value={levels[skill]}
                  onFocus={e => e.target.select()}
                  onChange={e =>
                    setLevels(current => ({
                      ...current,
                      [skill]: Math.min(
                        99,
                        Math.max(1, Number(e.target.value))
                      ),
                    }))
                  }
                  className={field}
                  style={{ display: 'block', width: '100%', marginTop: 4 }}
                />
              </label>
            ))}
          </div>
          <Select
            label="Potion"
            value={activePotion}
            options={potions}
            onChange={setPotion}
          />
          <label className="flex cursor-pointer items-center gap-2 text-sm text-zinc-300">
            <input
              type="checkbox"
              checked={onTask}
              onChange={e => setOnTask(e.target.checked)}
            />
            On slayer task
          </label>
        </section>

        <section style={panel}>
          <h2 style={heading}>Prayer</h2>
          <PrayerBook active={prayers} kind={kind} onChange={setPrayers} />
        </section>
      </div>

      <section style={panel}>
        <h2 style={heading}>Equipment</h2>
        <div
          style={{
            display: 'grid',
            gap: 6,
            gridTemplateColumns: 'repeat(3, 64px)',
            justifyContent: 'center',
          }}
        >
          {SLOTS.map((slot, index) => {
            if (!slot) return <span key={index} />;
            const item = loadout[slot];
            return (
              <div key={slot} style={{ position: 'relative' }}>
                <button
                  type="button"
                  onClick={() => setEditing(editing === slot ? null : slot)}
                  title={item ? fullName(item) : `Choose ${slot} item`}
                  aria-label={item ? fullName(item) : `Choose ${slot} item`}
                  className="cursor-pointer"
                  style={{
                    ...tile,
                    borderColor: editing === slot ? '#f59e0b' : '#27272a',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    width: 64,
                    height: 64,
                  }}
                >
                  {item ? (
                    <img
                      src={wikiImage(item.image)}
                      alt=""
                      style={{ width: 40, height: 40, objectFit: 'contain' }}
                    />
                  ) : (
                    <span style={{ color: '#52525b', fontSize: 11 }}>
                      {formatName(slot)}
                    </span>
                  )}
                </button>
                {item && (
                  <button
                    type="button"
                    onClick={() => unequip(slot)}
                    aria-label={`Remove ${item.name}`}
                    className="cursor-pointer text-zinc-500 hover:text-red-400"
                    style={{
                      position: 'absolute',
                      top: 0,
                      right: 4,
                      fontSize: 14,
                    }}
                  >
                    ×
                  </button>
                )}
              </div>
            );
          })}
        </div>

        {editing && (
          <SearchList
            key={editing}
            label={`Search ${editing} items`}
            options={itemOptions}
            autoFocus
            onPick={key => {
              const item = data.items.find(i => String(i.id) === key);
              if (item) equip(item);
            }}
          />
        )}

        <Select
          label="Attack style"
          value={style.name}
          options={styles.map(s => s.name)}
          onChange={setStyleName}
        />
        {style.stance === 'Spell' && (
          <Select
            label="Spell"
            value={spellName}
            options={data.spells.map(s => s.name)}
            onChange={setSpellName}
          />
        )}
        {isBlowpipe(loadout.weapon) && (
          <Select
            label="Blowpipe darts"
            value={dartName}
            options={darts.map(d => d.name)}
            onChange={setDartName}
          />
        )}
      </section>

      <section style={panel}>
        <h2 style={heading}>Monster</h2>
        <SearchList
          label="Search monsters"
          options={monsterOptions}
          onPick={setMonsterKey}
        />
        {!monster && (
          <p className="text-sm text-zinc-500">
            Choose a monster to see the results.
          </p>
        )}
        {monster && result && (
          <>
            <div className="flex items-center gap-3">
              <img
                src={wikiImage(monster.image)}
                alt=""
                style={{ width: 56, height: 56, objectFit: 'contain' }}
              />
              <div>
                <p className="text-sm font-semibold text-white">
                  {fullName(monster)}
                </p>
                <p className="text-xs text-zinc-500">
                  Level {monster.level} · {monster.skills.hp} HP ·{' '}
                  {monster.skills.def} Def
                </p>
              </div>
            </div>
            <div style={{ ...tile, padding: 16, textAlign: 'center' }}>
              <p className="text-xs text-zinc-500">Damage per second</p>
              <p style={{ color: '#fbbf24', fontSize: 40, fontWeight: 700 }}>
                {result.dps.toFixed(2)}
              </p>
            </div>
            <div
              style={{
                display: 'grid',
                gap: 6,
                gridTemplateColumns: '1fr 1fr',
              }}
            >
              <Stat label="Max hit" value={result.maxHits.join(' + ')} />
              <Stat
                label="Accuracy"
                value={`${(result.accuracy * 100).toFixed(1)}%`}
              />
              <Stat
                label="Avg. time to kill"
                value={
                  result.timeToKill === null
                    ? '--'
                    : `${result.timeToKill.toFixed(1)}s`
                }
              />
              <Stat
                label="Attack speed"
                value={`${(result.speed * 0.6).toFixed(1)}s`}
              />
              <Stat
                label="Attack roll"
                value={result.attackRoll.toLocaleString('en-US')}
              />
              <Stat
                label="Defence roll"
                value={result.defenceRoll.toLocaleString('en-US')}
              />
            </div>
          </>
        )}
      </section>
    </div>
  );
}
