'use client';

import Link from 'next/link';
import { useAuth } from '@/hooks/useAuth';
import VerifiedIcon from '@/components/VerifiedIcon';

interface Props {
  userId: string;
  name: string;
  verified: boolean;
}

// relative + zIndex: en las filas, el enlace queda sobre el que cubre la zona
export default function CreatorLink({ userId, name, verified }: Props) {
  const { user } = useAuth();
  const mine = user?.id === userId;

  return (
    <>
      <Link
        href={mine ? '/profile' : `/profile/${userId}`}
        className="relative font-semibold text-amber-400 hover:underline"
        style={{ zIndex: 2 }}
      >
        {verified && <VerifiedIcon />}
        {name}
      </Link>
      {mine && !verified && (
        <>
          {' · '}
          <Link
            href="/profile"
            className="relative underline hover:text-white"
            style={{ zIndex: 2 }}
          >
            Click here to verify account
          </Link>
        </>
      )}
    </>
  );
}
