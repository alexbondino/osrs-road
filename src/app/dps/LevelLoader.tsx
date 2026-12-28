'use client';

import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '@/hooks/useAuth';
import type { Levels } from '@/lib/dps/calc';
import type { Hiscores } from '@/lib/hiscores';
import { formatName } from '@/lib/names';
import { supabase } from '@/lib/supabase';
import { field } from './ui';

export default function LevelLoader({
  rsn,
  onRsn,
  autoLoad,
  onLoad,
}: {
  rsn: string;
  onRsn: (rsn: string) => void;
  autoLoad: boolean;
  onLoad: (levels: Levels) => void;
}) {
  const userId = useAuth().user?.id;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(
    async (name: string) => {
      setBusy(true);
      setError('');
      try {
        const res = await fetch(
          `/api/hiscores?player=${encodeURIComponent(name)}`
        );
        const body = await res.json();
        if (!res.ok) {
          setError(body.error);
          return;
        }
        const { skills } = body as Hiscores;
        const level = (skill: string) =>
          Math.max(1, skills.find(s => s.name === skill)?.level ?? 1);
        onLoad({
          attack: level('Attack'),
          strength: level('Strength'),
          ranged: level('Ranged'),
          magic: level('Magic'),
        });
      } catch {
        setError('Could not load the stats.');
      } finally {
        setBusy(false);
      }
    },
    [onLoad]
  );

  // Carga sola la cuenta del perfil, esté verificada o no. Depende del id:
  // el objeto user cambia al renovar la sesión y pisaría los niveles editados.
  useEffect(() => {
    if (!autoLoad || !userId) return;
    supabase
      .from('profiles')
      .select('rsn')
      .eq('id', userId)
      .single()
      .then(({ data }) => {
        if (!data?.rsn) return;
        const name = formatName(data.rsn);
        onRsn(name);
        load(name);
      });
  }, [autoLoad, userId, load, onRsn]);

  return (
    <form
      onSubmit={e => {
        e.preventDefault();
        load(rsn.trim());
      }}
    >
      <div className="flex gap-2">
        <input
          aria-label="RuneScape name"
          placeholder="RuneScape name"
          value={rsn}
          onChange={e => onRsn(e.target.value)}
          maxLength={12}
          autoComplete="off"
          className={`${field} flex-1 min-w-0`}
        />
        <button
          type="submit"
          disabled={busy || !rsn.trim()}
          className="cursor-pointer rounded-md bg-amber-500 px-3 py-2 text-sm font-semibold text-zinc-900 hover:bg-amber-400 disabled:cursor-not-allowed disabled:opacity-50"
        >
          Load stats
        </button>
      </div>
      {error && (
        <p role="alert" className="mt-2 text-xs text-red-400">
          {error}
        </p>
      )}
    </form>
  );
}
