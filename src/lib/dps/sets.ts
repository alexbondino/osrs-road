// Un set es todo lo que se puede configurar para comparar contra un monstruo
import { ammoProblem } from './ammo';
import { calculate, kindOf, THRALLS, type Levels, type Loadout } from './calc';
import type { GameData, Item, Monster } from './data';
import { cleanInventory, type Inventory } from './inventory';
import { SLAYER_BOSSES } from './slayer';
import { drainMonster, type SpecStep } from './specs';
import { stylesFor, type CombatStyle } from './styles';

export type Tab =
  'equipment' | 'player' | 'prayer' | 'potions' | 'style' | 'specs';

export interface SetState {
  id: number;
  tab: Tab;
  rsn: string;
  levels: Levels;
  loadout: Loadout;
  styleId: string;
  spellName: string;
  thrallName: string;
  dartName: string;
  prayers: string[];
  potions: string[];
  onTask: boolean;
  specs: SpecStep[];
  inventory: Inventory;
}

export type SetChange =
  Partial<SetState> | ((set: SetState) => Partial<SetState>);

export const FIRST_SET: SetState = {
  id: 1,
  tab: 'equipment',
  rsn: '',
  levels: { attack: 99, strength: 99, ranged: 99, magic: 99 },
  loadout: {},
  styleId: '',
  spellName: 'Fire Surge',
  thrallName: '',
  dartName: '',
  prayers: [],
  potions: [],
  onTask: false,
  specs: [],
  inventory: cleanInventory([]),
};

// Hay armas que repiten el nombre del estilo
export const styleKey = (s: CombatStyle) => `${s.name} ${s.stance}`;

export const dartsIn = (items: Item[]) =>
  items.filter(
    i =>
      i.slot === 'weapon' &&
      i.category === 'Thrown' &&
      / dart$/.test(i.name) &&
      ['', 'Unpoisoned'].includes(i.version)
  );

export function resolveSet(set: SetState, data: GameData) {
  const { weapon, ammo } = set.loadout;
  const styles = stylesFor(weapon?.category);
  const style = styles.find(s => styleKey(s) === set.styleId) ?? styles[0];
  const kind = kindOf(style);
  const dart = dartsIn(data.items).find(d => d.name === set.dartName) ?? null;
  return {
    styles,
    style,
    kind,
    dart,
    spell: data.spells.find(s => s.name === set.spellName),
    thrall: THRALLS.find(t => t.name === set.thrallName) ?? null,
    ammoWarning: kind === 'ranged' ? ammoProblem(weapon, ammo, dart) : null,
  };
}

export function evaluateSet(set: SetState, monster: Monster, data: GameData) {
  const { style, dart, spell, thrall, ammoWarning } = resolveSet(set, data);
  const drained = drainMonster(monster, set.specs);
  const result = calculate(
    {
      levels: set.levels,
      loadout: set.loadout,
      style,
      spell: spell ?? null,
      dart,
      prayers: set.prayers,
      potions: set.potions,
      onTask: set.onTask || SLAYER_BOSSES.has(monster.name),
      thrall,
      monster: drained,
    },
    data.spells
  );
  return { drained, result, ammoWarning };
}

export type Evaluation = ReturnType<typeof evaluateSet>;
