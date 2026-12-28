/* eslint-disable @next/next/no-img-element */
import { THRALLS } from '@/lib/dps/calc';
import { wikiImage } from '@/lib/dps/data';

// Una fila por nivel: fantasma, esqueleto y zombie
export default function ThrallGrid({
  active,
  magicLevel,
  onToggle,
}: {
  active: string;
  magicLevel: number;
  onToggle: (name: string) => void;
}) {
  return (
    <div>
      <p className="text-xs text-zinc-500" style={{ textAlign: 'center' }}>
        Thralls
      </p>
      <div
        style={{
          display: 'grid',
          gap: 4,
          marginTop: 4,
          gridTemplateColumns: 'repeat(3, 40px)',
          justifyContent: 'center',
        }}
      >
        {THRALLS.map(thrall => {
          const locked = magicLevel < thrall.level;
          const label = `${thrall.name} · max ${thrall.maxHit}${locked ? ` · needs ${thrall.level} Magic` : ''}`;
          return (
            <button
              key={thrall.name}
              type="button"
              title={label}
              aria-label={label}
              aria-pressed={active === thrall.name}
              disabled={locked}
              onClick={() => onToggle(thrall.name)}
              className="cursor-pointer hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-40"
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                width: 40,
                height: 40,
                borderRadius: 8,
                border: `1px solid ${active === thrall.name ? '#f59e0b' : 'transparent'}`,
              }}
            >
              <img
                src={wikiImage(`${thrall.name}.png`)}
                alt=""
                style={{ width: 28, height: 28, objectFit: 'contain' }}
              />
            </button>
          );
        })}
      </div>
    </div>
  );
}
