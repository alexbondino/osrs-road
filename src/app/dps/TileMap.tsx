import { cssColor, type Area } from '@/lib/dps/tiles';

// Una imagen de 256px por cada región de 64x64 tiles
const MAP =
  'https://raw.githubusercontent.com/mejrs/layers_osrs/master/mapsquares/-1/2';

// Vista desde arriba, con el norte hacia arriba
export default function TileMap({ area }: { area: Area }) {
  const size = (min: number, max: number) => Math.max(20, max - min + 9);
  const width = size(area.minX, area.maxX);
  const height = size(area.minY, area.maxY);
  const left = Math.floor((area.minX + area.maxX + 1 - width) / 2);
  const top = Math.ceil((area.minY + area.maxY + 1 + height) / 2);

  const squares: [number, number][] = [];
  for (let x = left >> 6; x <= (left + width - 1) >> 6; x++) {
    for (let y = (top - height) >> 6; y <= (top - 1) >> 6; y++) {
      squares.push([x, y]);
    }
  }

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={`Map with ${area.tiles.length} tile markers`}
      className="rounded-lg border border-zinc-700 bg-zinc-950"
      style={{ width: '100%', maxWidth: Math.min(480, width * 20) }}
    >
      {squares.map(([x, y]) => (
        <image
          key={`${x}_${y}`}
          href={`${MAP}/${area.plane}_${x}_${y}.png`}
          x={x * 64 - left}
          y={top - (y + 1) * 64}
          width={64}
          height={64}
          style={{ imageRendering: 'pixelated' }}
        />
      ))}
      {area.tiles.map((tile, index) => {
        const { color, opacity } = cssColor(tile.color);
        const x = tile.x - left;
        const y = top - tile.y - 1;
        return (
          <g key={index}>
            <rect
              x={x + 0.05}
              y={y + 0.05}
              width={0.9}
              height={0.9}
              fill={color}
              fillOpacity={0.25}
              stroke={color}
              strokeOpacity={opacity}
              strokeWidth={0.12}
            >
              {tile.label && <title>{tile.label}</title>}
            </rect>
            {tile.label && (
              <text
                x={x + 0.5}
                y={y + 0.65}
                textAnchor="middle"
                fontSize={0.45}
                fontWeight={700}
                fill="#fff"
                stroke="#000"
                strokeWidth={0.08}
                paintOrder="stroke"
              >
                {tile.label}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}
