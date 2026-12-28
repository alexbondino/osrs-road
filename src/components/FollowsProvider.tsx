'use client';

import { createContext, useContext, useState, type ReactNode } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { useFollowedRoadmaps } from '@/hooks/useRoadmaps';
import { followRoadmap, unfollowRoadmap, type Roadmap } from '@/lib/roadmaps';
import AuthModal from '@/components/AuthModal';

interface Follows {
  followed: Roadmap[];
  loading: boolean;
  busy: boolean;
  isFollowing: (roadmapId: string) => boolean;
  toggleFollow: (roadmapId: string) => Promise<void>;
}

const FollowsContext = createContext<Follows | null>(null);

export function useFollows() {
  const follows = useContext(FollowsContext);
  if (!follows) throw new Error('useFollows requires FollowsProvider');
  return follows;
}

export default function FollowsProvider({ children }: { children: ReactNode }) {
  const { user, loading: authLoading } = useAuth();
  const { roadmaps: followed, loading, reload } = useFollowedRoadmaps(user?.id);
  const [saving, setSaving] = useState(false);
  const [showSignIn, setShowSignIn] = useState(false);

  const isFollowing = (roadmapId: string) =>
    followed.some(r => r.id === roadmapId);

  const toggleFollow = async (roadmapId: string) => {
    if (!user) {
      setShowSignIn(true);
      return;
    }
    setSaving(true);
    try {
      if (isFollowing(roadmapId)) await unfollowRoadmap(user.id, roadmapId);
      else await followRoadmap(user.id, roadmapId);
      await reload();
    } catch {
      alert('Could not update your followed roadmaps.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <FollowsContext.Provider
      value={{
        followed,
        loading,
        busy: authLoading || loading || saving,
        isFollowing,
        toggleFollow,
      }}
    >
      {children}
      {showSignIn && (
        <AuthModal
          message="Sign in to follow roadmaps."
          onClose={() => setShowSignIn(false)}
        />
      )}
    </FollowsContext.Provider>
  );
}
