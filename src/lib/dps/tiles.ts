// Marcadores en el formato de "Ground Markers" de RuneLite
export interface Tile {
  regionId: number;
  regionX: number;
  regionY: number;
  z: number;
  color?: string;
  label?: string;
}

export const MAX_TILES = 500;

// #RRGGBB, o #AARRGGBB como exporta RuneLite
const COLOR = /^#([0-9a-f]{6}|[0-9a-f]{8})$/i;

const within = (value: unknown, max: number) =>
  Number.isInteger(value) && (value as number) >= 0 && (value as number) <= max;

// Lo pegado o guardado puede traer cualquier cosa: solo pasa lo conocido
export function cleanTiles(value: unknown): Tile[] {
  if (!Array.isArray(value)) return [];
  return (value as Partial<Tile>[])
    .filter(
      t =>
        within(t?.regionId, 65535) &&
        within(t.regionX, 63) &&
        within(t.regionY, 63) &&
        within(t.z, 3)
    )
    .slice(0, MAX_TILES)
    .map(t => ({
      regionId: t.regionId!,
      regionX: t.regionX!,
      regionY: t.regionY!,
      z: t.z!,
      ...(typeof t.color === 'string' && COLOR.test(t.color)
        ? { color: t.color }
        : {}),
      ...(typeof t.label === 'string' && t.label
        ? { label: t.label.slice(0, 40) }
        : {}),
    }));
}

/** null si el texto no son marcadores */
export function parseTiles(text: string): Tile[] | null {
  if (!text.trim()) return [];
  try {
    const value: unknown = JSON.parse(text);
    const tiles = cleanTiles(value);
    return tiles.length || (Array.isArray(value) && !value.length)
      ? tiles
      : null;
  } catch {
    return null;
  }
}

export function cssColor(color = '#ffffff00') {
  if (color.length === 7) return { color, opacity: 1 };
  return {
    color: `#${color.slice(3)}`,
    // Un marcador transparente igual tiene que verse
    opacity: Math.max(0.4, parseInt(color.slice(1, 3), 16) / 255),
  };
}

export interface PlacedTile extends Tile {
  x: number;
  y: number;
}

export interface Area {
  plane: number;
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  tiles: PlacedTile[];
}

// Junta los marcadores cercanos para dibujar cada zona por separado
export function tileAreas(tiles: Tile[]): Area[] {
  const areas: Area[] = [];
  for (const tile of tiles) {
    const x = (tile.regionId >> 8) * 64 + tile.regionX;
    const y = (tile.regionId & 255) * 64 + tile.regionY;
    const placed = { ...tile, x, y };
    const area = areas.find(
      a =>
        a.plane === tile.z &&
        x >= a.minX - 32 &&
        x <= a.maxX + 32 &&
        y >= a.minY - 32 &&
        y <= a.maxY + 32
    );
    if (!area) {
      areas.push({
        plane: tile.z,
        minX: x,
        maxX: x,
        minY: y,
        maxY: y,
        tiles: [placed],
      });
      continue;
    }
    area.minX = Math.min(area.minX, x);
    area.maxX = Math.max(area.maxX, x);
    area.minY = Math.min(area.minY, y);
    area.maxY = Math.max(area.maxY, y);
    area.tiles.push(placed);
  }
  return areas;
}
