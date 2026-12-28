'use client';

import { useEffect, useState } from 'react';
import { RSN_PATTERN } from '@/lib/hiscores';
import { formatName } from '@/lib/names';
import { supabase } from '@/lib/supabase';
import HiscoresView from './HiscoresView';
import RsnVerification from './RsnVerification';

export default function RuneScapeSection({
  userId,
  onNameChange,
}: {
  userId: string;
  onNameChange: (name: string) => void;
}) {
  // undefined mientras carga
  const [saved, setSaved] = useState<string | null | undefined>(undefined);
  const [rsn, setRsn] = useState('');
  const [verified, setVerified] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    supabase
      .from('profiles')
      .select('rsn, rsn_verified_at, display_name')
      .eq('id', userId)
      .single()
      .then(({ data, error }) => {
        if (error) {
          setError('Could not load your RuneScape account.');
          return;
        }
        const current = data.rsn && formatName(data.rsn);
        setSaved(current);
        setRsn(current ?? '');
        setVerified(data.rsn_verified_at !== null);
        onNameChange(data.display_name);
      });
  }, [userId, onNameChange]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const name = formatName(rsn.trim());
    if (name && !RSN_PATTERN.test(name)) {
      setError('RuneScape names have up to 12 letters, numbers or spaces.');
      return;
    }
    setBusy(true);
    const { data, error } = await supabase
      .from('profiles')
      .update({ rsn: name || null })
      .eq('id', userId)
      .select('rsn_verified_at, display_name')
      .single();
    setBusy(false);
    if (error) {
      setError('Could not save your RuneScape name.');
      return;
    }
    setError('');
    setSaved(name || null);
    setRsn(name);
    setVerified(data.rsn_verified_at !== null);
    onNameChange(data.display_name);
  };

  return (
    <section>
      <div
        className="border-b border-zinc-800"
        style={{ marginBottom: 24, paddingBottom: 16 }}
      >
        <h2 className="text-xl font-bold text-white">RuneScape account</h2>
        <p className="mt-0.5 text-sm text-zinc-500">
          Stats come from the official hiscores. We never ask for your password.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="flex gap-2"
        style={{ maxWidth: 360 }}
      >
        <input
          aria-label="RuneScape name"
          placeholder="Your RuneScape name"
          value={rsn}
          onChange={e => setRsn(e.target.value)}
          disabled={saved === undefined}
          maxLength={12}
          autoComplete="off"
          className="flex-1 min-w-0 rounded-md border border-zinc-600 bg-zinc-800 px-3 py-2 text-sm text-white focus:border-amber-500 focus:outline-none disabled:opacity-50"
        />
        <button
          type="submit"
          disabled={busy || saved === undefined || rsn.trim() === (saved ?? '')}
          className="cursor-pointer rounded-md bg-amber-500 px-4 py-2 text-sm font-semibold text-zinc-900 transition-colors hover:bg-amber-400 disabled:cursor-not-allowed disabled:opacity-50"
        >
          Save
        </button>
      </form>

      {error && (
        <p role="alert" className="mt-2 text-xs text-red-400">
          {error}
        </p>
      )}

      {saved && (
        <div style={{ marginTop: 16 }}>
          <RsnVerification
            key={saved}
            rsn={saved}
            verified={verified}
            onVerified={() => {
              setVerified(true);
              onNameChange(saved);
            }}
          />
          <div style={{ marginTop: 24 }}>
            <HiscoresView key={saved} rsn={saved} />
          </div>
        </div>
      )}
    </section>
  );
}
