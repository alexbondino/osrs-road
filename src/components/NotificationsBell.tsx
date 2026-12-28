'use client';

import { useEffect, useRef, useState } from 'react';
import { supabase } from '@/lib/supabase';

interface Announcement {
  id: string;
  title: string;
  body: string;
  created_at: string;
}

// Fecha de la noticia más nueva que ya se abrió en este navegador
const SEEN_KEY = 'announcements-seen';

// Cada "*" o "•" seguido de un espacio abre un punto, aunque venga en la misma línea
function Body({ text }: { text: string }) {
  const lines = text
    .replace(/(^|\s)[*•]\s+/g, '\n• ')
    .split('\n')
    .map(line => line.trim())
    .filter(Boolean);

  return (
    <div className="mt-1 flex flex-col gap-1.5 text-xs text-zinc-300">
      {lines.map((line, i) =>
        line.startsWith('• ') ? (
          <p key={i} className="flex gap-2">
            <span className="text-amber-400">•</span>
            <span>{line.slice(2)}</span>
          </p>
        ) : (
          <p key={i}>{line}</p>
        )
      )}
    </div>
  );
}

export default function NotificationsBell() {
  const [items, setItems] = useState<Announcement[]>([]);
  const [seen, setSeen] = useState('');
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    supabase
      .from('announcements')
      .select('id, title, body, created_at')
      .order('created_at', { ascending: false })
      .limit(20)
      .then(({ data, error }) => {
        if (error) {
          console.warn('[NotificationsBell]', error.message);
          return;
        }
        setSeen(localStorage.getItem(SEEN_KEY) ?? '');
        setItems(data as Announcement[]);
      });
  }, []);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const latest = items[0]?.created_at;
  const unread =
    latest !== undefined && (!seen || Date.parse(latest) > Date.parse(seen));

  const toggle = () => {
    setOpen(o => !o);
    if (latest) {
      localStorage.setItem(SEEN_KEY, latest);
      setSeen(latest);
    }
  };

  return (
    <div ref={ref}>
      <button
        onClick={toggle}
        title="Updates"
        aria-label={unread ? 'Updates (unread)' : 'Updates'}
        aria-expanded={open}
        className="relative w-9 h-9 rounded-full bg-zinc-700 border-2 border-zinc-600 hover:border-amber-500 transition-colors flex items-center justify-center cursor-pointer"
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          width={20}
          height={20}
          className="text-zinc-300"
        >
          <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
          <path d="M13.7 21a2 2 0 0 1-3.4 0" />
        </svg>
        {unread && (
          <span
            className="absolute rounded-full bg-amber-500"
            style={{ width: 10, height: 10, top: -2, right: -2 }}
          />
        )}
      </button>

      {/* Se ancla al borde derecho de la Topbar para no salirse en móvil */}
      {open && (
        <div
          className="absolute right-0 z-50 overflow-y-auto rounded-xl border border-zinc-700 bg-zinc-800 shadow-2xl"
          style={{ top: 'calc(100% + 12px)', width: 'min(20rem, 100%)', maxHeight: 384 }}
        >
          <p className="border-b border-zinc-700 px-4 py-2.5 text-sm font-bold text-white">
            Updates
          </p>
          {items.length === 0 ? (
            <p className="px-4 py-6 text-center text-xs text-zinc-500">
              No updates yet
            </p>
          ) : (
            <ul className="divide-y divide-zinc-700">
              {items.map(item => (
                <li key={item.id} className="px-4 py-3">
                  <p className="text-sm font-semibold text-white">
                    {item.title}
                  </p>
                  <Body text={item.body} />
                  <p className="mt-1.5 text-[11px] text-zinc-500">
                    {new Date(item.created_at).toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric',
                    })}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
