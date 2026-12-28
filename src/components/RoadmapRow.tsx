'use client';

/* eslint-disable @next/next/no-img-element */
import Link from 'next/link';
import { useState } from 'react';
import type { Roadmap } from '@/lib/roadmaps';
import { deleteRoadmap } from '@/lib/roadmaps';
import type { Creator } from '@/hooks/useCreators';
import type { Rating, Vote } from '@/hooks/useRatings';
import CreatorLink from '@/components/CreatorLink';
import ThumbIcon from '@/components/ThumbIcon';

interface Props {
  roadmap: Roadmap;
  /** null mientras no se conoce */
  creator: Creator | null;
  /** Si es true, muestra botones de editar / eliminar (solo propietario) */
  editable?: boolean;
  onDeleted?: (id: string) => void;
  rating: Rating;
  /** null mientras no se conoce el total */
  followers: number | null;
  following: boolean;
  followBusy: boolean;
  onToggleFollow: (id: string) => void;
}

export function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

// Solo lectura: se vota dentro de cada roadmap
export function RatingPanel({
  rating,
  followers,
}: {
  rating: Rating;
  followers: number | null;
}) {
  const total = rating.up + rating.down;
  const ratio = total ? rating.up / total : 0;
  const color = ratio >= 0.7 ? '#34d399' : ratio >= 0.4 ? '#fbbf24' : '#f87171';
  const length = 2 * Math.PI * 32;

  const voteCount = (value: Vote, count: number) => {
    const down = value === -1;
    const mine = rating.myVote === value;
    return (
      <span
        aria-label={`${count} thumbs ${down ? 'down' : 'up'}`}
        className={`flex items-center gap-1.5 ${
          mine ? (down ? 'text-red-400' : 'text-emerald-400') : 'text-zinc-400'
        }`}
      >
        <ThumbIcon down={down} /> {count}
      </span>
    );
  };

  return (
    <div className="flex shrink-0 items-center justify-center gap-3">
      {/* Ancho fijo para que las filas queden alineadas */}
      <div className="flex flex-col items-center gap-1" style={{ width: 76 }}>
        <div className="relative" title="Score out of 10">
          <svg viewBox="0 0 72 72" width={52} height={52} className="block -rotate-90">
            <circle cx="36" cy="36" r="32" fill="none" stroke="#27272a" strokeWidth="6" />
            {total > 0 && (
              <circle
                cx="36"
                cy="36"
                r="32"
                fill="none"
                stroke={color}
                strokeWidth="6"
                strokeLinecap="round"
                strokeDasharray={`${ratio * length} ${length}`}
              />
            )}
          </svg>
          <span className="absolute inset-0 flex items-center justify-center text-sm font-bold text-white">
            {total ? (ratio * 10).toFixed(1) : '–'}
          </span>
        </div>
        {followers !== null && (
          <span className="whitespace-nowrap text-xs text-zinc-500">
            {followers} follower{followers !== 1 ? 's' : ''}
          </span>
        )}
      </div>
      <div className="flex gap-3 text-xs font-medium">
        {voteCount(1, rating.up)}
        {voteCount(-1, rating.down)}
      </div>
    </div>
  );
}

const ICONS = {
  // Camino entre dos puntos
  step: 'M6 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4Zm12-10a2 2 0 1 0 0-4 2 2 0 0 0 0 4ZM8 17h7.5a3 3 0 0 0 0-6h-7a3 3 0 0 1 0-6H16',
  // Barras de nivel
  skill: 'M5 20v-6m7 6V9m7 11V4',
  // Bandera
  quest: 'M5 21V4m0 0h11l-2 4 2 4H5',
};

function Tag({
  label,
  count,
  color,
}: {
  label: keyof typeof ICONS;
  count: number;
  color: string;
}) {
  if (count === 0) return null;
  return (
    // Inline: el navegador puede quedarse con un CSS viejo sin las clases nuevas
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 6,
        padding: '4px 12px',
        borderRadius: 999,
        border: '1px solid #2f2f35',
        background: '#1f1f23',
        fontSize: 12,
        lineHeight: '16px',
        whiteSpace: 'nowrap',
      }}
    >
      <svg
        aria-hidden
        viewBox="0 0 24 24"
        width={14}
        height={14}
        fill="none"
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d={ICONS[label]} />
      </svg>
      <span style={{ color: '#d4d4d8', fontWeight: 600 }}>
        {count} {label}
        {count !== 1 ? 's' : ''}
      </span>
    </span>
  );
}

export default function RoadmapRow({
  roadmap,
  creator,
  editable = false,
  onDeleted,
  rating,
  followers,
  following,
  followBusy,
  onToggleFollow,
}: Props) {
  const [deleting, setDeleting] = useState(false);
  const nodes = (Array.isArray(roadmap.nodes) ? roadmap.nodes : []) as {
    data?: { category?: string };
  }[];
  const countOf = (category: string) =>
    nodes.filter(n => n.data?.category === category).length;

  const handleDelete = async () => {
    if (!confirm(`Delete "${roadmap.name}"? This cannot be undone.`)) return;
    setDeleting(true);
    try {
      await deleteRoadmap(roadmap.id);
      onDeleted?.(roadmap.id);
    } catch {
      alert('Could not delete roadmap.');
      setDeleting(false);
    }
  };

  const viewHref = `/roadmap/${roadmap.id}`;
  const editHref = `/roadmap/${roadmap.id}/edit`;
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
          aria-label={roadmap.name}
          className="absolute inset-0"
          style={{ zIndex: 1 }}
        />
        <div className="flex w-16 h-16 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-amber-500/20 bg-[radial-gradient(circle,rgba(245,158,11,0.22),#09090b_75%)]">
          {roadmap.thumbnail_url ? (
            <img
              src={roadmap.thumbnail_url}
              alt=""
              // Inline: el preflight de Tailwind (height:auto) anula el atributo height
              style={{ width: 44, height: 44, objectFit: 'contain', imageRendering: 'pixelated' }}
              className="transition-transform group-hover:scale-110"
            />
          ) : (
            <span className="text-3xl">🗺️</span>
          )}
        </div>

        <div className="min-w-0">
          <h3 className="truncate text-base font-bold tracking-tight text-white group-hover:text-amber-400 transition-colors">
            {roadmap.name}
          </h3>
          {creator && (
            <p className="text-xs text-zinc-500">
              Created by:{' '}
              <CreatorLink userId={roadmap.user_id} {...creator} />
            </p>
          )}
          <p className="text-xs text-zinc-500">
            Updated {formatDate(roadmap.updated_at)}
          </p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {roadmap.is_public === false && (
              <span className="rounded-full border border-zinc-600 bg-zinc-800 px-2.5 py-0.5 text-[11px] font-semibold text-zinc-300">
                🔒 Private
              </span>
            )}
            <Tag
              label="step"
              count={nodes.length}
              color="#fbbf24"
            />
            <Tag
              label="skill"
              count={countOf('skill')}
              color="#38bdf8"
            />
            <Tag
              label="quest"
              count={countOf('quest')}
              color="#a78bfa"
            />
          </div>
        </div>
      </div>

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
            title="Delete roadmap"
            className={`${button} border-zinc-700 text-red-500 hover:border-red-500 disabled:opacity-50`}
          >
            {deleting ? '…' : '🗑'}
          </button>
        </div>
      ) : (
        <div className="flex shrink-0 items-center gap-2">
          <button
            onClick={() => onToggleFollow(roadmap.id)}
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
            View roadmap →
          </Link>
        </div>
      )}
    </article>
  );
}
