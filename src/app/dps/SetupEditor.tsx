'use client';

/* eslint-disable @next/next/no-img-element */
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import AuthModal from '@/components/AuthModal';
import { useAuth } from '@/hooks/useAuth';
import { wikiImage, type Monster } from '@/lib/dps/data';
import type { SetupData } from '@/lib/dps/saved';
import { cleanTiles, parseTiles, type Tile } from '@/lib/dps/tiles';
import { createSetup, updateSetup, type Setup } from '@/lib/setups';
import DpsCalculator from './DpsCalculator';
import TileMarkers from './TileMarkers';

// Nombre, visibilidad y guardado
function Toolbar({
  setup,
  pack,
  monster,
  tiles,
  name,
  onName,
}: {
  setup?: Setup;
  pack: () => SetupData;
  monster: Monster | null;
  // null si lo pegado no se entiende
  tiles: Tile[] | null;
  name: string;
  onName: (name: string) => void;
}) {
  const router = useRouter();
  const { user } = useAuth();
  const [isPublic, setIsPublic] = useState(setup?.is_public ?? true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(
    null
  );
  const [showSignIn, setShowSignIn] = useState(false);
  // La imagen del setup es la del boss elegido
  const cover = monster?.image ? wikiImage(monster.image) : null;

  const save = async () => {
    if (!user) return setShowSignIn(true);
    if (!monster) {
      return setMessage({ ok: false, text: 'Select a monster first.' });
    }
    if (!tiles) {
      return setMessage({ ok: false, text: 'Check the tile markers.' });
    }
    setSaving(true);
    setMessage(null);
    const fields = {
      name: name.trim() || 'My Setup',
      thumbnail_url: cover,
      data: { ...pack(), tiles },
      is_public: isPublic,
    };
    try {
      if (setup) {
        await updateSetup(setup.id, fields);
        setMessage({ ok: true, text: 'Saved!' });
        setSaving(false);
      } else {
        // Queda deshabilitado mientras cambia de página
        router.push(`/dps/${await createSetup(user.id, fields)}`);
      }
    } catch (error) {
      console.error('[SetupEditor]', error);
      setMessage({ ok: false, text: 'Could not save the setup.' });
      setSaving(false);
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-3 rounded-xl border border-zinc-800 bg-zinc-900 px-4 py-3">
      <div
        className="flex items-center justify-center rounded-lg border border-zinc-600 bg-zinc-950"
        style={{ width: 48, height: 48 }}
      >
        {cover ? (
          <img
            src={cover}
            alt=""
            style={{ width: 40, height: 40, objectFit: 'contain' }}
          />
        ) : (
          <span className="text-xl">⚔️</span>
        )}
      </div>
      <input
        value={name}
        maxLength={80}
        onChange={e => onName(e.target.value)}
        aria-label="Setup name"
        placeholder="Setup name"
        className="rounded-md border border-zinc-600 bg-zinc-800 px-3 py-2 text-sm font-semibold text-white focus:border-amber-500 focus:outline-none"
        style={{ flex: '1 1 200px', minWidth: 0 }}
      />
      {message && (
        <span
          role="status"
          className={`text-xs ${message.ok ? 'text-green-400' : 'text-red-400'}`}
        >
          {message.text}
        </span>
      )}
      <div
        role="group"
        aria-label="Visibility"
        className="flex overflow-hidden rounded-md border border-zinc-600"
      >
        {[true, false].map(value => (
          <button
            key={String(value)}
            type="button"
            aria-pressed={isPublic === value}
            title={
              value
                ? 'Listed in Community Setups'
                : 'Only people with the link can see it'
            }
            onClick={() => setIsPublic(value)}
            className={`cursor-pointer px-3 py-2 text-xs transition-colors ${
              isPublic === value
                ? 'bg-zinc-600 font-semibold text-white'
                : 'text-zinc-400 hover:bg-zinc-800'
            }`}
          >
            {value ? '🌐 Public' : '🔒 Private'}
          </button>
        ))}
      </div>
      <button
        type="button"
        onClick={save}
        disabled={saving}
        className="cursor-pointer rounded-md bg-amber-500 px-4 py-2 text-xs font-semibold text-zinc-900 hover:bg-amber-400 disabled:cursor-wait disabled:opacity-60"
      >
        {saving ? 'Saving…' : setup ? 'Update' : 'Save'}
      </button>

      {showSignIn && (
        <AuthModal
          initialTab="signup"
          message="You must be signed in to save your setup."
          onClose={() => setShowSignIn(false)}
        />
      )}
    </div>
  );
}

export default function SetupEditor({ setup }: { setup?: Setup }) {
  const { user, loading } = useAuth();
  const [tileText, setTileText] = useState(() => {
    const saved = cleanTiles(setup?.data?.tiles);
    return saved.length ? JSON.stringify(saved) : '';
  });
  const tiles = parseTiles(tileText);
  const [name, setName] = useState(setup?.name ?? '');

  if (setup && loading) return null;
  if (setup && user?.id !== setup.user_id) {
    return (
      <p role="alert" className="text-sm text-red-400">
        Only the owner can edit this setup.
      </p>
    );
  }

  return (
    <>
      <DpsCalculator
        saved={setup?.data}
        setupName={name}
        toolbar={(pack, monster) => (
          <Toolbar
            setup={setup}
            pack={pack}
            monster={monster}
            tiles={tiles}
            name={name}
            onName={setName}
          />
        )}
      />
      <TileMarkers tiles={tiles} text={tileText} onText={setTileText} />
    </>
  );
}
