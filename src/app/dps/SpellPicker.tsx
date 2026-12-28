/* eslint-disable @next/next/no-img-element */
import { useState } from 'react';
import { wikiImage, type Spell } from '@/lib/dps/data';

const BOOKS = ['standard', 'ancient', 'arceuus'] as const;

const tiers = (names: string[], kinds: string[]) =>
  kinds.flatMap(kind => names.map(name => `${name} ${kind}`));

// Orden del juego: en filas de cuatro, un elemento por columna
const ORDER = [
  ...tiers(
    ['Wind', 'Water', 'Earth', 'Fire'],
    ['Strike', 'Bolt', 'Blast', 'Wave', 'Surge']
  ),
  'Crumble Undead',
  'Iban Blast',
  'Magic Dart',
  'Snare',
  'Saradomin Strike',
  'Claws of Guthix',
  'Flames of Zamorak',
  'Entangle',
  ...tiers(
    ['Smoke', 'Shadow', 'Blood', 'Ice'],
    ['Rush', 'Burst', 'Blitz', 'Barrage']
  ),
  'Ghostly Grasp',
  'Skeletal Grasp',
  'Undead Grasp',
  'Inferior Demonbane',
  'Superior Demonbane',
  'Dark Demonbane',
];

// Los hechizos nuevos que no estén en la lista van al final
const position = (spell: Spell) => {
  const index = ORDER.indexOf(spell.name);
  return index < 0 ? ORDER.length : index;
};

const describe = (spell: Spell) =>
  spell.max_hit ? `${spell.name} · max ${spell.max_hit}` : spell.name;

export default function SpellPicker({
  spells,
  selected,
  onPick,
  children,
}: {
  spells: Spell[];
  selected: Spell | undefined;
  onPick: (name: string) => void;
  // Va bajo los hechizos de Arceuus
  children?: React.ReactNode;
}) {
  const [book, setBook] = useState<string>(selected?.spellbook ?? BOOKS[0]);
  const [hovered, setHovered] = useState<Spell | null>(null);
  const shown = hovered ?? selected;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      <div style={{ display: 'flex', justifyContent: 'center', gap: 4 }}>
        {BOOKS.map(name => (
          <button
            key={name}
            type="button"
            aria-pressed={book === name}
            onClick={() => setBook(name)}
            className="cursor-pointer text-xs"
            style={{
              textTransform: 'capitalize',
              padding: '4px 10px',
              borderRadius: 6,
              color: book === name ? '#fbbf24' : '#a1a1aa',
              background: book === name ? '#27272a' : 'transparent',
            }}
          >
            {name}
          </button>
        ))}
      </div>
      <div
        style={{
          display: 'grid',
          gap: 4,
          gridTemplateColumns: 'repeat(4, 40px)',
          justifyContent: 'center',
        }}
      >
        {spells
          .filter(spell => spell.spellbook === book)
          .sort((a, b) => position(a) - position(b))
          .map(spell => (
            <button
              key={spell.name}
              type="button"
              title={describe(spell)}
              aria-label={spell.name}
              aria-pressed={spell === selected}
              onClick={() => onPick(spell.name)}
              onMouseEnter={() => setHovered(spell)}
              onMouseLeave={() => setHovered(null)}
              className="cursor-pointer hover:bg-zinc-800"
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                width: 40,
                height: 40,
                borderRadius: 8,
                border: `1px solid ${spell === selected ? '#f59e0b' : 'transparent'}`,
              }}
            >
              <img
                src={wikiImage(spell.image)}
                alt=""
                style={{ width: 28, height: 28, objectFit: 'contain' }}
              />
            </button>
          ))}
      </div>
      <p className="text-xs text-zinc-500" style={{ textAlign: 'center' }}>
        {shown ? describe(shown) : 'Choose a spell'}
      </p>
      {book === 'arceuus' && children}
    </div>
  );
}
