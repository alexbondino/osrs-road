/* eslint-disable @next/next/no-img-element */
import { wikiImage } from '@/lib/dps/data';
import type { WeaponStyle } from '@/lib/dps/styles';

const capitalize = (text: string) => text[0].toUpperCase() + text.slice(1);

const detail = ({ type, stance }: WeaponStyle) =>
  stance === 'Spell' ? 'Magic' : `${capitalize(type)} · ${stance}`;

// Como la pestaña de combate del juego: dos columnas, ícono sobre el nombre
export default function StyleGrid({
  styles,
  active,
  onSelect,
}: {
  styles: WeaponStyle[];
  active: WeaponStyle;
  onSelect: (style: WeaponStyle) => void;
}) {
  return (
    <>
      <div
        style={{
          display: 'grid',
          gap: 6,
          gridTemplateColumns: 'repeat(2, 96px)',
          justifyContent: 'center',
        }}
      >
        {styles.map(style => (
          <button
            key={`${style.name} ${style.stance}`}
            type="button"
            title={detail(style)}
            aria-pressed={style === active}
            onClick={() => onSelect(style)}
            className="cursor-pointer text-xs text-zinc-200"
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 4,
              padding: '8px 4px',
              borderRadius: 8,
              border: `1px solid ${style === active ? '#f59e0b' : '#27272a'}`,
              background: style === active ? '#3a2a0c' : '#18181b',
            }}
          >
            {/* Alto fijo: cada ícono del juego tiene un tamaño distinto */}
            <span style={{ display: 'flex', alignItems: 'center', height: 24 }}>
              <img src={wikiImage(style.icon)} alt="" />
            </span>
            {style.name}
          </button>
        ))}
      </div>
      <p className="text-xs text-zinc-500" style={{ textAlign: 'center' }}>
        {detail(active)}
      </p>
    </>
  );
}
