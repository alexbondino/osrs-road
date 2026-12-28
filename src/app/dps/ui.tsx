export const panel = {
  background: '#0f0f11',
  border: '1px solid #27272a',
  borderRadius: 14,
  padding: 16,
  display: 'flex',
  flexDirection: 'column' as const,
  gap: 12,
};

export const tile = {
  background: '#18181b',
  border: '1px solid #27272a',
  borderRadius: 8,
};

export const heading = { color: '#fff', fontSize: 14, fontWeight: 600 };

export const field =
  'rounded-md border border-zinc-600 bg-zinc-800 px-3 py-2 text-sm text-white focus:border-amber-500 focus:outline-none';

export function Warning({ text }: { text: string }) {
  return (
    <p
      role="alert"
      className="text-xs text-amber-500"
      style={{ textAlign: 'center' }}
    >
      {text}
    </p>
  );
}

export function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div style={{ ...tile, padding: 10, textAlign: 'center' }}>
      <p className="text-xs text-zinc-500">{label}</p>
      <p style={{ color: '#fff', fontSize: 16, fontWeight: 700 }}>{value}</p>
    </div>
  );
}
