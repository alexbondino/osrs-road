'use client';

import { useCallback, useEffect, useState, type ReactNode } from 'react';
import AuthModal from '@/components/AuthModal';
import RankedList from '@/components/RankedList';
import { useAuth } from '@/hooks/useAuth';
import { loadGameData, type GameData } from '@/lib/dps/data';
import { CONTENT_WIDTH } from '@/lib/layout';
import {
  fetchCommunitySetups,
  fetchFollowedSetups,
  fetchMySetups,
  followSetup,
  unfollowSetup,
  type Setup,
} from '@/lib/setups';
import { SETUP_SOCIAL } from '@/lib/social';
import SetupRow from './SetupRow';

const plural = (count: number) => `${count} setup${count !== 1 ? 's' : ''}`;

function Section({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children?: ReactNode;
}) {
  return (
    <section
      className="mx-auto"
      style={{ width: CONTENT_WIDTH, paddingBottom: 80 }}
    >
      <div className="mb-8 border-b border-zinc-800 pb-4">
        <h2 className="text-2xl font-bold text-white">{title}</h2>
        <p className="text-zinc-500 text-sm mt-0.5">{subtitle}</p>
      </div>
      {children}
    </section>
  );
}

export default function SetupsHome() {
  const { user, loading: authLoading } = useAuth();
  const userId = user?.id;
  const [lists, setLists] = useState<{
    community: Setup[];
    mine: Setup[];
    followed: Setup[];
  } | null>(null);
  const [failed, setFailed] = useState(false);
  const [saving, setSaving] = useState(false);
  const [showSignIn, setShowSignIn] = useState(false);
  const [game, setGame] = useState<GameData | null>(null);
  // Los datos del wiki pesan: solo se bajan si hay algo que calcular
  const hasSetups =
    !!lists &&
    [lists.community, lists.mine, lists.followed].some(l => l.length > 0);

  useEffect(() => {
    if (!hasSetups) return;
    loadGameData()
      .then(setGame)
      .catch(error => console.warn('[SetupsHome]', error));
  }, [hasSetups]);

  const load = useCallback(async () => {
    try {
      const [community, mine, followed] = await Promise.all([
        fetchCommunitySetups(),
        userId ? fetchMySetups(userId) : [],
        userId ? fetchFollowedSetups(userId) : [],
      ]);
      setLists({ community, mine, followed });
      setFailed(false);
    } catch (error) {
      console.warn('[SetupsHome]', error);
      setFailed(true);
    }
  }, [userId]);

  useEffect(() => {
    if (!authLoading) load();
  }, [authLoading, load]);

  if (failed) {
    return (
      <p role="alert" className="text-sm text-red-400 text-center pb-20">
        Could not load the setups.
      </p>
    );
  }

  const followed = lists?.followed ?? [];
  const isFollowing = (id: string) => followed.some(s => s.id === id);
  const toggleFollow = async (id: string) => {
    if (!userId) return setShowSignIn(true);
    setSaving(true);
    try {
      if (isFollowing(id)) await unfollowSetup(userId, id);
      else await followSetup(userId, id);
      await load();
    } catch {
      alert('Could not update your followed setups.');
    } finally {
      setSaving(false);
    }
  };

  const list = (setups: Setup[], editable?: boolean) =>
    setups.length > 0 && (
      <RankedList
        items={setups}
        source={SETUP_SOCIAL}
        refreshKey={followed.map(s => s.id).join(',')}
        renderRow={(setup, info) => (
          <SetupRow
            key={setup.id}
            setup={setup}
            game={game}
            {...info}
            editable={editable}
            onDeleted={load}
            following={isFollowing(setup.id)}
            followBusy={saving}
            onToggleFollow={toggleFollow}
          />
        )}
      />
    );

  // Los propios ya aparecen en "My Setups"
  const others = lists?.community.filter(s => s.user_id !== userId) ?? [];

  return (
    <>
      {user && lists && (
        <>
          <Section
            title="My Setups"
            subtitle={
              lists.mine.length
                ? `${plural(lists.mine.length)} in your collection`
                : "You haven't created any setups yet"
            }
          >
            {list(lists.mine, true)}
          </Section>
          <Section
            title="Followed Setups"
            subtitle={
              followed.length
                ? `${plural(followed.length)} you follow`
                : "You aren't following any setups yet"
            }
          >
            {list(followed)}
          </Section>
        </>
      )}
      <Section
        title="Community Setups"
        subtitle={
          !lists
            ? 'Loading…'
            : others.length
              ? `${plural(others.length)} shared by adventurers`
              : 'No setups from other adventurers yet'
        }
      >
        {list(others)}
      </Section>
      {showSignIn && (
        <AuthModal
          message="Sign in to follow setups."
          onClose={() => setShowSignIn(false)}
        />
      )}
    </>
  );
}
