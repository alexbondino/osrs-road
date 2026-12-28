'use client';

/* eslint-disable @next/next/no-img-element */
import Link from 'next/link';
import { useMemo, useState } from 'react';
import CreatorLink from '@/components/CreatorLink';
import type { RowInfo } from '@/components/RankedList';
import { formatDate, RatingPanel } from '@/components/RoadmapRow';
import type { GameData } from '@/lib/dps/data';
import { setupDps } from '@/lib/dps/saved';
import { deleteSetup, type Setup } from '@/lib/setups';

interface Props extends RowInfo {
  setup: Setup;
  // null mientras cargan los datos para calcular el DPS
  game: GameData | null;
  editable?: boolean;
  onDeleted?: () => void;
  following: boolean;
  followBusy: boolean;
  onToggleFollow: (id: string) => void;
}

const pill =
  'rounded-full border border-zinc-700 bg-zinc-800 px-2.5 py-0.5 text-[11px] font-semibold text-zinc-300';

export default function SetupRow({
  setup,
  game,
  creator,
  rating,
  followers,
  editable = false,
  onDeleted,
  following,
  followBusy,
  onToggleFollow,
}: Props) {
  const [deleting, setDeleting] = useState(false);
  const monster = setup.data?.monster?.name;
  const sets = Array.isArray(setup.data?.sets) ? setup.data.sets.length : 0;
  const dps = useMemo(
    () => game && setupDps(setup.data, game),
    [setup.data, game]
  );
  // Verde el mejor y rojo el peor, comparando lo que se ve
  const shown = dps?.map(value => Number(value.toFixed(2))) ?? [];
  const best = Math.max(...shown);
  const worst = Math.min(...shown);
  const dpsColor = (value: number) => {
    if (shown.length === 1) return '#fbbf24';
    if (best === worst) return '#fff';
    if (value === best) return '#4ade80';
    return value === worst ? '#f87171' : '#fff';
  };

  const handleDelete = async () => {
    if (!confirm(`Delete "${setup.name}"? This cannot be undone.`)) return;
    setDeleting(true);
    try {
      await deleteSetup(setup.id);
      onDeleted?.();
    } catch {
      alert('Could not delete the setup.');
      setDeleting(false);
    }
  };

  const viewHref = `/dps/${setup.id}`;
  const editHref = `/dps/${setup.id}/edit`;
  const button =
    'rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors';
  const secondary = `${button} border-zinc-700 text-zinc-300 hover:border-zinc-500 hover:text-white`;
  const primary = `${button} border-amber-500 bg-amber-500 text-zinc-900 hover:bg-amber-400`;

  return (
    <article className="group flex flex-col gap-3 rounded-xl border border-zinc-800 bg-gradient-to-br from-zinc-900 to-zinc-900/40 px-4 py-3 shadow-md shadow-black/30 transition-all hover:-translate-y-0.5 hover:border-amber-500/60 hover:shadow-xl hover:shadow-amber-500/10 sm:flex-row sm:items-center sm:gap-4 sm:px-5 sm:py-4">
      <RatingPanel rating={rating} followers={followers} />

      <div className="relative flex flex-1 min-w-0 items-center gap-4">
        {/* Cubre toda la zona; el nombre del creador queda encima */}
        <Link
          href={editable ? editHref : viewHref}
          aria-label={setup.name}
          className="absolute inset-0"
          style={{ zIndex: 1 }}
        />
        <div className="flex w-16 h-16 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-amber-500/20 bg-[radial-gradient(circle,rgba(245,158,11,0.22),#09090b_75%)]">
          {setup.thumbnail_url ? (
            <img
              src={setup.thumbnail_url}
              alt=""
              style={{
                width: 44,
                height: 44,
                objectFit: 'contain',
              }}
              className="transition-transform group-hover:scale-110"
            />
          ) : (
            <span className="text-3xl">⚔️</span>
          )}
        </div>

        <div className="min-w-0">
          <h3 className="truncate text-base font-bold tracking-tight text-white group-hover:text-amber-400 transition-colors">
            {setup.name}
          </h3>
          {creator && (
            <p className="text-xs text-zinc-500">
              Created by: <CreatorLink userId={setup.user_id} {...creator} />
            </p>
          )}
          <p className="text-xs text-zinc-500">
            Updated {formatDate(setup.updated_at)}
          </p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {setup.is_public === false && (
              <span className={pill}>🔒 Private</span>
            )}
            {typeof monster === 'string' && (
              <span className={pill}>{monster}</span>
            )}
            {sets > 0 && (
              <span className={pill}>
                {sets} set{sets !== 1 ? 's' : ''}
              </span>
            )}
          </div>
        </div>
      </div>

      {dps && (
        <div
          className="flex shrink-0 gap-2"
          title="DPS with 99 in all combat levels"
        >
          {shown.map((value, index) => (
            <div
              key={index}
              className="rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-1.5 text-center"
              style={{ minWidth: 68 }}
            >
              <p className="text-[10px] font-semibold uppercase text-zinc-500">
                {shown.length > 1 ? `DPS set ${index + 1}` : 'DPS'}
              </p>
              <p
                className="text-lg font-bold"
                style={{ color: dpsColor(value) }}
              >
                {value.toFixed(2)}
              </p>
            </div>
          ))}
        </div>
      )}

      {editable ? (
        <div className="flex shrink-0 items-center gap-2">
          <Link href={viewHref} className={secondary}>
            View
          </Link>
          <Link href={editHref} className={primary}>
            Edit
          </Link>
          <button
            onClick={handleDelete}
            disabled={deleting}
            title="Delete setup"
            className={`${button} border-zinc-700 text-red-500 hover:border-red-500 disabled:opacity-50`}
          >
            {deleting ? '…' : '🗑'}
          </button>
        </div>
      ) : (
        <div className="flex shrink-0 items-center gap-2">
          <button
            onClick={() => onToggleFollow(setup.id)}
            disabled={followBusy}
            className={`${secondary} cursor-pointer disabled:cursor-wait disabled:opacity-50`}
            style={{ minWidth: 84 }}
          >
            {following ? 'Unfollow' : '+ Follow'}
          </button>
          <Link
            href={viewHref}
            className={`${button} flex-1 text-center border-amber-500/50 text-amber-400 hover:bg-amber-500 hover:text-zinc-900`}
          >
            View setup →
          </Link>
        </div>
      )}
    </article>
  );
}
