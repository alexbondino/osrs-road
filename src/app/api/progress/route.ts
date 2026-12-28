import { NextResponse, type NextRequest } from 'next/server';
import { RSN_PATTERN } from '@/lib/hiscores';
import { fetchProgress } from '@/lib/progress';

export async function GET(request: NextRequest) {
  const player = request.nextUrl.searchParams.get('player') ?? '';
  if (!RSN_PATTERN.test(player)) {
    return NextResponse.json({ error: 'Invalid name.' }, { status: 400 });
  }
  try {
    const progress = await fetchProgress(player);
    return progress
      ? NextResponse.json(progress)
      : NextResponse.json(
          {
            error:
              'Enable the WikiSync plugin in RuneLite and log in to show quests and diaries.',
          },
          { status: 404 }
        );
  } catch {
    return NextResponse.json(
      { error: 'Could not load quests and diaries.' },
      { status: 502 }
    );
  }
}
