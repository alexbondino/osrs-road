// Prueba que el usuario controla una cuenta de RS sin pedir contraseña:
// POST sortea un skill y PUT comprueba que subió su experiencia.
import { randomInt } from 'crypto';
import { createClient } from '@supabase/supabase-js';
import { NextResponse, type NextRequest } from 'next/server';
import { fetchHiscores } from '@/lib/hiscores';

const CHALLENGE_MINUTES = 30;

const fail = (error: string, status: number) =>
  NextResponse.json({ error }, { status });

async function loadContext(request: NextRequest) {
  const serviceKey = process.env.SUPABASE_SERVICE_KEY;
  if (!serviceKey) return fail('Verification is not configured.', 503);

  const admin = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    serviceKey,
    { auth: { persistSession: false, autoRefreshToken: false } }
  );
  const token = request.headers.get('authorization')?.replace(/^Bearer /, '');
  if (!token) return fail('Sign in first.', 401);
  const { data } = await admin.auth.getUser(token);
  if (!data.user) return fail('Sign in first.', 401);

  const { data: profile } = await admin
    .from('profiles')
    .select('rsn')
    .eq('id', data.user.id)
    .single();
  if (!profile?.rsn) return fail('Save your RuneScape name first.', 400);

  const { data: challenge } = await admin
    .from('rsn_challenges')
    .select('rsn, skill, xp, expires_at')
    .eq('user_id', data.user.id)
    .maybeSingle();
  const active =
    challenge &&
    challenge.rsn === profile.rsn &&
    Date.parse(challenge.expires_at) > Date.now()
      ? challenge
      : null;

  return { admin, userId: data.user.id, rsn: profile.rsn as string, active };
}

export async function POST(request: NextRequest) {
  const context = await loadContext(request);
  if (context instanceof NextResponse) return context;
  const { admin, userId, rsn, active } = context;

  // Mientras no venza no se vuelve a sortear
  if (active) return NextResponse.json({ skill: active.skill });

  const hiscores = await fetchHiscores(rsn).catch(() => null);
  if (!hiscores) return fail('Could not find that player on the hiscores.', 404);

  const eligible = hiscores.skills.filter(
    s => s.name !== 'Overall' && s.xp > 0 && s.xp < 200_000_000
  );
  if (!eligible.length) return fail('No skill available to verify.', 400);

  const skill = eligible[randomInt(eligible.length)];
  const { error } = await admin.from('rsn_challenges').upsert({
    user_id: userId,
    rsn,
    skill: skill.name,
    xp: skill.xp,
    expires_at: new Date(
      Date.now() + CHALLENGE_MINUTES * 60_000
    ).toISOString(),
  });
  if (error) return fail('Could not start the verification.', 500);

  return NextResponse.json({ skill: skill.name });
}

export async function PUT(request: NextRequest) {
  const context = await loadContext(request);
  if (context instanceof NextResponse) return context;
  const { admin, userId, rsn, active } = context;
  if (!active) return fail('The challenge expired. Start again.', 400);

  const hiscores = await fetchHiscores(rsn).catch(() => null);
  const skill = hiscores?.skills.find(s => s.name === active.skill);
  if (!skill) return fail('The RuneScape hiscores are not responding.', 502);
  if (skill.xp <= active.xp) {
    return fail(
      `No new ${active.skill} XP yet. Log out of the game and try again in a minute.`,
      409
    );
  }

  const { error } = await admin.rpc('verify_rsn', {
    target: userId,
    name: rsn,
  });
  if (error) return fail('Could not save the verification.', 500);
  return NextResponse.json({ verified: true });
}
