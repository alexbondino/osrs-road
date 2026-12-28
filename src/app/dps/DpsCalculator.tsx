'use client';

/* eslint-disable @next/next/no-img-element */
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { ammoProblem, canLoad, isBlowpipe } from '@/lib/dps/ammo';
import {
  calculate,
  kindOf,
  POTIONS,
  PRAYERS,
  THRALLS,
  togglePotion,
  togglePrayer,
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
import { stylesFor, type CombatStyle } from '@/lib/dps/styles';
import type { Hiscores } from '@/lib/hiscores';
import { formatName } from '@/lib/names';
import { supabase } from '@/lib/supabase';
import BoostGrid from './BoostGrid';
import SearchList from './SearchList';
import SpellPicker from './SpellPicker';
import StyleGrid from './StyleGrid';
import ThrallGrid from './ThrallGrid';

// Hay armas que repiten el nombre del estilo
const styleKey = (s: CombatStyle) => `${s.name} ${s.stance}`;

const PRAYER_ITEMS = PRAYERS.map(p => ({
  name: p.name,
  image: `${p.name}.png`,
  column: p.kind,
  wide: !!(p.accuracy && p.strength),
}));

const POTION_ITEMS = POTIONS.map(p => ({
  ...p,
  wide: !!(p.boosts.attack && p.boosts.strength),
}));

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

// Casilla de equipo, con su botón para quitar el objeto
function SlotTile({
  item,
  name,
  placeholder,
  active,
  onClick,
  onRemove,
}: {
  item?: Item | null;
  name: string;
  placeholder: string;
  active: boolean;
  onClick: () => void;
  onRemove: () => void;
}) {
  return (
    <>
      <button
        type="button"
        onClick={onClick}
        title={item ? fullName(item) : `Choose ${name}`}
        aria-label={item ? fullName(item) : `Choose ${name}`}
        className="cursor-pointer"
        style={{
          ...tile,
          borderColor: active ? '#f59e0b' : '#27272a',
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
          <span style={{ color: '#52525b', fontSize: 11 }}>{placeholder}</span>
        )}
      </button>
      {item && (
        <button
          type="button"
          onClick={onRemove}
          aria-label={`Remove ${item.name}`}
          className="cursor-pointer text-zinc-500 hover:text-red-400"
          style={{ position: 'absolute', top: 0, right: 4, fontSize: 14 }}
        >
          ×
        </button>
      )}
    </>
  );
}

function Warning({ text }: { text: string }) {
  return (
    <p
      role="alert"
      className="text-xs text-amber-500"
      style={{ textAlign: 'center' }}
    >
      {text}
    </p>
  );
}

// Sección plegable; open solo fija el estado inicial
function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <details open style={{ ...panel, display: 'block' }}>
      <summary className="cursor-pointer" style={heading}>
        {title}
      </summary>
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: 12,
          marginTop: 12,
        }}
      >
        {children}
      </div>
    </details>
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
  const userId = useAuth().user?.id;
  const [rsn, setRsn] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(
    async (name: string) => {
      setBusy(true);
      setError('');
      try {
        const res = await fetch(
          `/api/hiscores?player=${encodeURIComponent(name)}`
        );
        const body = await res.json();
        if (!res.ok) {
          setError(body.error);
          return;
        }
        const { skills } = body as Hiscores;
        const level = (skill: string) =>
          Math.max(1, skills.find(s => s.name === skill)?.level ?? 1);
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
    },
    [onLoad]
  );

  // Carga sola la cuenta del perfil, esté verificada o no. Depende del id:
  // el objeto user cambia al renovar la sesión y pisaría los niveles editados.
  useEffect(() => {
    if (!userId) return;
    supabase
      .from('profiles')
      .select('rsn')
      .eq('id', userId)
      .single()
      .then(({ data }) => {
        if (!data?.rsn) return;
        const name = formatName(data.rsn);
        setRsn(current => current || name);
        load(name);
      });
  }, [userId, load]);

  return (
    <form
      onSubmit={e => {
        e.preventDefault();
        load(rsn.trim());
      }}
    >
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
  const [editing, setEditing] = useState<Slot | 'dart' | null>(null);
  const [styleId, setStyleId] = useState('');
  const [spellName, setSpellName] = useState('Fire Surge');
  const [pickingSpell, setPickingSpell] = useState(false);
  const [thrallName, setThrallName] = useState('');
  const [pickingThrall, setPickingThrall] = useState(false);
  const [dartName, setDartName] = useState('');
  const [prayers, setPrayers] = useState<string[]>([]);
  const [potions, setPotions] = useState<string[]>([]);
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
  const darts = useMemo(
    () =>
      (data?.items ?? []).filter(
        i =>
          i.slot === 'weapon' &&
          i.category === 'Thrown' &&
          / dart$/.test(i.name) &&
          ['', 'Unpoisoned'].includes(i.version)
      ),
    [data]
  );
  const weapon = loadout.weapon;
  const itemOptions = useMemo(
    () =>
      (editing === 'dart'
        ? darts.filter(d => weapon && canLoad(weapon, d))
        : (data?.items ?? []).filter(i => i.slot === editing)
      ).map(i => ({
        key: String(i.id),
        label: editing === 'dart' ? i.name : fullName(i),
        image: i.image,
      })),
    [data, editing, darts, weapon]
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
  const style = styles.find(s => styleKey(s) === styleId) ?? styles[0];
  const kind = kindOf(style);
  const monster = monsterKey ? data.monsters[Number(monsterKey)] : null;
  const dart = darts.find(d => d.name === dartName) ?? null;
  const blowpipe = isBlowpipe(weapon);
  const ammoWarning =
    kind === 'ranged' ? ammoProblem(weapon, loadout.ammo, dart) : null;
  const spell = data.spells.find(s => s.name === spellName);
  const thrall = THRALLS.find(t => t.name === thrallName) ?? null;
  const toggleThrall = (name: string) =>
    setThrallName(current => (current === name ? '' : name));
  const spellListOpen = style.stance === 'Spell' && pickingSpell;

  const result =
    monster &&
    calculate(
      {
        levels,
        loadout,
        style,
        spell: spell ?? null,
        dart,
        prayers,
        potions,
        onTask,
        thrall,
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

  const unequip = (slot: Slot) => {
    // La búsqueda de dardos no tiene sentido sin el blowpipe
    if (slot === 'weapon' && editing === 'dart') setEditing(null);
    setLoadout(current => {
      const next = { ...current };
      delete next[slot];
      return next;
    });
  };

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
              return (
                <div key={slot} style={{ position: 'relative' }}>
                  <SlotTile
                    item={loadout[slot]}
                    name={`${slot} item`}
                    placeholder={formatName(slot)}
                    active={editing === slot}
                    onClick={() => setEditing(editing === slot ? null : slot)}
                    onRemove={() => unequip(slot)}
                  />
                  {/* Flota a la izquierda para no descentrar el equipo */}
                  {slot === 'weapon' && blowpipe && (
                    <div
                      style={{
                        position: 'absolute',
                        top: 0,
                        right: '100%',
                        marginRight: 6,
                      }}
                    >
                      <SlotTile
                        item={dart}
                        name="darts"
                        placeholder="Ammo"
                        active={editing === 'dart'}
                        onClick={() =>
                          setEditing(editing === 'dart' ? null : 'dart')
                        }
                        onRemove={() => setDartName('')}
                      />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
          {ammoWarning && <Warning text={ammoWarning} />}

          {editing && (
            <SearchList
              key={editing}
              label={
                editing === 'dart' ? 'Search darts' : `Search ${editing} items`
              }
              options={itemOptions}
              autoFocus
              onPick={key => {
                const item = data.items.find(i => String(i.id) === key);
                if (!item) return;
                if (editing !== 'dart') return equip(item);
                setDartName(item.name);
                setEditing(null);
              }}
            />
          )}
        </section>
        <Section title="Player">
          <LevelLoader onLoad={setLevels} />
          <div
            style={{
              display: 'grid',
              gap: 8,
              gridTemplateColumns: '1fr 1fr',
            }}
          >
            {(Object.keys(levels) as (keyof Levels)[]).map(skill => (
              <label
                key={skill}
                title={formatName(skill)}
                style={{ display: 'flex', alignItems: 'center', gap: 8 }}
              >
                <span
                  style={{
                    display: 'flex',
                    justifyContent: 'center',
                    flexShrink: 0,
                    width: 26,
                  }}
                >
                  <img
                    src={wikiImage(`${formatName(skill)} icon.png`)}
                    alt={formatName(skill)}
                  />
                </span>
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
                  style={{ width: '100%', minWidth: 0 }}
                />
              </label>
            ))}
          </div>
          <label className="flex cursor-pointer items-center gap-2 text-sm text-zinc-300">
            <input
              type="checkbox"
              checked={onTask}
              onChange={e => setOnTask(e.target.checked)}
            />
            On slayer task
          </label>
        </Section>
        <Section title="Prayer">
          <BoostGrid
            items={PRAYER_ITEMS}
            active={prayers}
            kind={kind}
            onToggle={name => setPrayers(togglePrayer(prayers, name))}
          />
        </Section>
        <Section title="Potions">
          <BoostGrid
            items={POTION_ITEMS}
            active={potions}
            kind={kind}
            onToggle={name => setPotions(togglePotion(potions, name))}
          />
        </Section>
        <Section title="Attack style">
          <p className="text-xs text-zinc-500" style={{ textAlign: 'center' }}>
            {loadout.weapon
              ? `${loadout.weapon.name} · ${loadout.weapon.category}`
              : 'Unarmed'}
          </p>
          <StyleGrid
            styles={styles}
            active={style}
            onSelect={picked => {
              setStyleId(styleKey(picked));
              setPickingSpell(picked.stance === 'Spell');
            }}
          />
          {style.stance === 'Spell' &&
            (pickingSpell ? (
              <SpellPicker
                spells={data.spells}
                selected={spell}
                onPick={name => {
                  setSpellName(name);
                  setPickingSpell(false);
                }}
              >
                <ThrallGrid
                  active={thrallName}
                  magicLevel={levels.magic}
                  onToggle={toggleThrall}
                />
              </SpellPicker>
            ) : (
              <button
                type="button"
                onClick={() => setPickingSpell(true)}
                className="cursor-pointer text-sm text-white hover:bg-zinc-800"
                style={{
                  ...tile,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  padding: '8px 12px',
                }}
              >
                {spell && (
                  <img
                    src={wikiImage(spell.image)}
                    alt=""
                    style={{ width: 24, height: 24, objectFit: 'contain' }}
                  />
                )}
                <span style={{ flex: 1, textAlign: 'left' }}>{spellName}</span>
                <span className="text-xs text-zinc-500">Change</span>
              </button>
            ))}
          {!spellListOpen && (
            <button
              type="button"
              aria-expanded={pickingThrall}
              onClick={() => setPickingThrall(!pickingThrall)}
              className="cursor-pointer text-sm text-white hover:bg-zinc-800"
              style={{
                ...tile,
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                padding: '8px 12px',
              }}
            >
              {thrall && (
                <img
                  src={wikiImage(`${thrall.name}.png`)}
                  alt=""
                  style={{ width: 24, height: 24, objectFit: 'contain' }}
                />
              )}
              <span style={{ flex: 1, textAlign: 'left' }}>
                {thrall ? thrall.name.replace('Resurrect ', '') : 'No'} thrall
              </span>
              <span className="text-xs text-zinc-500">Change</span>
            </button>
          )}
          {!spellListOpen && pickingThrall && (
            <ThrallGrid
              active={thrallName}
              magicLevel={levels.magic}
              onToggle={name => {
                toggleThrall(name);
                setPickingThrall(false);
              }}
            />
          )}
          {thrall &&
            style.stance === 'Spell' &&
            spell?.spellbook !== 'arceuus' && (
              <p
                className="text-xs text-amber-500"
                style={{ textAlign: 'center' }}
              >
                Thralls need the Arceuus spellbook, so you can&apos;t autocast{' '}
                {spellName} with one.
              </p>
            )}
        </Section>
      </div>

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
            {ammoWarning && <Warning text={ammoWarning} />}
            <div style={{ ...tile, padding: 16, textAlign: 'center' }}>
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
