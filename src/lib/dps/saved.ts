// Lo que se guarda de la calculadora: monstruo y sets, sin los datos del wiki
import type { Levels, Loadout } from './calc';
import type { GameData, Monster, Slot } from './data';
import { cleanInventory, type Inventory } from './inventory';
import { evaluateSet, FIRST_SET, type SetState } from './sets';
import { SPECS, type SpecStep } from './specs';
import type { Tile } from './tiles';

export const MAX_SETS = 3;

export interface SavedSet {
  levels: Levels;
  items: Partial<Record<Slot, number>>;
  styleId: string;
  spellName: string;
  thrallName: string;
  dartName: string;
  prayers: string[];
  potions: string[];
  onTask: boolean;
  specs: SpecStep[];
  inventory?: Inventory;
}

export interface SetupData {
  monster: { id: number; version: string; name: string } | null;
  sets: SavedSet[];
  tiles?: Tile[];
}

export function packSetup(
  sets: SetState[],
  monster: Monster | null
): SetupData {
  return {
    monster: monster && {
      id: monster.id,
      version: monster.version,
      name: monster.name,
    },
    sets: sets.map(set => ({
      levels: set.levels,
      items: Object.fromEntries(
        Object.entries(set.loadout).map(([slot, item]) => [slot, item.id])
      ),
      styleId: set.styleId,
      spellName: set.spellName,
      thrallName: set.thrallName,
      dartName: set.dartName,
      prayers: set.prayers,
      potions: set.potions,
      onTask: set.onTask,
      specs: set.specs,
      inventory: set.inventory,
    })),
  };
}

// Lo guardado puede venir de otro usuario: se revisa antes de usarlo
const text = (value: unknown, fallback = '') =>
  typeof value === 'string' ? value : fallback;
const texts = (value: unknown) =>
  Array.isArray(value)
    ? value.filter((v): v is string => typeof v === 'string')
    : [];
const whole = (value: unknown, min: number, max: number, fallback: number) =>
  typeof value === 'number' && Number.isFinite(value)
    ? Math.min(max, Math.max(min, Math.floor(value)))
    : fallback;

export function unpackSetup(data: SetupData, game: GameData) {
  const items = new Map(game.items.map(item => [item.id, item]));
  const saved = Array.isArray(data?.sets) ? data.sets.slice(0, MAX_SETS) : [];

  const sets: SetState[] = saved.map((set, index) => {
    const loadout: Loadout = {};
    for (const [slot, id] of Object.entries(set?.items ?? {})) {
      const item = items.get(id as number);
      if (item?.slot === slot) loadout[item.slot] = item;
    }
    const level = (skill: keyof Levels) =>
      whole(set?.levels?.[skill], 1, 99, 99);
    const specs = (Array.isArray(set?.specs) ? set.specs : [])
      .filter(step => SPECS.some(s => s.name === step?.name))
      .slice(0, 20)
      .map((step, i) => ({
        id: i + 1,
        name: step.name,
        hits: whole(step.hits, 0, 20, 1),
        damage: whole(step.damage, 0, 999, 0),
      }));
    return {
      ...FIRST_SET,
      id: index + 1,
      levels: {
        attack: level('attack'),
        strength: level('strength'),
        ranged: level('ranged'),
        magic: level('magic'),
      },
      loadout,
      styleId: text(set?.styleId),
      spellName: text(set?.spellName, FIRST_SET.spellName),
      thrallName: text(set?.thrallName),
      dartName: text(set?.dartName),
      prayers: texts(set?.prayers),
      potions: texts(set?.potions),
      onTask: set?.onTask === true,
      specs,
      inventory: cleanInventory(set?.inventory),
    };
  });

  const monsterIndex = game.monsters.findIndex(
    m => m.id === data?.monster?.id && m.version === data.monster.version
  );
  return {
    sets: sets.length ? sets : [FIRST_SET],
    monsterKey: monsterIndex < 0 ? '' : String(monsterIndex),
  };
}

// DPS de cada set con todos los niveles en 99; null si no hay monstruo
export function setupDps(data: SetupData, game: GameData) {
  const { sets, monsterKey } = unpackSetup(data, game);
  if (!monsterKey) return null;
  const monster = game.monsters[Number(monsterKey)];
  return sets.map(
    set =>
      evaluateSet({ ...set, levels: FIRST_SET.levels }, monster, game).result
        .dps
  );
}
