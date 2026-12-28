'use client';

/* eslint-disable @next/next/no-img-element */
import { useEffect, useState } from 'react';
import type { Hiscores, HiscoreSkill } from '@/lib/hiscores';
import type { Progress } from '@/lib/progress';
import { supabase } from '@/lib/supabase';

// Orden de la pestaña de skills del juego, fila por fila
const SKILL_ORDER = [
  'Attack',
  'Hitpoints',
  'Mining',
  'Strength',
  'Agility',
  'Smithing',
  'Defence',
  'Herblore',
  'Fishing',
  'Ranged',
  'Thieving',
  'Cooking',
  'Prayer',
  'Crafting',
  'Firemaking',
  'Magic',
  'Fletching',
  'Woodcutting',
  'Runecraft',
  'Slayer',
  'Farming',
  'Construction',
  'Hunter',
  'Sailing',
];

const hiscoreIcon = (name: string) =>
  `https://www.runescape.com/img/rsp777/game_icon_${name
    .toLowerCase()
    .replace(/[^a-z]/g, '')}.png`;

const format = (n: number) => Math.max(n, 0).toLocaleString('en-US');

const AMBER = '#fbbf24';
const MUTED = '#71717a';

const tile = {
  background: '#18181b',
  border: '1px solid #27272a',
  borderRadius: 8,
};

const panel = {
  background: '#0f0f11',
  border: '1px solid #27272a',
  borderRadius: 14,
  padding: 16,
};

const heading = {
  color: '#fff',
  fontSize: 14,
  fontWeight: 600,
  margin: '0 0 12px',
};

function SkillTile({ skill, icon }: { skill: HiscoreSkill; icon?: string }) {
  // Sin ranking los hiscores devuelven 1, pero Hitpoints parte en 10
  const level = Math.max(skill.level, skill.name === 'Hitpoints' ? 10 : 1);
  const number = {
    position: 'absolute' as const,
    color: AMBER,
    fontSize: 17,
    fontWeight: 700,
    lineHeight: '18px',
    fontVariantNumeric: 'tabular-nums',
  };
  return (
    <div
      title={`${skill.name}: ${format(skill.xp)} XP`}
      style={{ ...tile, position: 'relative', height: 58 }}
    >
      {icon && (
        <img
          src={icon}
          alt={skill.name}
          style={{
            position: 'absolute',
            left: 14,
            top: 13,
            width: 30,
            height: 30,
            objectFit: 'contain',
            imageRendering: 'pixelated',
          }}
        />
      )}
      {/* Diagonal entre nivel actual y nivel base */}
      <span
        aria-hidden
        style={{
          position: 'absolute',
          right: 30,
          top: 12,
          width: 1,
          height: 34,
          background: '#52525b',
          transform: 'rotate(35deg)',
        }}
      />
      <span style={{ ...number, right: 34, top: 11 }}>{level}</span>
      <span style={{ ...number, right: 10, top: 29 }}>{level}</span>
    </div>
  );
}

function IconGrid({
  title,
  rows,
}: {
  title: string;
  rows: { name: string; score: number }[];
}) {
  return (
    <div style={panel}>
      <h3 style={heading}>{title}</h3>
      <div
        style={{
          display: 'grid',
          gap: 6,
          gridTemplateColumns: 'repeat(auto-fill, minmax(84px, 1fr))',
        }}
      >
        {rows.map(r => (
          <div
            key={r.name}
            title={`${r.name}: ${r.score > 0 ? format(r.score) : 'unranked'}`}
            style={{
              ...tile,
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              padding: '6px 10px',
            }}
          >
            <img
              src={hiscoreIcon(r.name)}
              alt={r.name}
              loading="lazy"
              style={{
                width: 26,
                height: 26,
                objectFit: 'contain',
                imageRendering: 'pixelated',
                opacity: r.score > 0 ? 1 : 0.25,
              }}
            />
            <span
              style={{
                color: r.score > 0 ? '#fff' : '#52525b',
                fontSize: 13,
                fontWeight: 700,
              }}
            >
              {r.score > 0 ? format(r.score) : '--'}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

function ProgressTotals({ rsn }: { rsn: string }) {
  const [result, setResult] = useState<
    { data: Progress } | { error: string } | null
  >(null);

  useEffect(() => {
    let stale = false;
    fetch(`/api/progress?player=${encodeURIComponent(rsn)}`)
      .then(async res => {
        const body = await res.json();
        if (!stale) {
          setResult(res.ok ? { data: body } : { error: body.error });
        }
      })
      .catch(() => {
        if (!stale) setResult({ error: 'Could not load quests and diaries.' });
      });
    return () => {
      stale = true;
    };
  }, [rsn]);

  const data = result && 'data' in result ? result.data : null;

  return (
    <>
      <div
        style={{
          display: 'grid',
          gap: 6,
          gridTemplateColumns: '1fr 1fr',
          marginTop: 6,
        }}
      >
        {[
          ['Quest points', data?.questPoints],
          ['Achievement diaries', data?.diaries],
        ].map(([label, value]) => {
          const count = typeof value === 'object' ? value : null;
          return (
            <div
              key={String(label)}
              style={{ ...tile, padding: 10, textAlign: 'center' }}
            >
              <p style={{ color: MUTED, fontSize: 12 }}>{String(label)}</p>
              <p style={{ color: '#fff', fontSize: 16, fontWeight: 700 }}>
                <span style={{ color: AMBER }}>{count?.done ?? '--'}</span>
                {' / '}
                {count?.total ?? '--'}
              </p>
            </div>
          );
        })}
      </div>
      {result && 'error' in result && (
        <p style={{ color: MUTED, fontSize: 12, marginTop: 8 }}>
          {result.error}
        </p>
      )}
    </>
  );
}

export default function HiscoresView({ rsn }: { rsn: string }) {
  const [result, setResult] = useState<
    { data: Hiscores } | { error: string } | null
  >(null);
  const [icons, setIcons] = useState<Record<string, string>>({});

  useEffect(() => {
    let stale = false;
    fetch(`/api/hiscores?player=${encodeURIComponent(rsn)}`)
      .then(async res => {
        const body = await res.json();
        if (!stale) {
          setResult(res.ok ? { data: body } : { error: body.error });
        }
      })
      .catch(() => {
        if (!stale) setResult({ error: 'Could not load the stats.' });
      });
    return () => {
      stale = true;
    };
  }, [rsn]);

  useEffect(() => {
    supabase
      .from('skills')
      .select('name, icon_url')
      .then(({ data }) => {
        setIcons(
          Object.fromEntries((data ?? []).map(s => [s.name, s.icon_url]))
        );
      });
  }, []);

  if (!result) return <p className="text-sm text-zinc-500">Loading stats…</p>;
  if ('error' in result) {
    return <p className="text-sm text-red-400">{result.error}</p>;
  }

  const { skills, activities } = result.data;
  const byName = Object.fromEntries(skills.map(s => [s.name, s]));
  // Los hiscores listan los bosses después de "Collections Logged"
  const logIndex = activities.findIndex(a => a.name === 'Collections Logged');
  const bosses = activities.slice(logIndex + 1);
  const clues = activities.filter(a => a.name.startsWith('Clue Scrolls'));
  const totals = [
    ['Total XP', byName.Overall?.xp],
    ['Collection log', activities[logIndex]?.score],
  ] as const;

  return (
    <div className="flex flex-wrap items-start" style={{ gap: 16 }}>
      <div style={{ ...panel, width: 360, maxWidth: '100%' }}>
        <h3 style={heading}>Skills</h3>
        <div
          style={{
            display: 'grid',
            gap: 6,
            gridTemplateColumns: 'repeat(3, 1fr)',
          }}
        >
          {SKILL_ORDER.map(
            name =>
              byName[name] && (
                <SkillTile key={name} skill={byName[name]} icon={icons[name]} />
              )
          )}
        </div>
        <p
          style={{
            ...tile,
            marginTop: 6,
            padding: 12,
            textAlign: 'center',
            color: '#fff',
            fontSize: 16,
            fontWeight: 700,
          }}
        >
          Total level:{' '}
          <span style={{ color: AMBER }}>
            {Math.max(byName.Overall?.level ?? 0, 0)}
          </span>
        </p>
        <ProgressTotals rsn={rsn} />
        <div style={{ marginTop: 6 }}>
          {totals.map(([label, value]) => (
            <p
              key={label}
              className="flex justify-between"
              style={{ fontSize: 13, padding: '10px 4px 0' }}
            >
              <span style={{ color: MUTED }}>{label}</span>
              <span style={{ color: '#fff', fontWeight: 600 }}>
                {format(value ?? 0)}
              </span>
            </p>
          ))}
        </div>
      </div>

      <div className="flex flex-col" style={{ flex: '1 1 360px', gap: 16 }}>
        <IconGrid title="Boss kills" rows={bosses} />
        <IconGrid title="Clue scrolls" rows={clues} />
      </div>
    </div>
  );
}
