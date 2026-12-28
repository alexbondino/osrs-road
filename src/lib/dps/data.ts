// Datos públicos de la calculadora de DPS del OSRS Wiki
const BASE =
  'https://raw.githubusercontent.com/weirdgloop/osrs-dps-calc/main/cdn/json';

export type AttackType = 'stab' | 'slash' | 'crush' | 'ranged' | 'magic';

export type Slot =
  | 'head'
  | 'cape'
  | 'neck'
  | 'ammo'
  | 'weapon'
  | 'body'
  | 'shield'
  | 'legs'
  | 'hands'
  | 'feet'
  | 'ring';

export interface Item {
  id: number;
  name: string;
  version: string;
  slot: Slot;
  image: string;
  speed: number;
  category: string;
  isTwoHanded: boolean;
  bonuses: { str: number; ranged_str: number; magic_str: number };
  offensive: Record<AttackType, number>;
}

export interface Monster {
  id: number;
  name: string;
  version: string;
  image: string;
  level: number;
  size: number;
  skills: {
    atk: number;
    def: number;
    hp: number;
    magic: number;
    ranged: number;
    str: number;
  };
  offensive: { magic: number };
  defensive: {
    stab: number;
    slash: number;
    crush: number;
    magic: number;
    light: number;
    standard: number;
    heavy: number;
  };
  attributes: string[];
  is_slayer_monster: boolean;
  weakness: { element: string; severity: number } | null;
}

export interface Spell {
  name: string;
  image: string;
  max_hit: number;
  element: string | null;
  spellbook: 'standard' | 'ancient' | 'arceuus';
}

export interface GameData {
  items: Item[];
  monsters: Monster[];
  spells: Spell[];
}

export const wikiImage = (file: string) =>
  `https://oldschool.runescape.wiki/images/${encodeURIComponent(file.replaceAll(' ', '_'))}`;

export const fullName = (thing: { name: string; version: string }) =>
  thing.version ? `${thing.name} (${thing.version})` : thing.name;

// Variantes que no sirven para calcular
const HIDDEN_VERSIONS = ['Broken', 'Locked', "Emir's Arena", 'Soul Wars'];

async function json<T>(file: string): Promise<T> {
  const res = await fetch(`${BASE}/${file}.json`);
  if (!res.ok) throw new Error(`${file}: ${res.status}`);
  return res.json();
}

let cache: Promise<GameData> | null = null;

export function loadGameData() {
  cache ??= Promise.all([
    json<Item[]>('equipment'),
    json<Monster[]>('monsters'),
    json<Spell[]>('spells'),
  ])
    .then(([items, monsters, spells]) => ({
      // Las salamandras tienen estilos propios que aún no se calculan
      items: items.filter(
        i =>
          !HIDDEN_VERSIONS.includes(i.version) &&
          i.category !== 'Salamander' &&
          // Los dardos se cargan en su propia casilla
          !(i.version === 'Empty' && /blowpipe/i.test(i.name))
      ),
      monsters,
      spells: spells.filter(s => s.max_hit > 0 || s.name === 'Magic Dart'),
    }))
    .catch(error => {
      cache = null;
      throw error;
    });
  return cache;
}
