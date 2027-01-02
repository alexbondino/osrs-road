'use client';

/* eslint-disable @next/next/no-img-element */
import { useEffect, useState } from 'react';
import { wikiImage } from '@/lib/dps/data';
import {
  INVENTORY_SIZE,
  pouchSize,
  RUNES,
  SUPPLIES,
  type Inventory as Items,
  type InventoryItem,
} from '@/lib/dps/inventory';
import { uniqueItems } from '@/lib/items';
import { supabase } from '@/lib/supabase';
import SearchList from './SearchList';
import { heading, panel, tile } from './ui';

function Icon({ item, size }: { item: InventoryItem; size: number }) {
  return (
    <img
      src={wikiImage(item.image)}
      alt=""
      draggable={false}
      style={{ width: size, height: size, objectFit: 'contain' }}
    />
  );
}

// Casilla con su ítem; al hacer clic se quita, o se llena si está vacía
function Cell({
  item,
  onRemove,
  onFill,
}: {
  item: InventoryItem | null;
  onRemove?: () => void;
  onFill?: () => void;
}) {
  const center = 'flex h-full w-full items-center justify-center rounded-lg';
  if (!item) {
    return (
      onFill && (
        <button
          type="button"
          title="Choose a rune"
          aria-label="Choose a rune"
          onClick={onFill}
          className={`${center} cursor-pointer text-zinc-600 hover:bg-zinc-700`}
        >
          +
        </button>
      )
    );
  }
  return onRemove ? (
    <button
      type="button"
      title={`${item.name} (click to remove)`}
      aria-label={`Remove ${item.name}`}
      onClick={onRemove}
      className={`${center} cursor-pointer hover:bg-red-500/15`}
    >
      <Icon item={item} size={32} />
    </button>
  ) : (
    <div role="img" title={item.name} aria-label={item.name} className={center}>
      <Icon item={item} size={32} />
    </div>
  );
}

// Busca entre todos los ítems del juego, no solo el equipo
function ItemSearch({ onPick }: { onPick: (item: InventoryItem) => void }) {
  const [query, setQuery] = useState('');
  const [found, setFound] = useState<{
    query: string;
    items: InventoryItem[];
    failed?: boolean;
  }>({ query: '', items: [] });
  const words = query.toLowerCase().split(' ').filter(Boolean);
  const term = words.join(' ');

  useEffect(() => {
    if (term.length < 2) return;
    let stale = false;
    const timer = setTimeout(async () => {
      let request = supabase.from('items').select('name, icon_url');
      for (const word of term.split(' ')) {
        request = request.ilike('name', `%${word}%`);
      }
      // Se piden muchos porque las variantes repetidas se descartan después
      const { data, error } = await request
        .order('name')
        .order('id')
        .limit(1000);
      if (stale) return;
      const items = uniqueItems(data ?? []).flatMap(({ name, icon_url }) => {
        const file = icon_url?.split('/').pop();
        return file ? [{ name, image: decodeURIComponent(file) }] : [];
      });
      setFound({ query: term, items, failed: !!error });
    }, 350);
    return () => {
      stale = true;
      clearTimeout(timer);
    };
  }, [term]);

  const ready = term.length >= 2 && found.query === term;

  return (
    <SearchList
      label="Search any item"
      options={(ready ? found.items : []).map(item => ({
        key: item.name,
        label: item.name,
        image: item.image,
      }))}
      onQuery={setQuery}
      empty={
        term.length < 2
          ? 'Type at least 2 characters'
          : !ready
            ? 'Searching…'
            : found.failed
              ? 'Search failed'
              : 'No matches'
      }
      onPick={key => {
        const item = found.items.find(i => i.name === key);
        if (item) onPick(item);
        setQuery('');
      }}
    />
  );
}

// Con onChange se puede armar; sin él, solo ver
export default function Inventory({
  items,
  onChange,
}: {
  items: Items;
  onChange?: (change: (current: Items) => Items) => void;
}) {
  const [dragged, setDragged] = useState<number | null>(null);
  // Casilla de runa que se está eligiendo
  const [picking, setPicking] = useState<number | null>(null);
  const count = items.filter(Boolean).length;
  if (!onChange && !count) return null;

  // Como en el juego, solo se puede llevar un rune pouch
  const pouchAt = items.findIndex(item => item && pouchSize(item.name));
  const pouch = items[pouchAt];
  const runes = pouch
    ? Array.from(
        { length: pouchSize(pouch.name) },
        (_, i) => pouch.runes?.[i] ?? null
      )
    : [];
  const choosing =
    !!onChange && picking !== null && picking < runes.length && !runes[picking];

  // Lo agregado con el buscador queda a mano para repetirlo
  const quick = new Map(SUPPLIES.map(item => [item.name, item]));
  for (const item of items) {
    if (item) quick.set(item.name, { name: item.name, image: item.image });
  }

  const blocked = (item: InventoryItem) =>
    count === INVENTORY_SIZE || (!!pouch && !!pouchSize(item.name));

  const add = (item: InventoryItem) => {
    if (blocked(item)) return;
    onChange?.(current => {
      const free = current.indexOf(null);
      return free < 0 ? current : current.with(free, item);
    });
  };

  const setRune = (index: number, rune: InventoryItem | null) =>
    onChange?.(current =>
      current.with(pouchAt, { ...pouch!, runes: runes.with(index, rune) })
    );

  const pickRune = (rune: InventoryItem) => {
    setRune(picking!, rune);
    // Sigue con la próxima casilla libre
    const next = runes.findIndex((r, i) => !r && i !== picking);
    setPicking(next < 0 ? null : next);
  };

  const swap = (from: number, to: number) =>
    onChange?.(current =>
      current.with(to, current[from]).with(from, current[to])
    );

  return (
    <section
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 12,
        minWidth: 0,
        // Línea a la izquierda y arriba; el contenedor solo deja ver la que cae
        // en el espacio junto al equipo
        boxShadow: [
          `-12px 0 ${panel.background}`,
          '-13px 0 #27272a',
          `0 -12px ${panel.background}`,
          '0 -13px #27272a',
        ].join(),
      }}
    >
      <div className="flex items-center justify-between gap-2">
        <h2 style={heading}>
          Inventory ({count}/{INVENTORY_SIZE})
        </h2>
        {onChange && count > 0 && (
          <button
            type="button"
            onClick={() => onChange(current => current.map(() => null))}
            className="cursor-pointer text-xs text-zinc-500 hover:text-red-400"
          >
            Clear
          </button>
        )}
      </div>

      <div
        style={{
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          gap: 24,
        }}
      >
        <div
          style={{
            display: 'grid',
            gap: 4,
            gridTemplateColumns: 'repeat(4, 48px)',
          }}
        >
          {items.map((item, index) => (
            <div
              key={index}
              draggable={!!onChange && !!item}
              onDragStart={e => {
                // Firefox no arrastra sin datos
                e.dataTransfer.setData('text/plain', String(index));
                setDragged(index);
              }}
              onDragEnd={() => setDragged(null)}
              onDragOver={e => dragged !== null && e.preventDefault()}
              onDrop={e => {
                e.preventDefault();
                if (dragged !== null) swap(dragged, index);
              }}
              style={{
                ...tile,
                width: 48,
                height: 48,
                // Mismo color que el recuadro de sus runas
                borderColor: index === pouchAt ? '#b45309' : '#27272a',
              }}
            >
              <Cell
                item={item}
                onRemove={
                  onChange &&
                  (() => onChange(current => current.with(index, null)))
                }
              />
            </div>
          ))}
        </div>
        {pouch && (
          <div
            role="group"
            aria-label={`Runes in ${pouch.name}`}
            className="flex flex-col items-center gap-1"
            style={{
              padding: 6,
              border: '1px solid #b45309',
              borderRadius: 12,
              background: 'rgba(245, 158, 11, 0.08)',
            }}
          >
            <span
              title={`Inside ${pouch.name}`}
              className="flex justify-center border-b border-amber-700/60"
              style={{ width: '100%', paddingBottom: 4 }}
            >
              <Icon item={pouch} size={28} />
            </span>
            {runes.map((rune, index) => (
              <div
                key={index}
                style={{
                  ...tile,
                  width: 48,
                  height: 48,
                  borderColor:
                    choosing && picking === index ? '#f59e0b' : '#3f3f46',
                }}
              >
                <Cell
                  item={rune}
                  onRemove={onChange && (() => setRune(index, null))}
                  onFill={
                    onChange &&
                    (() => setPicking(picking === index ? null : index))
                  }
                />
              </div>
            ))}
          </div>
        )}
      </div>

      {choosing && (
        <div
          role="group"
          aria-label="Runes"
          className="flex flex-wrap justify-center gap-1"
        >
          {RUNES.map(rune => (
            <button
              key={rune.name}
              type="button"
              title={rune.name}
              aria-label={rune.name}
              disabled={runes.some(r => r?.name === rune.name)}
              onClick={() => pickRune(rune)}
              className="flex cursor-pointer items-center justify-center hover:bg-zinc-700 disabled:cursor-not-allowed disabled:opacity-40"
              style={{ ...tile, width: 36, height: 36 }}
            >
              <Icon item={rune} size={24} />
            </button>
          ))}
        </div>
      )}

      {onChange && (
        <>
          <p className="text-center text-xs text-zinc-500">
            Click an item to add it. Click a slot to remove it, or drag to move
            it.
          </p>
          <div className="flex flex-wrap justify-center gap-1">
            {[...quick.values()].map(item => (
              <button
                key={item.name}
                type="button"
                title={item.name}
                aria-label={`Add ${item.name}`}
                disabled={blocked(item)}
                onClick={() => add(item)}
                className="flex cursor-pointer items-center justify-center hover:bg-zinc-700 disabled:cursor-not-allowed disabled:opacity-40"
                style={{ ...tile, width: 36, height: 36 }}
              >
                <Icon item={item} size={24} />
              </button>
            ))}
          </div>
          <ItemSearch onPick={add} />
        </>
      )}
    </section>
  );
}
