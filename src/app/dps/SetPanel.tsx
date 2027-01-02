'use client';

/* eslint-disable @next/next/no-img-element */
import { useCallback, useMemo, useState } from 'react';
import { canLoad, isBlowpipe } from '@/lib/dps/ammo';
import {
  POTIONS,
  PRAYERS,
  togglePotion,
  togglePrayer,
  type Levels,
  type Loadout,
} from '@/lib/dps/calc';
import {
  fullName,
  wikiImage,
  type GameData,
  type Item,
  type Monster,
  type Slot,
} from '@/lib/dps/data';
import {
  dartsIn,
  resolveSet,
  styleKey,
  type SetChange,
  type SetState,
  type Tab,
} from '@/lib/dps/sets';
import { drainMonster, type SpecStep } from '@/lib/dps/specs';
import { SLAYER_BOSSES } from '@/lib/dps/slayer';
import { formatName } from '@/lib/names';
import BoostGrid from './BoostGrid';
import LevelLoader from './LevelLoader';
import SearchList from './SearchList';
import SpecPanel from './SpecPanel';
import SpellPicker from './SpellPicker';
import StyleGrid from './StyleGrid';
import ThrallGrid from './ThrallGrid';
import ExportSetup from './ExportSetup';
import ImportSetup from './ImportSetup';
import { field, heading, IconButton, panel, tile, Warning } from './ui';
import { pickerItems } from '@/lib/items';

const COPY_ICON =
  'M9 9h11v11H9zM5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1';
const TRASH_ICON = 'M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3';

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

// Las pestañas del panel lateral del juego
const TABS = [
  { id: 'equipment', label: 'Equipment', icon: 'Worn Equipment.png' },
  { id: 'player', label: 'Player', icon: 'Stats icon.png' },
  { id: 'prayer', label: 'Prayer', icon: 'Prayer icon.png' },
  { id: 'potions', label: 'Potions', icon: 'Super combat potion(4).png' },
  { id: 'style', label: 'Attack style', icon: 'Combat icon.png' },
  { id: 'specs', label: 'Special attacks', icon: 'Special attack orb.png' },
] as const;

// Se ocultan sin desmontar: al volver a montar Player se recargarían los niveles
function TabPanel({
  prefix,
  id,
  active,
  children,
}: {
  prefix: string;
  id: Tab;
  active: Tab;
  children: React.ReactNode;
}) {
  return (
    <div
      role="tabpanel"
      id={`${prefix}-${id}`}
      style={{
        display: id === active ? 'flex' : 'none',
        flexDirection: 'column',
        gap: 12,
      }}
    >
      {children}
    </div>
  );
}

export default function SetPanel({
  set,
  title,
  exportName,
  data,
  monster,
  autoLoad,
  onChange,
  onClone,
  onRemove,
  canImport,
  children,
}: {
  set: SetState;
  title: string;
  // Nombre con el que se exporta a RuneLite
  exportName: string;
  data: GameData;
  monster: Monster | null;
  // Trae los niveles de la cuenta al abrir
  autoLoad: boolean;
  onChange: (id: number, change: SetChange) => void;
  onClone?: () => void;
  onRemove?: () => void;
  canImport: boolean;
  // El inventario, que comparte el cuadro con el equipo
  children?: React.ReactNode;
}) {
  const [editing, setEditing] = useState<Slot | 'dart' | null>(null);
  const [pickingSpell, setPickingSpell] = useState(false);
  const [pickingThrall, setPickingThrall] = useState(false);

  const update = useCallback(
    (change: SetChange) => onChange(set.id, change),
    [onChange, set.id]
  );
  // Estables: LevelLoader los usa dentro de un efecto
  const setRsn = useCallback((rsn: string) => update({ rsn }), [update]);
  const setLevels = useCallback(
    (next: Levels | ((current: Levels) => Levels)) =>
      update(s => ({
        levels: typeof next === 'function' ? next(s.levels) : next,
      })),
    [update]
  );
  const setLoadout = (next: (current: Loadout) => Loadout) =>
    update(s => ({ loadout: next(s.loadout) }));

  const { tab, levels, loadout, spellName, thrallName, prayers, potions } = set;
  const { onTask, specs } = set;
  const setTab = (tab: Tab) => update({ tab });
  const setStyleId = (styleId: string) => update({ styleId });
  const setSpellName = (spellName: string) => update({ spellName });
  const setDartName = (dartName: string) => update({ dartName });
  const setPrayers = (prayers: string[]) => update({ prayers });
  const setPotions = (potions: string[]) => update({ potions });
  const setOnTask = (onTask: boolean) => update({ onTask });
  const setSpecs = (specs: SpecStep[]) => update({ specs });
  const toggleThrall = (name: string) =>
    update(s => ({ thrallName: s.thrallName === name ? '' : name }));

  const weapon = loadout.weapon;
  const itemOptions = useMemo(() => {
    const options =
      editing === 'dart'
        ? dartsIn(data.items).filter(d => weapon && canLoad(weapon, d))
        : pickerItems(data.items).filter(i => i.slot === editing);
    // La versión solo se muestra si hay otra con el mismo nombre
    const names = options.map(i => i.name);
    return options.map(i => ({
      key: String(i.id),
      label:
        names.indexOf(i.name) === names.lastIndexOf(i.name)
          ? i.name
          : fullName(i),
      image: i.image,
    }));
  }, [data, editing, weapon]);

  const { styles, style, kind, dart, spell, thrall, ammoWarning } = resolveSet(
    set,
    data
  );
  const drained = monster && drainMonster(monster, specs);
  const taskRequired = !!monster && SLAYER_BOSSES.has(monster.name);
  const taskOn = onTask || taskRequired;
  const blowpipe = isBlowpipe(weapon);
  const spellListOpen = style.stance === 'Spell' && pickingSpell;
  const prefix = `set-${set.id}`;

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
    <section style={panel}>
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          gap: 8,
        }}
      >
        <h2 style={{ ...heading, whiteSpace: 'nowrap' }}>{title}</h2>
        <label
          title={
            taskRequired
              ? 'This boss can only be fought on a slayer task'
              : 'On slayer task'
          }
          className={`flex ${taskRequired ? 'cursor-not-allowed' : 'cursor-pointer'} items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-semibold ${
            taskOn
              ? 'border-amber-500 bg-amber-500/15 text-amber-400'
              : 'border-zinc-600 text-zinc-400 hover:bg-zinc-800'
          }`}
          style={{ marginRight: 'auto' }}
        >
          <input
            type="checkbox"
            checked={taskOn}
            disabled={taskRequired}
            onChange={e => setOnTask(e.target.checked)}
            className="accent-amber-500"
          />
          <img
            src={wikiImage('Slayer icon.png')}
            alt=""
            style={{ width: 16, height: 16, objectFit: 'contain' }}
          />
          Slayer task
        </label>
        <ExportSetup
          name={exportName}
          loadout={loadout}
          inventory={set.inventory}
        />
        {canImport && (
          <ImportSetup
            items={data.items}
            onImport={(loadout, inventory) =>
              update({ loadout, inventory, tab: 'equipment' })
            }
          />
        )}
        {onClone && (
          <IconButton
            label="Clone set"
            path={COPY_ICON}
            onClick={onClone}
            className="hover:text-white"
          />
        )}
        {onRemove && (
          <IconButton
            label="Remove set"
            path={TRASH_ICON}
            onClick={onRemove}
            className="hover:text-red-400"
          />
        )}
      </div>
      <div
        style={{
          display: 'grid',
          gap: 24,
          // Recorta la línea divisoria del inventario que no corresponde
          overflow: 'hidden',
          gridTemplateColumns:
            'repeat(auto-fit, minmax(min(100%, 320px), 1fr))',
        }}
      >
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 12,
            minWidth: 0,
          }}
        >
          <div
            role="tablist"
            style={{
              display: 'grid',
              gap: 4,
              gridTemplateColumns: `repeat(${TABS.length}, 1fr)`,
            }}
          >
            {TABS.map(({ id, label, icon }) => (
              <button
                key={id}
                type="button"
                role="tab"
                title={label}
                aria-label={label}
                aria-selected={tab === id}
                aria-controls={`${prefix}-${id}`}
                onClick={() => setTab(id)}
                className="cursor-pointer hover:bg-zinc-700"
                style={{
                  ...tile,
                  background: tab === id ? '#3f3f46' : tile.background,
                  borderColor: tab === id ? '#f59e0b' : '#27272a',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  height: 44,
                }}
              >
                <img src={wikiImage(icon)} alt="" />
              </button>
            ))}
          </div>
          <h3 style={heading}>{TABS.find(t => t.id === tab)!.label}</h3>
          <TabPanel prefix={prefix} id="equipment" active={tab}>
            <div
              style={{
                display: 'grid',
                gap: 6,
                gridTemplateColumns: 'repeat(3, 64px)',
                justifyContent: 'center',
                // Si no cabe la casilla de dardos, el equipo se corre a la derecha
                paddingLeft: blowpipe ? 'max(0px, calc(344px - 100%))' : 0,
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
                  editing === 'dart'
                    ? 'Search darts'
                    : `Search ${editing} items`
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
          </TabPanel>
          <TabPanel prefix={prefix} id="player" active={tab}>
            <LevelLoader
              rsn={set.rsn}
              onRsn={setRsn}
              autoLoad={autoLoad}
              onLoad={setLevels}
            />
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
          </TabPanel>
          <TabPanel prefix={prefix} id="prayer" active={tab}>
            <BoostGrid
              items={PRAYER_ITEMS}
              active={prayers}
              kind={kind}
              onToggle={name => setPrayers(togglePrayer(prayers, name))}
            />
          </TabPanel>
          <TabPanel prefix={prefix} id="potions" active={tab}>
            <BoostGrid
              items={POTION_ITEMS}
              active={potions}
              kind={kind}
              onToggle={name => setPotions(togglePotion(potions, name))}
            />
          </TabPanel>
          <TabPanel prefix={prefix} id="style" active={tab}>
            <p
              className="text-xs text-zinc-500"
              style={{ textAlign: 'center' }}
            >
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
                  <span style={{ flex: 1, textAlign: 'left' }}>
                    {spellName}
                  </span>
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
          </TabPanel>
          <TabPanel prefix={prefix} id="specs" active={tab}>
            <SpecPanel
              items={data.items}
              steps={specs}
              onChange={setSpecs}
              monster={monster}
              drained={drained}
            />
          </TabPanel>
        </div>
        {children}
      </div>
    </section>
  );
}
