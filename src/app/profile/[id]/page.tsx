import { notFound } from 'next/navigation';
import { CONTENT_WIDTH } from '@/lib/layout';
import { formatName, isVerified } from '@/lib/names';
import { supabase } from '@/lib/supabase';
import HiscoresView from '../HiscoresView';

interface Props {
  params: Promise<{ id: string }>;
}

// Perfil público, solo lectura
export default async function PublicProfilePage({ params }: Props) {
  const { id } = await params;
  const { data: profile } = await supabase
    .from('profiles')
    // '*': el perfil sigue cargando aunque falte la columna description
    .select('*')
    .eq('id', id)
    .maybeSingle();

  if (!profile) notFound();

  // Puede estar mirando otra cuenta: se muestra la verificada, que da su nombre
  const usesCurrent = profile.rsn_verified_at !== null;
  const verified = isVerified(profile);
  const account: string | null =
    verified && !usesCurrent ? profile.display_name : profile.rsn;

  return (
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
            {formatName(profile.display_name)}
          </h1>
          {profile.description && (
            <p
              className="text-sm text-zinc-300"
              style={{
                margin: '8px 0',
                maxWidth: 560,
                whiteSpace: 'pre-wrap',
                overflowWrap: 'anywhere',
              }}
            >
              {profile.description}
            </p>
          )}
          <p
            className={`text-sm font-semibold ${
              verified ? 'text-emerald-400' : 'text-zinc-500'
            }`}
            style={{ marginTop: 4 }}
          >
            {verified
              ? '✓ Verified OSRS account'
              : 'OSRS account not verified'}
          </p>
          {account && account !== profile.display_name && (
            <p className="text-sm text-zinc-500" style={{ marginTop: 4 }}>
              RuneScape name: {formatName(account)}
            </p>
          )}
        </div>
        {account ? (
          <HiscoresView rsn={account} />
        ) : (
          <p className="text-sm text-zinc-500">
            This player has not added a RuneScape account yet.
          </p>
        )}
      </div>
    </main>
  );
}
