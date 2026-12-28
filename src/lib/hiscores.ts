export const RSN_PATTERN = /^[A-Za-z0-9 _-]{1,12}$/;

export interface HiscoreSkill {
  name: string;
  rank: number;
  level: number;
  xp: number;
}

export interface Hiscores {
  skills: HiscoreSkill[];
  activities: { name: string; rank: number; score: number }[];
}

// Solo desde el servidor: Jagex no permite pedirlo desde el navegador (CORS).
// null si el jugador no aparece en los hiscores.
export async function fetchHiscores(
  player: string,
  cacheSeconds = 0
): Promise<Hiscores | null> {
  const res = await fetch(
    `https://secure.runescape.com/m=hiscore_oldschool/index_lite.json?player=${encodeURIComponent(player)}`,
    cacheSeconds
      ? { next: { revalidate: cacheSeconds } }
      : { cache: 'no-store' }
  );
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`Hiscores respondió ${res.status}`);
  return (await res.json()) as Hiscores;
}
