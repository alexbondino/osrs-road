import { NextResponse, type NextRequest } from 'next/server';
import { fetchHiscores, RSN_PATTERN } from '@/lib/hiscores';

export async function GET(request: NextRequest) {
  const player = request.nextUrl.searchParams.get('player') ?? '';
  if (!RSN_PATTERN.test(player)) {
    return NextResponse.json({ error: 'Invalid name.' }, { status: 400 });
  }
  try {
    const hiscores = await fetchHiscores(player, 60);
    return hiscores
      ? NextResponse.json(hiscores)
      : NextResponse.json(
          { error: 'That player is not on the hiscores.' },
          { status: 404 }
        );
  } catch {
    return NextResponse.json(
      { error: 'The RuneScape hiscores are not responding.' },
      { status: 502 }
    );
  }
}
