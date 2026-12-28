import type { AttackType } from './data';

export type Stance =
  | 'Accurate'
  | 'Aggressive'
  | 'Controlled'
  | 'Defensive'
  | 'Rapid'
  | 'Longrange'
  | 'Spell';

export interface CombatStyle {
  name: string;
  type: AttackType;
  stance: Stance;
  // Solo si el estilo cambia la velocidad del arma
  speed?: number;
}

export interface WeaponStyle extends CombatStyle {
  icon: string;
}

const style = (
  name: string,
  type: AttackType,
  stance: Stance
): CombatStyle => ({ name, type, stance });

const ranged = (a: string, b: string, c: string) => [
  style(a, 'ranged', 'Accurate'),
  style(b, 'ranged', 'Rapid'),
  style(c, 'ranged', 'Longrange'),
];

const sword = [
  style('Chop', 'slash', 'Accurate'),
  style('Slash', 'slash', 'Aggressive'),
  style('Lunge', 'stab', 'Controlled'),
  style('Block', 'slash', 'Defensive'),
];

const spear = [
  style('Lunge', 'stab', 'Controlled'),
  style('Swipe', 'slash', 'Controlled'),
  style('Pound', 'crush', 'Controlled'),
  style('Block', 'stab', 'Defensive'),
];

const MELEE: Record<string, CombatStyle[]> = {
  Unarmed: [
    style('Punch', 'crush', 'Accurate'),
    style('Kick', 'crush', 'Aggressive'),
    style('Block', 'crush', 'Defensive'),
  ],
  Whip: [
    style('Flick', 'slash', 'Accurate'),
    style('Lash', 'slash', 'Controlled'),
    style('Deflect', 'slash', 'Defensive'),
  ],
  'Slash Sword': sword,
  Claw: sword,
  'Stab Sword': [
    style('Stab', 'stab', 'Accurate'),
    style('Lunge', 'stab', 'Aggressive'),
    style('Slash', 'slash', 'Aggressive'),
    style('Block', 'stab', 'Defensive'),
  ],
  '2h Sword': [
    style('Chop', 'slash', 'Accurate'),
    style('Slash', 'slash', 'Aggressive'),
    style('Smash', 'crush', 'Aggressive'),
    style('Block', 'slash', 'Defensive'),
  ],
  Axe: [
    style('Chop', 'slash', 'Accurate'),
    style('Hack', 'slash', 'Aggressive'),
    style('Smash', 'crush', 'Aggressive'),
    style('Block', 'slash', 'Defensive'),
  ],
  Blunt: [
    style('Pound', 'crush', 'Accurate'),
    style('Pummel', 'crush', 'Aggressive'),
    style('Block', 'crush', 'Defensive'),
  ],
  Pickaxe: [
    style('Spike', 'stab', 'Accurate'),
    style('Impale', 'stab', 'Aggressive'),
    style('Smash', 'crush', 'Aggressive'),
    style('Block', 'stab', 'Defensive'),
  ],
  Spear: spear,
  Banner: spear,
  Polearm: [
    style('Jab', 'stab', 'Controlled'),
    style('Swipe', 'slash', 'Aggressive'),
    style('Fend', 'stab', 'Defensive'),
  ],
  Scythe: [
    style('Reap', 'slash', 'Accurate'),
    style('Chop', 'slash', 'Aggressive'),
    style('Jab', 'crush', 'Aggressive'),
    style('Block', 'slash', 'Defensive'),
  ],
  Spiked: [
    style('Pound', 'crush', 'Accurate'),
    style('Pummel', 'crush', 'Aggressive'),
    style('Spike', 'stab', 'Controlled'),
    style('Block', 'crush', 'Defensive'),
  ],
  Bludgeon: [
    style('Pound', 'crush', 'Aggressive'),
    style('Pummel', 'crush', 'Aggressive'),
    style('Smash', 'crush', 'Aggressive'),
  ],
  Flail: [
    style('Chop', 'slash', 'Accurate'),
    style('Slash', 'slash', 'Aggressive'),
    style('Block', 'slash', 'Defensive'),
  ],
  'Multi-Melee': [
    style('Poke', 'stab', 'Accurate'),
    style('Slash', 'slash', 'Aggressive'),
    style('Pound', 'crush', 'Aggressive'),
    style('Block', 'slash', 'Defensive'),
  ],
  'Extending Chain Mace': [
    style('Thrust', 'crush', 'Accurate'),
    style('Thrust', 'crush', 'Aggressive'),
    { ...style('Smash', 'crush', 'Aggressive'), speed: 3 },
  ],
  Bulwark: [style('Pummel', 'crush', 'Accurate')],
  Partisan: [
    style('Stab', 'stab', 'Accurate'),
    style('Lunge', 'stab', 'Aggressive'),
    style('Pound', 'crush', 'Aggressive'),
    style('Block', 'stab', 'Defensive'),
  ],
  Polestaff: [
    style('Bash', 'crush', 'Accurate'),
    style('Pound', 'crush', 'Aggressive'),
    style('Block', 'crush', 'Defensive'),
  ],
  Staff: [
    style('Bash', 'crush', 'Accurate'),
    style('Pound', 'crush', 'Aggressive'),
    style('Focus', 'crush', 'Defensive'),
  ],
  'Bladed Staff': [
    style('Jab', 'stab', 'Accurate'),
    style('Swipe', 'slash', 'Aggressive'),
    style('Fend', 'crush', 'Defensive'),
  ],
};

// Íconos de la pestaña de combate del juego
const withIcon = (category: string, s: CombatStyle): WeaponStyle => {
  // La maza extensible repite nombres: el ícono distingue la postura
  const stance = category === 'Extending Chain Mace' ? `, ${s.stance}` : '';
  const file = `${category}, ${s.name}${stance}`.toLowerCase();
  return { ...s, icon: `CombatStyles (${file}).png` };
};

export function stylesFor(category = 'Unarmed'): WeaponStyle[] {
  const icons = (name: string, styles: CombatStyle[]) =>
    styles.map(s => withIcon(name, s));
  // Bastones con hechizo propio
  if (category.startsWith('Powered')) {
    return icons(category, [
      style('Accurate', 'magic', 'Accurate'),
      style('Longrange', 'magic', 'Longrange'),
    ]);
  }
  if (category === 'Bow' || category === 'Crossbow' || category === 'Thrown') {
    return icons(category, ranged('Accurate', 'Rapid', 'Longrange'));
  }
  if (category === 'Chinchompas') {
    return icons(category, ranged('Short fuse', 'Medium fuse', 'Long fuse'));
  }
  const known = category in MELEE ? category : 'Unarmed';
  const spell = category === 'Bladed Staff' ? category : 'Staff';
  return [
    ...icons(known, MELEE[known]),
    withIcon(spell, style('Spell', 'magic', 'Spell')),
  ];
}
