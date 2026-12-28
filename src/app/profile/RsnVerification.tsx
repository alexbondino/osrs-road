'use client';

import { useState } from 'react';
import { supabase } from '@/lib/supabase';

async function callVerification(method: 'POST' | 'PUT') {
  const {
    data: { session },
  } = await supabase.auth.getSession();
  const res = await fetch('/api/rsn-verification', {
    method,
    headers: { Authorization: `Bearer ${session?.access_token}` },
  });
  const body = await res.json();
  if (!res.ok) throw new Error(body.error);
  return body;
}

const button =
  'cursor-pointer rounded-md text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50';

export default function RsnVerification({
  rsn,
  verified,
  onVerified,
}: {
  rsn: string;
  verified: boolean;
  onVerified: () => void;
}) {
  const [skill, setSkill] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const verify = async (method: 'POST' | 'PUT') => {
    setBusy(true);
    setError('');
    try {
      const body = await callVerification(method);
      if (method === 'POST') setSkill(body.skill);
      else onVerified();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Verification failed.');
    } finally {
      setBusy(false);
    }
  };

  if (verified) {
    return (
      <p className="text-sm font-semibold text-emerald-400">
        ✓ Verified account
      </p>
    );
  }

  return (
    <div style={{ maxWidth: 360 }}>
      {skill ? (
        <div
          className="rounded-lg border border-amber-500/30 bg-amber-500/10"
          style={{ padding: 16 }}
        >
          <p className="text-sm text-zinc-200">
            Gain some <strong className="text-amber-300">{skill}</strong> XP with{' '}
            <strong>{rsn}</strong>, log out of the game, then press Check. You
            have 30 minutes.
          </p>
          <button
            onClick={() => verify('PUT')}
            disabled={busy}
            className={`${button} bg-amber-500 text-zinc-900 hover:bg-amber-400`}
            style={{ marginTop: 12, padding: '8px 16px' }}
          >
            {busy ? 'Checking…' : 'Check'}
          </button>
        </div>
      ) : (
        <div className="flex items-center" style={{ gap: 12 }}>
          <span className="text-sm text-zinc-500">Not verified</span>
          <button
            onClick={() => verify('POST')}
            disabled={busy}
            className={`${button} border border-zinc-600 text-zinc-200 hover:bg-zinc-800`}
            style={{ padding: '8px 16px' }}
          >
            Verify ownership
          </button>
        </div>
      )}
      {error && (
        <p
          role="alert"
          className="text-xs text-red-400"
          style={{ marginTop: 8 }}
        >
          {error}
        </p>
      )}
    </div>
  );
}
