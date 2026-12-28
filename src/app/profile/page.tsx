'use client';

import { useState } from 'react';
import ProtectedPage from '@/components/ProtectedPage';
import { useAuth } from '@/hooks/useAuth';
import { CONTENT_WIDTH } from '@/lib/layout';
import { formatName } from '@/lib/names';
import ProfileDescription from './ProfileDescription';
import RuneScapeSection from './RuneScapeSection';

export default function ProfilePage() {
  const { user } = useAuth();
  const [name, setName] = useState<string | null>(null);

  return (
    <ProtectedPage>
      <main className="min-h-screen bg-zinc-950">
        <div
          className="mx-auto"
          style={{ width: CONTENT_WIDTH, padding: '48px 0 96px' }}
        >
          <div
            className="border-b border-zinc-800"
            style={{ marginBottom: 32, paddingBottom: 16 }}
          >
            <h1 className="text-2xl font-bold text-white">
              {name ? formatName(name) : 'Profile'}
            </h1>
            <p className="mt-0.5 text-sm text-zinc-500">{user?.email}</p>
            {user && <ProfileDescription userId={user.id} />}
          </div>
          {user && (
            <RuneScapeSection userId={user.id} onNameChange={setName} />
          )}
        </div>
      </main>
    </ProtectedPage>
  );
}
