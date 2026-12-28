// Qué munición dispara cada arma (según el wiki)
import type { Item } from './data';

// Gana la primera que calza
type Tiers = [RegExp, number][];

const tierOf = (tiers: Tiers, name: string, fallback: number) =>
  tiers.find(([pattern]) => pattern.test(name))?.[1] ?? fallback;

const BOWS: Tiers = [
  [/^(dark|twisted|3rd age|venator|echo venator|scorching) bow/i, 6],
  [/^nature's recurve/i, 6],
  [/^(magic |seercull|bone shortbow)/i, 5],
  [/^yew /i, 4],
  [/^maple /i, 3],
  [/^willow /i, 2],
  [/^(oak |signed oak)/i, 1],
];

// Incluye las versiones "seeking" y las de fuego
const ARROWS: Tiers = [
  [/(bronze|iron) (fire )?arrow/i, 0],
  [/steel (fire )?arrow/i, 1],
  [/mithril (fire )?arrow/i, 2],
  [/adamant (fire )?arrow/i, 3],
  [/rune (fire )?arrow|ice arrows/i, 4],
  [/broad arrows|amethyst (fire )?arrow/i, 5],
  [/dragon (fire )?arrow/i, 6],
];

const CROSSBOWS: Tiers = [
  [/^(dragon|armadyl|zaryte) .*crossbow|^king's barrage/i, 7],
  [/^rune crossbow/i, 6],
  [/^adamant crossbow/i, 5],
  [/^mithril crossbow/i, 4],
  [/^steel crossbow/i, 3],
  [/^iron crossbow/i, 2],
  [/^blurite crossbow/i, 1],
];

const BOLTS: Tiers = [
  [/dragon bolts/i, 7],
  [/^(runite|dragonstone|onyx) bolts|^amethyst broad bolts/i, 6],
  [/^(adamant|ruby|diamond|broad) bolts/i, 5],
  [/^(mithril|sapphire|emerald) bolts/i, 4],
  [/^(steel|topaz) bolts/i, 3],
  [/^(iron|pearl|silver) bolts/i, 2],
  [/^(blurite|jade) bolts/i, 1],
  [/^(bronze|opal|barbed) bolts/i, 0],
];

// Armas que solo aceptan lo suyo
const EXCLUSIVE: [RegExp, RegExp][] = [
  [/atlatl/i, /^atlatl dart/i],
  [/^silvthrill ballista/i, /^silvthrill javelin/i],
  [/ballista/i, /^(?!silvthrill).* javelin$/i],
  [/^karil's crossbow/i, /^bolt rack/i],
  [/^hunters' sunlight crossbow/i, /antler bolts/i],
  [/^hunters' crossbow/i, /kebbit bolts/i],
  [/^ascension crossbow/i, /ascension bolts/i],
  [/^dorgeshuun crossbow/i, /^(bone|bronze|blurite|iron|barbed) bolts/i],
  [/^comp ogre bow/i, /^ogre arrow| brutal$/i],
  [/^ogre bow/i, /^ogre arrow|^(bronze|iron|steel|black|mithril) brutal/i],
  [/^training shortbow/i, /^training arrows/i],
];

const DARTS = [
  'Bronze',
  'Iron',
  'Steel',
  'Black',
  'Mithril',
  'Adamant',
  'Rune',
  'Amethyst',
  'Dragon',
];

export const isBlowpipe = (weapon?: Item) =>
  /blowpipe/i.test(weapon?.name ?? '');

// Los arcos de cristal y similares generan sus propias flechas
export const usesAmmo = (weapon?: Item) =>
  !weapon ||
  !(
    weapon.category === 'Thrown' ||
    weapon.category === 'Chinchompas' ||
    /faerdhinen|^crystal bow|^corrupted bow|craw's bow|webweaver/i.test(
      weapon.name
    )
  );

export function canLoad(blowpipe: Item, dart: Item) {
  const limit = /^(camphor|ironwood)/i.test(blowpipe.name)
    ? 'Adamant'
    : /^rosewood/i.test(blowpipe.name)
      ? 'Rune'
      : 'Dragon';
  const tier = DARTS.indexOf(dart.name.split(' ')[0]);
  return tier >= 0 && tier <= DARTS.indexOf(limit);
}

function canFire(weapon: Item, ammo: Item) {
  const exclusive = EXCLUSIVE.find(([name]) => name.test(weapon.name));
  if (exclusive) return exclusive[1].test(ammo.name);
  const bow = weapon.category === 'Bow';
  const tier = tierOf(bow ? ARROWS : BOLTS, ammo.name, Infinity);
  return tier <= tierOf(bow ? BOWS : CROSSBOWS, weapon.name, 0);
}

// Por qué no se puede disparar, o null si está todo bien
export function ammoProblem(
  weapon: Item | undefined,
  ammo: Item | undefined,
  dart: Item | null
) {
  if (!weapon) return null;
  if (isBlowpipe(weapon)) {
    if (!dart) return `No darts loaded in your ${weapon.name}.`;
    return canLoad(weapon, dart)
      ? null
      : `${weapon.name} can't fire ${dart.name}.`;
  }
  const shoots = weapon.category === 'Bow' || weapon.category === 'Crossbow';
  if (!shoots || !usesAmmo(weapon)) return null;
  // Las bendiciones van en la casilla de munición pero no se disparan
  if (!ammo || /blessing/i.test(ammo.name)) {
    return `No ammo equipped for your ${weapon.name}.`;
  }
  return canFire(weapon, ammo)
    ? null
    : `${weapon.name} can't fire ${ammo.name}.`;
}
