// Ataques especiales que bajan stats del monstruo (según el wiki)
import type { Monster } from './data';

export interface Spec {
  // Nombre del arma en los datos del wiki
  name: string;
  // hits: basta con acertar; damage: depende del daño; once: no se acumula
  input: 'hits' | 'damage' | 'once';
  effect: string;
}

export const SPECS: Spec[] = [
  {
    name: 'Dragon warhammer',
    input: 'hits',
    effect: '-30% Defence per hit',
  },
  { name: 'Elder maul', input: 'hits', effect: '-35% Defence per hit' },
  {
    name: 'Tonalztics of Ralos',
    input: 'hits',
    effect:
      'Defence -1/8 of Magic per hit (a charged spec can land 2 of these)',
  },
  {
    name: 'Bandos godsword',
    input: 'damage',
    effect: 'Drains by damage: Defence, Strength, Attack, Magic, Ranged',
  },
  {
    name: 'Arclight',
    input: 'hits',
    effect: '-5% Attack, Strength, Defence (10% on demons)',
  },
  {
    name: 'Emberlight',
    input: 'hits',
    effect: '-5% Attack, Strength, Defence (15% on demons)',
  },
  {
    name: 'Darklight',
    input: 'hits',
    effect: '-5% Attack, Strength, Defence (10% on demons)',
  },
  {
    name: 'Accursed sceptre',
    input: 'once',
    effect: '-15% Defence and Magic (does not stack)',
  },
  {
    name: 'Barrelchest anchor',
    input: 'damage',
    effect: 'Drains 10% of damage: Defence, Attack, Ranged, Magic',
  },
  {
    name: 'Bone dagger',
    input: 'damage',
    effect: 'Defence by damage, only before any other drain',
  },
  {
    name: 'Dorgeshuun crossbow',
    input: 'damage',
    effect: 'Defence by damage, only before any other drain',
  },
  { name: 'Seercull', input: 'damage', effect: 'Magic by damage' },
  { name: 'Eye of Ayak', input: 'damage', effect: 'Magic Defence by damage' },
];

// Specs seguidos de un arma; la lista va en el orden en que se usan
export interface SpecStep {
  id: number;
  name: string;
  hits: number;
  damage: number;
}

// Bosses que no bajan de cierta defensa (por id de NPC)
const FLOORS: [number[], number][] = [
  [[8387, 8388, 10864, 10865, 10867, 10868], 100], // Sotetseg
  [[377, 378, 9416, 9460, 11153, 11154, 11155], 120], // The Nightmare
  [[9417, 9418, 9419, 9420, 9421, 9422, 9423, 9424], 120],
  [[9425, 9426, 9427, 9428, 9429, 9430, 9431, 9432, 9433], 120],
  [[11789, 11790, 11791, 11792, 11793, 11794, 11795, 11796], 70], // Akkha
  [[11778, 11779, 11780], 60], // Ba-Ba
  [[11719, 11721], 60], // Kephri
  [[11730, 11732, 11733], 50], // Zebak
  [[11761, 11762, 11763, 11764], 120], // Wardens P3
  [[11750, 11751, 11752], 60], // Obelisk
  [[11278, 11279, 11280, 11281, 11282], 250], // Nex
  [[13668], 90], // Araxxor
  [[14009, 14010, 14011, 14012, 14013, 14014, 14015, 14017], 120], // Hueycoatl
  [[14176], 145], // Yama
  [[16677], 150], // Ocellus fase 3
];
// Estos no bajan del 60% de su defensa
const SIXTY_PERCENT = [16640, 16652, 16659, 16660, 16667, 16673, 16674, 16684];

function defenceFloor({ id, name, skills }: Monster) {
  // A Verzik y Vardorvis no se les puede bajar la defensa
  if (/^(Verzik Vitur|Vardorvis)$/.test(name)) return skills.def;
  if (SIXTY_PERCENT.includes(id)) return Math.floor((skills.def * 6) / 10);
  return FLOORS.find(([ids]) => ids.includes(id))?.[1] ?? 0;
}

type Skill = 'atk' | 'str' | 'def' | 'magic' | 'ranged';

// Aplica un spec sobre lo que dejaron los anteriores
function applySpec(
  base: Monster,
  current: Monster,
  { name, damage }: SpecStep
): Monster {
  const skills = { ...current.skills };
  let magicDefence = current.defensive.magic;
  const floor = defenceFloor(base);
  const lower = (skill: Skill, amount: number) => {
    const min = skill === 'def' ? Math.min(floor, skills.def) : 0;
    skills[skill] = Math.max(min, skills[skill] - amount);
  };
  const percent = (skill: Skill, value: number) =>
    Math.floor((skills[skill] * value) / 100);
  // Solo pasa a la siguiente habilidad si la anterior llegó a 0
  const cascade = (amount: number, order: Skill[]) => {
    let left = amount;
    for (const skill of order) {
      if (left <= 0) return;
      const before = skills[skill];
      lower(skill, left);
      if (skills[skill] > 0) return;
      left -= before;
    }
  };
  // Resta un porcentaje del nivel original
  const weaken = (share: number) => {
    for (const skill of ['atk', 'str', 'def'] as const) {
      lower(skill, Math.floor((base.skills[skill] * share) / 100) + 1);
    }
  };
  const demon = base.attributes.includes('demon');

  switch (name) {
    case 'Dragon warhammer':
      lower('def', percent('def', 30));
      break;
    case 'Elder maul':
      lower('def', percent('def', 35));
      break;
    case 'Tonalztics of Ralos':
      lower('def', Math.floor(skills.magic / 8));
      break;
    case 'Accursed sceptre':
      // Como máximo deja el 85% del nivel original
      for (const skill of ['def', 'magic'] as const) {
        const limit = Math.floor((base.skills[skill] * 17) / 20);
        lower(skill, Math.max(0, skills[skill] - limit));
      }
      break;
    case 'Arclight':
    case 'Darklight':
      weaken(demon ? 10 : 5);
      break;
    case 'Emberlight':
      weaken(demon ? 15 : 5);
      break;
    case 'Bandos godsword':
      cascade(damage, ['def', 'str', 'atk', 'magic', 'ranged']);
      break;
    case 'Barrelchest anchor':
      cascade(Math.floor(damage / 10), ['def', 'atk', 'ranged', 'magic']);
      break;
    case 'Bone dagger':
    case 'Dorgeshuun crossbow':
      // No funcionan sobre una defensa ya reducida
      if (skills.def === base.skills.def) lower('def', damage);
      break;
    case 'Seercull':
      lower('magic', damage);
      break;
    case 'Eye of Ayak':
      if (magicDefence > 0) magicDefence = Math.max(0, magicDefence - damage);
      break;
  }

  return {
    ...current,
    skills,
    defensive: { ...current.defensive, magic: magicDefence },
  };
}

export const drainMonster = (monster: Monster, steps: SpecStep[]) =>
  steps.reduce((current, step) => {
    let next = current;
    for (let i = 0; i < step.hits; i++) {
      next = applySpec(monster, next, step);
    }
    return next;
  }, monster);
