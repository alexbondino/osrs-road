'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import RoadmapVote from '@/app/roadmap/[id]/RoadmapVote';
import { useAuth } from '@/hooks/useAuth';
import {
  checkIsFollowingSetup,
  followSetup,
  unfollowSetup,
} from '@/lib/setups';
import { SETUP_SOCIAL } from '@/lib/social';

export default function SetupActions({
  setupId,
  ownerId,
}: {
  setupId: string;
  ownerId: string;
}) {
  const { user } = useAuth();
  const userId = user?.id;
  const isOwner = userId === ownerId;
  // null mientras no se sabe
  const [following, setFollowing] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!userId) return;
    checkIsFollowingSetup(userId, setupId).then(setFollowing);
  }, [userId, setupId]);

  const toggle = async () => {
    if (!userId) return;
    setBusy(true);
    try {
      if (following) await unfollowSetup(userId, setupId);
      else await followSetup(userId, setupId);
      setFollowing(!following);
    } catch {
      alert('Could not update your followed setups.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex items-center gap-2">
      <RoadmapVote
        id={setupId}
        ownerId={ownerId}
        source={SETUP_SOCIAL}
        noun="setups"
      />
      {user && !isOwner && following !== null && (
        <button
          onClick={toggle}
          disabled={busy}
          className="cursor-pointer rounded-md border border-zinc-600 bg-zinc-800 px-3 py-1.5 text-xs font-semibold text-zinc-200 hover:border-amber-500 hover:text-amber-400"
        >
          {busy ? '…' : following ? '✓ Saved' : '+ Save to my list'}
        </button>
      )}
      {isOwner && (
        <Link
          href={`/dps/${setupId}/edit`}
          className="rounded-md bg-amber-500 px-3 py-1.5 text-xs font-semibold text-zinc-900 hover:bg-amber-400"
        >
          Edit Setup
        </Link>
      )}
    </div>
  );
}
