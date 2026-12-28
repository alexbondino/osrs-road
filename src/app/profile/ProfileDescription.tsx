'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';

const MAX_LENGTH = 300;

export default function ProfileDescription({ userId }: { userId: string }) {
  // undefined mientras carga
  const [saved, setSaved] = useState<string | undefined>(undefined);
  // null cuando no se está editando
  const [draft, setDraft] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    supabase
      .from('profiles')
      .select('description')
      .eq('id', userId)
      .single()
      .then(({ data, error }) => {
        if (error) setError('Could not load your description.');
        else setSaved(data.description ?? '');
      });
  }, [userId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = (draft ?? '').trim();
    setBusy(true);
    const { error } = await supabase
      .from('profiles')
      .update({ description: text || null })
      .eq('id', userId)
      .select('id')
      .single();
    setBusy(false);
    if (error) {
      setError('Could not save your description.');
      return;
    }
    setError('');
    setSaved(text);
    setDraft(null);
  };

  return (
    // Inline: el navegador puede quedarse con un CSS viejo sin las clases nuevas
    <div style={{ marginTop: 12, maxWidth: 560 }}>
      {saved !== undefined && draft === null && (
        <>
          {saved && (
            <p
              className="text-sm text-zinc-300"
              style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}
            >
              {saved}
            </p>
          )}
          <button
            type="button"
            onClick={() => setDraft(saved)}
            className="cursor-pointer text-xs font-semibold text-amber-400 hover:underline"
            style={{ marginTop: saved ? 6 : 0 }}
          >
            {saved ? 'Edit description' : '+ Add a description'}
          </button>
        </>
      )}

      {draft !== null && (
        <form onSubmit={handleSubmit}>
          <textarea
            aria-label="Description"
            placeholder="Tell others about your account"
            value={draft}
            onChange={e => setDraft(e.target.value)}
            maxLength={MAX_LENGTH}
            rows={3}
            autoFocus
            className="rounded-md border border-zinc-600 bg-zinc-800 px-3 py-2 text-sm text-white focus:border-amber-500 focus:outline-none"
            style={{ display: 'block', width: '100%', resize: 'vertical' }}
          />
          <div
            className="flex items-center gap-2"
            style={{ marginTop: 8, justifyContent: 'flex-end' }}
          >
            <span className="text-xs text-zinc-500" style={{ marginRight: 'auto' }}>
              {draft.length}/{MAX_LENGTH}
            </span>
            <button
              type="button"
              onClick={() => {
                setDraft(null);
                setError('');
              }}
              className="cursor-pointer rounded-md border border-zinc-700 px-4 py-2 text-sm font-semibold text-zinc-300 hover:border-zinc-500"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busy || draft.trim() === saved}
              className="cursor-pointer rounded-md bg-amber-500 px-4 py-2 text-sm font-semibold text-zinc-900 transition-colors hover:bg-amber-400 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Save
            </button>
          </div>
        </form>
      )}

      {error && (
        <p role="alert" className="mt-2 text-xs text-red-400">
          {error}
        </p>
      )}
    </div>
  );
}
