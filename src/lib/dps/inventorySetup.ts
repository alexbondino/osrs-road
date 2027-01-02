// Export de un set para el plugin Inventory Setups de RuneLite
import type { Loadout } from './calc';
import type { Slot } from './data';
import {
  INVENTORY_SIZE,
  pouchSize,
  type Inventory,
  type InventoryItem,
} from './inventory';

// index: lugar en la lista de equipo del juego. bank: posición en el banco,
// que tiene 8 columnas
const EQUIPMENT: Record<Slot, { index: number; bank: number }> = {
  head: { index: 0, bank: 1 },
  cape: { index: 1, bank: 8 },
  neck: { index: 2, bank: 9 },
  ammo: { index: 13, bank: 10 },
  weapon: { index: 3, bank: 16 },
  body: { index: 4, bank: 17 },
  shield: { index: 5, bank: 18 },
  legs: { index: 7, bank: 25 },
  hands: { index: 9, bank: 32 },
  feet: { index: 10, bank: 33 },
  ring: { index: 12, bank: 34 },
};

// Fila justo bajo el equipo
const RUNES_AT = 40;
const BANK_SIZE = 56;
const EQUIPMENT_SIZE = 14;
// El plugin muestra siempre 4 casillas de runas
const POUCH_SLOTS = 4;
const MAX_NAME = 50;

type Entry = { id: number } | null;

export function inventorySetup(
  name: string,
  loadout: Loadout,
  inventory: Inventory,
  idOf: (item: InventoryItem) => number | undefined
) {
  const layout = Array<number>(BANK_SIZE).fill(-1);
  const place = (id: number | undefined, position: number): Entry => {
    if (id === undefined) return null;
    layout[position] = id;
    return { id };
  };

  const eq = Array<Entry>(EQUIPMENT_SIZE).fill(null);
  for (const [slot, { index, bank }] of Object.entries(EQUIPMENT)) {
    eq[index] = place(loadout[slot as Slot]?.id, bank);
  }

  // El inventario va a la derecha, en las columnas 5 a 8
  const inv = Array.from({ length: INVENTORY_SIZE }, (_, i) => {
    const item = inventory[i];
    return item
      ? place(idOf(item), Math.floor(i / 4) * 8 + 4 + (i % 4))
      : null;
  });

  const pouch = inventory.find(item => item && pouchSize(item.name));
  const rp = pouch
    ? Array.from({ length: POUCH_SLOTS }, (_, i) => {
        const rune = pouch.runes?.[i];
        return rune ? place(idOf(rune), RUNES_AT + i) : null;
      })
    : null;

  return JSON.stringify({
    setup: {
      inv,
      eq,
      rp,
      name: name.slice(0, MAX_NAME),
      hc: { value: -65536, falpha: 0 },
      // Filtra el banco al abrir el setup, para que se vea el orden
      fb: true,
    },
    layout,
  });
}
