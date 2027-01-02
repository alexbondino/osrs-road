/* eslint-disable @next/next/no-img-element */
import { notFound } from 'next/navigation';
import CreatorLink from '@/components/CreatorLink';
import { cleanTiles } from '@/lib/dps/tiles';
import { formatName, isVerified } from '@/lib/names';
import { fetchSetupById } from '@/lib/setups';
import { supabase } from '@/lib/supabase';
import CalculatorShell from '../CalculatorShell';
import DpsCalculator from '../DpsCalculator';
import TileMarkers from '../TileMarkers';
import SetupActions from './SetupActions';

export default async function ViewSetupPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const setup = await fetchSetupById(id);

  if (!setup) notFound();

  const { data: creator } = await supabase
    .from('profiles')
    .select('username, display_name, rsn_verified_at')
    .eq('id', setup.user_id)
    .maybeSingle();

  return (
    <CalculatorShell
      header={
        <div className="flex flex-wrap items-center gap-4">
          {setup.thumbnail_url && (
            <img
              src={setup.thumbnail_url}
              alt=""
              style={{
                width: 48,
                height: 48,
                objectFit: 'contain',
              }}
            />
          )}
          <div style={{ flex: '1 1 200px', minWidth: 0 }}>
            <h1 className="truncate text-2xl font-bold text-white">
              {setup.name}
            </h1>
            {creator && (
              <p className="text-xs text-zinc-500">
                Created by:{' '}
                <CreatorLink
                  userId={setup.user_id}
                  name={formatName(creator.display_name)}
                  verified={isVerified(creator)}
                />
              </p>
            )}
            <p className="text-xs text-zinc-500">
              Changes you make here are not saved.
            </p>
          </div>
          <SetupActions setupId={setup.id} ownerId={setup.user_id} />
        </div>
      }
    >
      <DpsCalculator
        saved={setup.data}
        setupName={setup.name}
        fixedMonster
      />
      <TileMarkers tiles={cleanTiles(setup.data?.tiles)} />
    </CalculatorShell>
  );
}
