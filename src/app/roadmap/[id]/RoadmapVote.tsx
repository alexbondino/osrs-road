'use client';

import { useState } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { useRatings, type Vote } from '@/hooks/useRatings';
import AuthModal from '@/components/AuthModal';
import ThumbIcon from '@/components/ThumbIcon';
import type { SocialSource } from '@/lib/social';

interface Props {
  id: string;
  ownerId: string;
  source?: SocialSource;
  noun?: string;
}

export default function RoadmapVote({
  id,
  ownerId,
  source,
  noun = 'roadmaps',
}: Props) {
  const { user, loading } = useAuth();
  const { ratingOf, vote, available } = useRatings([id], user?.id, source);
  const [showSignIn, setShowSignIn] = useState(false);
  const [busy, setBusy] = useState(false);

  const rating = ratingOf(id);
  const isOwn = user?.id === ownerId;

  const handleVote = async (value: Vote) => {
    if (!user) {
      setShowSignIn(true);
      return;
    }
    setBusy(true);
    try {
      await vote(id, value);
    } catch {
      alert('Could not save your vote.');
    } finally {
      setBusy(false);
    }
  };

  const voteButton = (value: Vote, count: number) => {
    const down = value === -1;
    const active = rating.myVote === value;
    const label = down ? 'Thumbs down' : 'Thumbs up';
    return (
      <button
        onClick={() => handleVote(value)}
        disabled={loading || busy || isOwn || !available}
        aria-label={label}
        aria-pressed={active}
        title={isOwn ? `You can't rate your own ${noun}` : label}
        className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold transition-colors enabled:cursor-pointer enabled:hover:bg-zinc-700 disabled:cursor-not-allowed ${
          active
            ? down
              ? 'text-red-400'
              : 'text-amber-400'
            : 'text-zinc-300 disabled:text-zinc-600'
        }`}
      >
        <ThumbIcon down={down} /> {count}
      </button>
    );
  };

  return (
    <>
      <div className="flex divide-x divide-zinc-700 overflow-hidden rounded-md border border-zinc-600 bg-zinc-800">
        {voteButton(1, rating.up)}
        {voteButton(-1, rating.down)}
      </div>
      {showSignIn && (
        <AuthModal
          message={`Sign in to rate ${noun}.`}
          onClose={() => setShowSignIn(false)}
        />
      )}
    </>
  );
}
