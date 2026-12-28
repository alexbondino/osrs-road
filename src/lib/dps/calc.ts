// Fórmulas de combate de OSRS (mismo orden de redondeos que el wiki)
import type { Item, Monster, Slot, Spell } from './data';
import type { CombatStyle } from './styles';

export type Loadout = Partial<Record<Slot, Item>>;

export interface Levels {
  attack: number;
  strength: number;
  ranged: number;
  magic: number;
}

export type CombatKind = 'melee' | 'ranged' | 'magic';

export interface Prayer {
  name: string;
  kind: CombatKind;
  accuracy?: number;
  strength?: number;
  damage?: number;
}

const melee = (name: string, accuracy?: number, strength?: number): Prayer => ({
  name,
  kind: 'melee',
  accuracy,
  strength,
});
const ranged = (name: string, accuracy: number, strength = accuracy) => ({
  name,
  kind: 'ranged' as const,
  accuracy,
  strength,
});
const magic = (name: string, accuracy: number, damage?: number) => ({
  name,
  kind: 'magic' as const,
  accuracy,
  damage,
});

// De menor a mayor nivel; porcentajes (damage en décimas de porcentaje)
export const PRAYERS: Prayer[] = [
  melee('Burst of Strength', undefined, 105),
  melee('Clarity of Thought', 105),
  ranged('Sharp Eye', 105),
  magic('Mystic Will', 105),
  melee('Superhuman Strength', undefined, 110),
  melee('Improved Reflexes', 110),
  ranged('Hawk Eye', 110),
  magic('Mystic Lore', 110, 10),
  melee('Ultimate Strength', undefined, 115),
  melee('Incredible Reflexes', 115),
  ranged('Eagle Eye', 115),
  ranged('Deadeye', 118),
  magic('Mystic Might', 115, 20),
  magic('Mystic Vigour', 118, 30),
  melee('Chivalry', 115, 118),
  melee('Piety', 120, 123),
  ranged('Rigour', 120, 123),
  magic('Augury', 125, 40),
  melee('Zeal', 125, 128),
];

// Como en el juego: al activar un rezo se apagan los que chocan con él
export function togglePrayer(active: string[], name: string) {
  if (active.includes(name)) return active.filter(other => other !== name);
  const next = PRAYERS.find(p => p.name === name)!;
  const compatible = PRAYERS.filter(
    p =>
      active.includes(p.name) &&
      p.kind === next.kind &&
      !(p.accuracy && next.accuracy) &&
      !(p.strength && next.strength)
  );
  return [...compatible.map(p => p.name), name];
}

// [porcentaje, suma fija] sobre el nivel
export const POTIONS = {
  melee: {
    None: [0, 0],
    'Super combat': [15, 5],
    'Overload (+)': [16, 6],
  },
  ranged: {
    None: [0, 0],
    'Ranging potion': [10, 4],
    'Overload (+)': [16, 6],
  },
  magic: {
    None: [0, 0],
    'Imbued heart': [10, 1],
    'Saturated heart': [10, 4],
    'Overload (+)': [16, 6],
  },
};

export const kindOf = (style: CombatStyle): CombatKind =>
  style.type === 'ranged' || style.type === 'magic' ? style.type : 'melee';

export interface Input {
  levels: Levels;
  loadout: Loadout;
  style: CombatStyle;
  spell: Spell | null;
  dart: Item | null;
  prayers: string[];
  potion: string;
  onTask: boolean;
  monster: Monster;
}

export interface Result {
  // Un número por golpe (la guadaña pega varias veces)
  maxHits: number[];
  accuracy: number;
  dps: number;
  timeToKill: number | null;
  speed: number;
  attackRoll: number;
  defenceRoll: number;
}

const scale = (value: number, num: number, den: number) =>
  Math.floor((value * num) / den);

export const usesAmmo = (weapon?: Item) =>
  !weapon ||
  !(
    weapon.category === 'Thrown' ||
    weapon.category === 'Chinchompas' ||
    /faerdhinen|crystal bow|craw's bow|webweaver/i.test(weapon.name)
  );

export const isBlowpipe = (weapon?: Item) => /blowpipe/i.test(weapon?.name ?? '');

function hitChance(attack: number, defence: number) {
  return attack > defence
    ? 1 - (defence + 2) / (2 * (attack + 1))
    : attack / (2 * (defence + 1));
}

// Osmumten's fang: dos tiradas de precisión al apuñalar
function fangChance(attack: number, defence: number) {
  return attack > defence
    ? 1 - ((defence + 2) * (2 * defence + 3)) / (6 * (attack + 1) ** 2)
    : (attack * (4 * attack + 5)) / (6 * (attack + 1) * (defence + 1));
}

// Probabilidad de cada daño en un golpe; un acierto nunca hace 0
function hitDistribution(accuracy: number, min: number, max: number) {
  const dist = new Array<number>(Math.max(max, 1) + 1).fill(0);
  dist[0] = 1 - accuracy;
  for (let damage = min; damage <= max; damage++) {
    dist[Math.max(damage, 1)] += accuracy / (max - min + 1);
  }
  return dist;
}

function combine(a: number[], b: number[]) {
  const out = new Array<number>(a.length + b.length - 1).fill(0);
  a.forEach((p, i) => b.forEach((q, j) => (out[i + j] += p * q)));
  return out;
}

// Ataques promedio para matar, contando el daño que sobra
function attacksToKill(dist: number[], hp: number) {
  const expected = [0];
  for (let left = 1; left <= hp; left++) {
    let sum = 1;
    for (let d = 1; d < dist.length; d++) {
      sum += dist[d] * expected[Math.max(0, left - d)];
    }
    expected.push(sum / (1 - dist[0]));
  }
  return expected[hp];
}

function twistedBow(value: number, magic: number, accuracy: boolean) {
  const factor = accuracy ? 10 : 14;
  const base = accuracy ? 140 : 250;
  const t2 = Math.trunc((3 * magic - factor) / 100);
  const t3 = Math.trunc(
    (Math.trunc((3 * magic) / 10) - 10 * factor) ** 2 / 100
  );
  return scale(value, Math.max(0, Math.min(base, base + t2 - t3)), 100);
}

// Los hechizos elementales suben de daño con el nivel
function spellMaxHit(spell: Spell, spells: Spell[], level: number) {
  const tiers: Record<string, number[]> = {
    Strike: [13, 9, 5],
    Bolt: [35, 29, 23],
    Blast: [59, 53, 47],
    Wave: [75, 70, 65],
    Surge: [95, 90, 85],
  };
  const tier = spell.name.split(' ')[1];
  if (!spell.element || !tiers[tier]) return spell.max_hit;
  const [fire, earth, water] = tiers[tier];
  const element =
    level >= fire
      ? 'Fire'
      : level >= earth
        ? 'Earth'
        : level >= water
          ? 'Water'
          : 'Wind';
  return spells.find(s => s.name === `${element} ${tier}`)?.max_hit ?? 0;
}

function poweredStaffMaxHit(weapon: Item, magic: number) {
  const third = Math.floor(magic / 3);
  const table: [RegExp, number][] = [
    [/^Trident of the Seas/, third - 5],
    [/^Trident of the Swamp/, third - 2],
    [/sanguinesti staff/i, third],
    [/^Tumeken's shadow/, third + 1],
    [/^Thammaron's sceptre/, third - 8],
    [/^Accursed sceptre/, third - 6],
    [/^Eye of Ayak/, third - 6],
    [/^Warped sceptre/, Math.floor((8 * magic + 96) / 37)],
    [/\(basic\)$/, 23],
    [/\(attuned\)$/, 31],
    [/\(perfected\)$/, 39],
    [/^Starter staff/, 8],
  ];
  const match = table.find(([name]) => name.test(weapon.name));
  return match ? Math.max(1, match[1]) : 0;
}

export function calculate(input: Input, spells: Spell[]): Result {
  const { levels, loadout, style, monster } = input;
  const kind = kindOf(style);
  const weapon = loadout.weapon;
  const weaponName = weapon?.name ?? '';
  const worn = Object.values(loadout).map(item => item.name);
  const wears = (pattern: RegExp) => worn.some(name => pattern.test(name));
  const has = (attribute: string) => monster.attributes.includes(attribute);

  // Bonos del equipo; las flechas no cuentan si el arma no las usa
  const gear = Object.values(loadout).filter(
    item => item.slot !== 'ammo' || kind !== 'ranged' || usesAmmo(weapon)
  );
  if (input.dart && isBlowpipe(weapon)) gear.push(input.dart);
  const total = (get: (item: Item) => number) =>
    gear.reduce((sum, item) => sum + get(item), 0);
  let attackBonus = total(i => i.offensive[style.type]);

  const [percent, flat] = (
    POTIONS[kind] as Record<string, number[]>
  )[input.potion] ?? [0, 0];
  const boosted = (level: number) =>
    level + (percent ? Math.floor((level * percent) / 100) + flat : 0);

  const voidSet = (helm: string) =>
    wears(new RegExp(`^Void ${helm} helm`)) &&
    wears(/^(Elite void|Void knight) top/) &&
    wears(/^(Elite void|Void knight) robe/) &&
    wears(/^Void knight gloves/);
  const eliteVoid = wears(/^Elite void top/) && wears(/^Elite void robe/);

  // Salve y black mask no se acumulan
  const onTask = input.onTask && monster.is_slayer_monster;
  const imbuedMask =
    onTask && wears(/^Black mask \(i\)|slayer helmet \(i\)$|^V's helm/i);
  const mask = onTask && (imbuedMask || wears(/^Black mask$|slayer helmet$/i));
  const undead = has('undead');
  const salveEi = undead && wears(/^Salve amulet\(ei\)$/);
  const salveI = undead && wears(/^Salve amulet\(i\)$/);
  const salveE = undead && wears(/^Salve amulet \(e\)$/);
  const salve = undead && wears(/^Salve amulet$/);

  const praying = PRAYERS.filter(
    p => p.kind === kind && input.prayers.includes(p.name)
  );
  const prayerAccuracy = praying.find(p => p.accuracy)?.accuracy ?? 100;
  const prayerStrength = praying.find(p => p.strength)?.strength ?? 100;
  const prayerDamage = praying.find(p => p.damage)?.damage ?? 0;

  let attackRoll = 0;
  let max = 0;
  let min = 0;

  if (kind === 'melee') {
    const bonus = (stance: string) =>
      style.stance === stance ? 3 : style.stance === 'Controlled' ? 1 : 0;
    let attack =
      scale(boosted(levels.attack), prayerAccuracy, 100) +
      bonus('Accurate') +
      8;
    let strength =
      scale(boosted(levels.strength), prayerStrength, 100) +
      bonus('Aggressive') +
      8;
    if (voidSet('melee')) {
      attack = scale(attack, 11, 10);
      strength = scale(strength, 11, 10);
    }
    attackRoll = attack * (attackBonus + 64);
    max = Math.floor(
      (strength * (total(i => i.bonuses.str) + 64) + 320) / 640
    );

    const both = (num: number, den: number) => {
      attackRoll = scale(attackRoll, num, den);
      max = scale(max, num, den);
    };
    if (salveE || salveEi) both(6, 5);
    else if (salve || salveI) both(7, 6);
    else if (mask) both(7, 6);

    if (has('demon') && /^(Arclight|Emberlight)/.test(weaponName)) {
      attackRoll += scale(attackRoll, 70, 100);
      max += scale(max, 70, 100);
    }
    if (has('dragon') && weaponName === 'Dragon hunter lance') both(6, 5);
    if (has('kalphite') && /^Keris/.test(weaponName)) {
      max = scale(max, 133, 100);
      if (weaponName.endsWith('of breaching')) {
        attackRoll = scale(attackRoll, 133, 100);
      }
    }
    if (style.type === 'crush') {
      const pieces =
        (wears(/^Inquisitor's great helm/) ? 1 : 0) +
        (wears(/^Inquisitor's hauberk/) ? 2 : 0) +
        (wears(/^Inquisitor's plateskirt/) ? 2 : 0);
      if (pieces) both(200 + pieces, 200);
    }
    if (/^Osmumten's fang/.test(weaponName)) {
      min = scale(max, 3, 20);
      max -= min;
    }
  } else if (kind === 'ranged') {
    const level = boosted(levels.ranged);
    const stance = style.stance === 'Accurate' ? 3 : 0;
    let accuracy = scale(level, prayerAccuracy, 100) + stance + 8;
    let strength = scale(level, prayerStrength, 100) + stance + 8;
    if (voidSet('ranger')) {
      accuracy = scale(accuracy, 11, 10);
      strength = eliteVoid ? scale(strength, 9, 8) : scale(strength, 11, 10);
    }
    attackRoll = accuracy * (attackBonus + 64);
    max = Math.floor(
      (strength * (total(i => i.bonuses.ranged_str) + 64) + 320) / 640
    );

    // Las versiones del Gauntlet (basic, attuned, perfected) no tienen bono
    if (/faerdhinen|^Crystal bow( \(i\))?$/i.test(weaponName)) {
      const piece = (name: string) =>
        wears(new RegExp(`^Crystal ${name}(?! \\((basic|attuned|perfected))`));
      const pieces =
        (piece('helm') ? 1 : 0) +
        (piece('legs') ? 2 : 0) +
        (piece('body') ? 3 : 0);
      attackRoll = scale(attackRoll, 20 + pieces, 20);
      max = scale(max, 40 + pieces, 40);
    }

    const dragonbane =
      has('dragon') && weaponName.startsWith('Dragon hunter crossbow');
    if (salveEi) {
      attackRoll = scale(attackRoll, 6, 5);
      max = scale(max, 6, 5);
    } else if (salveI) {
      attackRoll = scale(attackRoll, 7, 6);
      max = scale(max, 7, 6);
    } else if (imbuedMask) {
      attackRoll = scale(attackRoll, 23, 20);
      // Con slayer helm el bono anti-dragón es aditivo
      max = scale(max, dragonbane ? 28 : 23, 20);
    }
    if (weaponName === 'Twisted bow') {
      const magic = Math.min(
        has('xerician') ? 350 : 250,
        Math.max(monster.skills.magic, monster.offensive.magic)
      );
      attackRoll = twistedBow(attackRoll, magic, true);
      max = twistedBow(max, magic, false);
    }
    if (dragonbane) {
      attackRoll = scale(attackRoll, 13, 10);
      if (salveEi || salveI || !imbuedMask) max = scale(max, 5, 4);
    }
  } else {
    const level = boosted(levels.magic);
    let accuracy =
      scale(level, prayerAccuracy, 100) +
      (style.stance === 'Accurate' ? 2 : 0) +
      9;
    const magicVoid = voidSet('mage');
    if (magicVoid) accuracy = scale(accuracy, 29, 20);

    let damageBonus =
      total(i => i.bonuses.magic_str) +
      prayerDamage +
      (magicVoid && eliteVoid ? 50 : 0);
    if (/^Tumeken's shadow/.test(weaponName)) {
      attackBonus *= 3;
      damageBonus =
        Math.min(1000, total(i => i.bonuses.magic_str) * 3) + prayerDamage;
    }

    attackRoll = accuracy * (attackBonus + 64);
    const baseRoll = attackRoll;
    let base = 0;
    const spell = style.stance === 'Spell' ? input.spell : null;
    if (spell) {
      base =
        spell.name === 'Magic Dart'
          ? 10 + Math.floor(level / 10)
          : spellMaxHit(spell, spells, levels.magic);
    } else if (style.stance !== 'Spell' && weapon) {
      base = poweredStaffMaxHit(weapon, level);
    }

    if (salveEi) damageBonus += 200;
    else if (salveI) damageBonus += 150;
    max = base + scale(base, damageBonus, 1000);

    if (salveEi) attackRoll = scale(attackRoll, 120, 100);
    else if (salveI) attackRoll = scale(attackRoll, 115, 100);
    else if (imbuedMask) {
      attackRoll = scale(attackRoll, 23, 20);
      max = scale(max, 23, 20);
    }
    if (has('dragon') && weaponName === 'Dragon hunter wand') {
      attackRoll = scale(attackRoll, 7, 4);
      max = scale(max, 7, 5);
    }
    if (spell?.element && spell.element === monster.weakness?.element) {
      attackRoll += scale(baseRoll, monster.weakness.severity, 100);
      max += scale(base, monster.weakness.severity, 100);
    }
  }

  const rangedDefence =
    weapon?.category === 'Thrown'
      ? monster.defensive.light
      : weapon?.category === 'Bow'
        ? monster.defensive.standard
        : monster.defensive.heavy;
  const defenceRoll =
    ((style.type === 'magic' ? monster.skills.magic : monster.skills.def) + 9) *
    ((style.type === 'ranged' ? rangedDefence : monster.defensive[style.type]) +
      64);

  const fang = /^Osmumten's fang/.test(weaponName) && style.type === 'stab';
  const accuracy = Math.min(
    1,
    Math.max(0, (fang ? fangChance : hitChance)(attackRoll, defenceRoll))
  );

  let speed = weapon?.speed || 4;
  if (style.stance === 'Rapid') speed -= 1;
  if (style.stance === 'Spell') {
    speed = /^Harmonised nightmare staff/i.test(weaponName) ? 4 : 5;
  }

  // La guadaña pega hasta 3 veces según el tamaño del monstruo
  const scythe = kind === 'melee' && /scythe of vitur/i.test(weaponName);
  const maxHits = scythe
    ? [max, max >> 1, max >> 2].slice(0, Math.min(monster.size, 3))
    : [max];

  const result = { maxHits, accuracy, speed, attackRoll, defenceRoll };
  if (max <= 0 || accuracy <= 0) {
    return { ...result, dps: 0, timeToKill: null };
  }

  const dist = maxHits
    .map(hit => hitDistribution(accuracy, min, hit))
    .reduce(combine);
  const average = dist.reduce((sum, p, damage) => sum + p * damage, 0);
  const seconds = speed * 0.6;

  return {
    ...result,
    dps: average / seconds,
    timeToKill: attacksToKill(dist, monster.skills.hp) * seconds,
  };
}
