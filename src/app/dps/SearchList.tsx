'use client';

/* eslint-disable @next/next/no-img-element */
import { useState } from 'react';
import { wikiImage } from '@/lib/dps/data';

export interface Option {
  key: string;
  label: string;
  detail?: string;
  image: string;
}

const LIMIT = 40;

export default function SearchList({
  label,
  options,
  onPick,
  autoFocus,
  onQuery,
  empty = 'No matches',
}: {
  label: string;
  options: Option[];
  onPick: (key: string) => void;
  autoFocus?: boolean;
  // Para quien trae las opciones según lo escrito
  onQuery?: (query: string) => void;
  empty?: string;
}) {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(!!autoFocus);
  const words = query.toLowerCase().split(' ').filter(Boolean);
  const matches = options
    .filter(o => words.every(w => o.label.toLowerCase().includes(w)))
    // Primero los que empiezan con lo escrito, y los nombres más cortos
    .sort(
      (a, b) =>
        Number(b.label.toLowerCase().startsWith(words[0] ?? '')) -
          Number(a.label.toLowerCase().startsWith(words[0] ?? '')) ||
        a.label.length - b.label.length
    )
    .slice(0, LIMIT);

  return (
    <div
      onBlur={e => {
        if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false);
      }}
    >
      <input
        aria-label={label}
        placeholder={label}
        value={query}
        autoFocus={autoFocus}
        onFocus={() => setOpen(true)}
        onClick={() => setOpen(true)}
        onChange={e => {
          setQuery(e.target.value);
          onQuery?.(e.target.value);
          setOpen(true);
        }}
        className="rounded-md border border-zinc-600 bg-zinc-800 px-3 py-2 text-sm text-white focus:border-amber-500 focus:outline-none"
        style={{ width: '100%' }}
      />
      {open && (
        <ul
          // Safari no enfoca botones: sin esto el blur cierra la lista antes del clic
          onMouseDown={e => e.preventDefault()}
          style={{
            marginTop: 4,
            maxHeight: 240,
            overflowY: 'auto',
            border: '1px solid #27272a',
            borderRadius: 8,
            background: '#18181b',
          }}
        >
          {matches.map(o => (
            <li key={o.key}>
              <button
                type="button"
                onClick={() => {
                  onPick(o.key);
                  setQuery('');
                  setOpen(false);
                }}
                className="cursor-pointer text-sm text-zinc-200 hover:bg-zinc-700"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  width: '100%',
                  padding: '6px 10px',
                  textAlign: 'left',
                }}
              >
                <img
                  src={wikiImage(o.image)}
                  alt=""
                  loading="lazy"
                  style={{ width: 24, height: 24, objectFit: 'contain' }}
                />
                <span style={{ flex: 1 }}>{o.label}</span>
                {o.detail && (
                  <span className="text-xs text-zinc-500">{o.detail}</span>
                )}
              </button>
            </li>
          ))}
          {matches.length === 0 && (
            <li className="text-xs text-zinc-500" style={{ padding: 10 }}>
              {empty}
            </li>
          )}
        </ul>
      )}
    </div>
  );
}
