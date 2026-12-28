'use client';

import { useState } from 'react';
import { MAX_TILES, tileAreas, type Tile } from '@/lib/dps/tiles';
import TileMap from './TileMap';
import { field, heading, panel, Warning } from './ui';

const MAX_MAPS = 6;

function CopyButton({ text }: { text: string }) {
  const [status, setStatus] = useState<'copied' | 'failed' | null>(null);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setStatus('copied');
      setTimeout(() => setStatus(null), 2000);
    } catch {
      setStatus('failed');
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={copy}
        className="cursor-pointer rounded-md bg-amber-500 px-3 py-1.5 text-xs font-semibold text-zinc-900 hover:bg-amber-400"
      >
        {status === 'copied' ? '✓ Copied' : 'Copy tile markers'}
      </button>
      {status === 'failed' && (
        <textarea
          readOnly
          value={text}
          rows={3}
          aria-label="Tile markers"
          onFocus={e => e.target.select()}
          className={field}
          style={{ width: '100%', fontFamily: 'monospace' }}
        />
      )}
    </>
  );
}

// Con onText se puede pegar y editar; sin él, solo ver y copiar
export default function TileMarkers({
  tiles,
  text,
  onText,
}: {
  // null si lo pegado no se entiende
  tiles: Tile[] | null;
  text?: string;
  onText?: (text: string) => void;
}) {
  if (!onText && !tiles?.length) return null;
  const areas = tileAreas(tiles ?? []);

  return (
    <section
      style={{ ...panel, marginTop: 16 }}
      className="flex flex-col items-start gap-3"
    >
      <div className="flex w-full flex-wrap items-center justify-between gap-2">
        <h2 style={heading}>
          Tile markers{tiles?.length ? ` (${tiles.length})` : ''}
        </h2>
        {!!tiles?.length && <CopyButton text={JSON.stringify(tiles)} />}
      </div>
      <p className="text-xs text-zinc-500">
        {onText
          ? 'In RuneLite, right-click the world map orb and choose "Export Ground Markers", then paste here.'
          : 'Copy them, then in RuneLite right-click the world map orb and choose "Import Ground Markers".'}
      </p>
      {onText && (
        <textarea
          value={text}
          onChange={e => onText(e.target.value)}
          rows={3}
          spellCheck={false}
          aria-label="Tile markers"
          placeholder='[{"regionId":9007,"regionX":32,"regionY":32,"z":0,"color":"#FF00FFFF"}]'
          className={field}
          style={{ width: '100%', fontFamily: 'monospace' }}
        />
      )}
      {!tiles && <Warning text="These are not valid tile markers." />}
      {tiles?.length === MAX_TILES && (
        <p className="text-xs text-zinc-500">
          Only the first {MAX_TILES} markers are kept.
        </p>
      )}
      {areas.length > 0 && (
        <>
          <div className="flex w-full flex-wrap items-start justify-center gap-3">
            {areas.slice(0, MAX_MAPS).map((area, index) => (
              <div
                key={index}
                className="flex justify-center"
                style={{ flex: '1 1 260px' }}
              >
                <TileMap area={area} />
              </div>
            ))}
          </div>
          <p className="text-xs text-zinc-500">
            {areas.length > MAX_MAPS &&
              `Showing ${MAX_MAPS} of ${areas.length} areas. `}
            North is up. Map images from mejrs/layers_osrs.
          </p>
        </>
      )}
    </section>
  );
}
