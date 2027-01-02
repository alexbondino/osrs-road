'use client';

import { useState } from 'react';
import type { Loadout } from '@/lib/dps/calc';
import type { Inventory, InventoryItem } from '@/lib/dps/inventory';
import { inventorySetup } from '@/lib/dps/inventorySetup';
import { supabase } from '@/lib/supabase';
import { field, IconButton, Warning } from './ui';

const EXPORT_ICON =
  'M12 15V3M8 7l4-4 4 4M5 12v8a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-8';
const CHECK_ICON = 'M5 13l4 4L19 7';

// El inventario guarda nombres; el plugin necesita los IDs del juego
async function fetchIds(items: InventoryItem[]) {
  const names = [...new Set(items.map(item => item.name))];
  const { data, error } = await supabase
    .from('items')
    .select('id, name, icon_url')
    .in('name', names)
    // Entre nombres repetidos, el ID más bajo es el ítem normal
    .order('id');
  if (error) throw error;

  return (item: InventoryItem) => {
    const rows = data.filter(row => row.name === item.name);
    const sameIcon = rows.find(
      row =>
        decodeURIComponent(row.icon_url?.split('/').pop() ?? '') === item.image
    );
    return (sameIcon ?? rows[0])?.id as number | undefined;
  };
}

export default function ExportSetup({
  name,
  loadout,
  inventory,
}: {
  name: string;
  loadout: Loadout;
  inventory: Inventory;
}) {
  const [status, setStatus] = useState<'busy' | 'copied' | 'failed' | null>(
    null
  );
  // Para copiar a mano si el navegador no deja
  const [text, setText] = useState('');
  const [missing, setMissing] = useState<string[]>([]);

  const items = inventory.flatMap(item =>
    item ? [item, ...(item.runes ?? []).filter(rune => !!rune)] : []
  );
  const empty = !items.length && !Object.keys(loadout).length;

  const copy = async () => {
    setStatus('busy');
    setText('');
    setMissing([]);
    let setup = '';
    try {
      const idOf = await fetchIds(items);
      setMissing([
        ...new Set(items.filter(i => !idOf(i)).map(item => item.name)),
      ]);
      setup = inventorySetup(name, loadout, inventory, idOf);
      await navigator.clipboard.writeText(setup);
      setStatus('copied');
      // Da tiempo a leer dónde pegarlo
      setTimeout(() => setStatus(null), 8000);
    } catch (error) {
      console.error('[ExportSetup]', error);
      setText(setup);
      setStatus('failed');
    }
  };

  const copied = status === 'copied';
  const notes = copied || status === 'failed' || missing.length > 0;

  return (
    <>
      <IconButton
        label={
          empty
            ? 'Inventory Setups import: add gear or items first'
            : 'Copy Inventory Setups import (RuneLite)'
        }
        tooltip
        path={copied ? CHECK_ICON : EXPORT_ICON}
        onClick={copy}
        disabled={empty || status === 'busy'}
        className={copied ? 'text-green-400' : 'hover:text-white'}
      />
      {/* Va en su propia línea, bajo los botones del set */}
      {notes && (
        <div
          role="status"
          className="flex flex-col gap-2"
          style={{ order: 1, flexBasis: '100%' }}
        >
          {copied && (
            <p className="text-center text-xs text-green-400">
              Copied! In RuneLite, open Inventory Setups, click import, choose
              &quot;Import setup&quot; and paste.
            </p>
          )}
          {missing.length > 0 && (
            <Warning text={`Left out (unknown item): ${missing.join(', ')}`} />
          )}
          {status === 'failed' &&
            (text ? (
              <textarea
                readOnly
                value={text}
                rows={3}
                aria-label="Inventory setup"
                onFocus={e => e.target.select()}
                className={field}
                style={{ width: '100%', fontFamily: 'monospace' }}
              />
            ) : (
              <Warning text="Could not build the setup. Try again." />
            ))}
        </div>
      )}
    </>
  );
}
