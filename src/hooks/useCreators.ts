'use client';

import { useEffect, useState } from 'react';
import { formatName, isVerified } from '@/lib/names';
import { supabase } from '@/lib/supabase';

export interface Creator {
  name: string;
  verified: boolean;
}

export function useCreators(userIds: string[]) {
  const [creators, setCreators] = useState<Record<string, Creator>>({});
  const key = [...new Set(userIds)].sort().join(',');

  useEffect(() => {
    if (!key) return;
    supabase
      .from('profiles')
      .select('id, username, display_name, rsn_verified_at')
      .in('id', key.split(','))
      .then(({ data }) => {
        setCreators(
          Object.fromEntries(
            (data ?? []).map(p => [
              p.id,
              { name: formatName(p.display_name), verified: isVerified(p) },
            ])
          )
        );
      });
  }, [key]);

  return { creatorOf: (userId: string) => creators[userId] ?? null };
}
