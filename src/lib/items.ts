// Quita de los buscadores las variantes repetidas; los datos no se tocan
import type { Item } from './dps/data';

// Sufijos de colores, estados, modos de juego y venenos
const VARIANTS = new Set(
  [
    // Crystal
    'Amlodd,Cadarn,Crwys,Hefin,Iorwerth,Ithell,Trahaearn',
    // Graceful
    'Adventurer,Agility Arena,Arceuus,Fremennik,Hallowed,Hosidius,Kourend',
    'Lovakengj,Piscarilius,Shayzien,Trailblazer,Varlamore',
    'empty,uncharged,inactive,broken,locked,l,equipped,or,p,p+,p++',
    'Last Man Standing,deadman,Deadman,nz,bh,cr,beta,historical,discontinued',
    'Barbarian Assault,Soul Wars,The Gauntlet,Player-owned house,cookout',
    "unobtainable item,Pete Kayer's Challenges",
  ].flatMap(group => group.split(','))
);

export function baseName(name: string) {
  // Los slayer helmet de colores son el mismo casco
  const plain = name.replace(/^\w+ slayer helmet/, 'Slayer helmet');
  const match = plain.match(/^(.*?) ?\(([^()]*)\)$/);
  return match && VARIANTS.has(match[2]) ? match[1] : plain;
}

interface Row {
  name: string;
  icon_url: string | null;
}

// El ícono que se llama igual que el ítem es el de la versión normal
const hasOwnIcon = ({ name, icon_url }: Row) =>
  !!icon_url &&
  decodeURIComponent(icon_url).endsWith(`/${name.replaceAll(' ', '_')}.png`);

// Pociones y joyas sin espacio antes del número: "Ring of dueling(8)"
const DOSE = /^(.*[^ ])\((\d+)\)$/;
// Cargas y desgaste: "Black mask (10)", "Ahrim's hood 50"
const CHARGE = /^(.*?)(?: ?\(\d+\)| (?:100|75|50|25|0))$/;

export function uniqueItems<T extends Row>(rows: T[]) {
  const byName = new Map<string, T>();
  for (const row of rows) {
    const current = byName.get(row.name);
    if (!current || (!hasOwnIcon(current) && hasOwnIcon(row))) {
      byName.set(row.name, row);
    }
  }

  const doses = new Map<string, number>();
  for (const name of byName.keys()) {
    const [, base, dose] = name.match(DOSE) ?? [];
    if (base) doses.set(base, Math.max(doses.get(base) ?? 0, Number(dose)));
  }

  // Una variante solo se oculta si queda otro ítem que la represente
  return [...byName.values()].filter(({ name }) => {
    const base = baseName(name);
    if (base !== name && byName.has(base)) return false;
    const charged = name.match(CHARGE);
    if (charged && byName.has(charged[1])) return false;
    const [, potion, dose] = name.match(DOSE) ?? [];
    return !potion || Number(dose) === doses.get(potion);
  });
}

const SPENT = ['Inactive', 'Uncharged', 'Empty'];
const USUAL = ['', 'Unpoisoned', 'Charged', 'Active', 'Normal', 'Full', 'New'];

// Para la calculadora: iguales son los de mismo nombre, casilla y stats
export function pickerItems(items: Item[]) {
  const id = (item: Item) => `${baseName(item.name)}|${item.slot}`;
  const usable = new Set(items.filter(i => !SPENT.includes(i.version)).map(id));
  const rank = (item: Item) =>
    (item.name === baseName(item.name) ? 0 : 2) +
    (USUAL.includes(item.version) ? 0 : 1);

  const kept = new Map<string, Item>();
  for (const item of [...items].sort(
    (a, b) => rank(a) - rank(b) || a.id - b.id
  )) {
    if (SPENT.includes(item.version) && usable.has(id(item))) continue;
    const key = JSON.stringify([
      id(item),
      item.speed,
      item.category,
      item.isTwoHanded,
      item.bonuses,
      item.offensive,
    ]);
    if (!kept.has(key)) kept.set(key, item);
  }

  const chosen = new Set(kept.values());
  return items.filter(item => chosen.has(item));
}
