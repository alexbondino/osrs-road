'use client';

import { useState } from 'react';
import type { Loadout } from '@/lib/dps/calc';
import type { Item } from '@/lib/dps/data';
import type { Inventory, InventoryItem } from '@/lib/dps/inventory';
import {
  fromInventorySetup,
  readInventorySetup,
} from '@/lib/dps/inventorySetup';
import { supabase } from '@/lib/supabase';
import { field, IconButton, Warning } from './ui';

const IMPORT_ICON =
  'M12 3v12M8 11l4 4 4-4M5 12v8a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-8';

// El plugin solo trae IDs; el inventario guarda nombre e imagen
async function fetchItems(ids: number[]) {
  const { data, error } = await supabase
    .from('items')
    .select('id, name, icon_url')
    .in('id', ids);
  if (error) throw error;

  const found = new Map<number, InventoryItem>();
  for (const { id, name, icon_url } of data) {
    const file = icon_url?.split('/').pop();
    if (file) found.set(id, { name, image: decodeURIComponent(file) });
  }
  return found;
}

export default function ImportSetup({
  items,
  onImport,
}: {
  items: Item[];
  onImport: (loadout: Loadout, inventory: Inventory) => void;
}) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [missing, setMissing] = useState<string[]>([]);

  const load = async (text: string) => {
    setError('');
    setMissing([]);
    if (!text.trim()) return;
    const pasted = readInventorySetup(text);
    if (!pasted) {
      return setError('That is not an Inventory Setups export of one setup.');
    }
    setBusy(true);
    try {
      const ids = [...pasted.inv, ...pasted.eq, ...pasted.rp].filter(
        id => id !== null
      );
      const found = await fetchItems([...new Set(ids)]);
      const result = fromInventorySetup(pasted, items, found);
      onImport(result.loadout, result.inventory);
      setMissing(result.missing);
      setOpen(false);
    } catch (error) {
      console.error('[ImportSetup]', error);
      setError('Could not import the setup. Try again.');
    }
    setBusy(false);
  };

  return (
    <>
      <IconButton
        label="Import: paste a setup from Inventory Setups (RuneLite)"
        tooltip
        path={IMPORT_ICON}
        onClick={() => {
          setOpen(!open);
          setError('');
          setMissing([]);
        }}
        className="hover:text-white"
      />
      {/* Va en su propia línea, bajo los botones del set */}
      {(open || missing.length > 0) && (
        <div
          role="status"
          className="flex flex-col gap-2"
          style={{ order: 1, flexBasis: '100%' }}
        >
          {open && (
            <textarea
              autoFocus
              rows={3}
              disabled={busy}
              aria-label="Inventory Setups export"
              placeholder="Export a setup in RuneLite's Inventory Setups and paste it here. It replaces this set's gear and inventory."
              onChange={e => load(e.target.value)}
              className={field}
              style={{ width: '100%', fontFamily: 'monospace' }}
            />
          )}
          {error && <Warning text={error} />}
          {missing.length > 0 && (
            <Warning text={`Left out (unknown item): ${missing.join(', ')}`} />
          )}
        </div>
      )}
    </>
  );
}
