// Quests y diaries: los hiscores no los traen. Salen del plugin WikiSync
// de RuneLite; los puntos de cada quest, de las tablas del wiki.
export interface Progress {
  questPoints: { done: number; total: number };
  diaries: { done: number; total: number };
}

interface WikiSyncPlayer {
  quests: Record<string, number>; // 2 = completada
  achievement_diaries: Record<string, Record<string, { complete: boolean }>>;
}

const WIKI_API = 'https://oldschool.runescape.wiki/api.php?format=json';
const HEADERS = {
  'User-Agent': 'osrs-road/1.0 (github.com/alexbondino/osrs-road)',
};
const RFD = 'Recipe for Disaster';

async function wiki(params: string) {
  const res = await fetch(`${WIKI_API}&${params}`, {
    headers: HEADERS,
    next: { revalidate: 86400 },
  });
  if (!res.ok) throw new Error(`El wiki respondió ${res.status}`);
  return res.json();
}

async function fetchQuestPoints() {
  const [list, totals] = await Promise.all([
    wiki('action=parse&page=Quests/List&prop=text'),
    wiki(
      `action=expandtemplates&prop=wikitext&text=${encodeURIComponent('{{Globals|quest points}}')}`
    ),
  ]);
  const points = new Map<string, number>();
  const rows = (list.parse.text['*'] as string).matchAll(
    /<tr data-rowid="([^"]*)">([\s\S]*?)<\/tr>/g
  );
  for (const [, rowId, body] of rows) {
    const cells = [...body.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)];
    // Las tablas de quests tienen 7 columnas; la quinta son los puntos
    if (cells.length !== 7) continue;
    const name = rowId.replaceAll('&#39;', "'").replaceAll('&amp;', '&');
    points.set(name, Number(cells[4][1].trim()) || 0);
  }
  const total = Number(totals.expandtemplates.wikitext);
  if (!points.size || !total) throw new Error('Cambió el formato del wiki');
  return { points, total };
}

// null si el jugador nunca ha sincronizado con WikiSync
export async function fetchProgress(player: string): Promise<Progress | null> {
  const res = await fetch(
    `https://sync.runescape.wiki/runelite/player/${encodeURIComponent(player)}/STANDARD`,
    { headers: HEADERS, next: { revalidate: 60 } }
  );
  if (res.status === 400) return null;
  if (!res.ok) throw new Error(`WikiSync respondió ${res.status}`);
  const sync = (await res.json()) as WikiSyncPlayer;
  const { points, total } = await fetchQuestPoints();

  // Recipe for Disaster da 1 punto por cada parte, no todos al final
  let done = Object.entries(sync.quests).filter(
    ([name, state]) => name.startsWith(`${RFD} - `) && state === 2
  ).length;
  for (const [name, value] of points) {
    if (!name.startsWith(RFD) && sync.quests[name] === 2) done += value;
  }

  const tiers = Object.values(sync.achievement_diaries).flatMap(region =>
    Object.values(region)
  );

  return {
    questPoints: { done, total },
    diaries: {
      done: tiers.filter(t => t.complete).length,
      total: tiers.length,
    },
  };
}
