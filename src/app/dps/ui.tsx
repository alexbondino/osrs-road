'use client';

import { useState } from 'react';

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

export function IconButton({
  label,
  path,
  onClick,
  className,
  disabled,
  tooltip,
}: {
  label: string;
  path: string;
  onClick: () => void;
  className: string;
  disabled?: boolean;
  // Muestra el texto al instante, sin esperar el del navegador
  tooltip?: boolean;
}) {
  const [shown, setShown] = useState(false);
  const button = (
    <button
      type="button"
      title={tooltip ? undefined : label}
      aria-label={label}
      onClick={onClick}
      disabled={disabled}
      className={`cursor-pointer rounded-md border border-zinc-600 text-zinc-300 hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-40 ${className}`}
      style={{ padding: 6 }}
    >
      <svg
        width={16}
        height={16}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden
      >
        <path d={path} />
      </svg>
    </button>
  );
  if (!tooltip) return button;

  // Con estado y estilos en línea: no depende de clases nuevas de Tailwind
  return (
    <span
      // Eventos de puntero: también llegan con el botón deshabilitado
      onPointerEnter={() => setShown(true)}
      onPointerLeave={() => setShown(false)}
      onFocus={e => setShown(e.target.matches(':focus-visible'))}
      onBlur={() => setShown(false)}
      style={{ position: 'relative', display: 'flex' }}
    >
      {button}
      {shown && (
        <span
          aria-hidden
          style={{
            position: 'absolute',
            right: 0,
            bottom: '100%',
            marginBottom: 6,
            zIndex: 10,
            padding: '4px 8px',
            border: '1px solid #52525b',
            borderRadius: 6,
            background: '#27272a',
            color: '#fff',
            fontSize: 12,
            whiteSpace: 'nowrap',
            pointerEvents: 'none',
          }}
        >
          {label}
        </span>
      )}
    </span>
  );
}
