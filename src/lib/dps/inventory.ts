// Inventario de un setup: 28 casillas, como en el juego
export const INVENTORY_SIZE = 28;

export interface InventoryItem {
  name: string;
  // Nombre del archivo en la wiki, nunca una URL
  image: string;
  // Solo en los rune pouch
  runes?: (InventoryItem | null)[];
}

export type Inventory = (InventoryItem | null)[];

// Cuántos tipos de runa caben; 0 si no es un rune pouch
export function pouchSize(name: string) {
  if (/^divine rune pouch/i.test(name)) return 4;
  return /^rune pouch/i.test(name) ? 3 : 0;
}

// Lo guardado puede venir de otro usuario: se revisa antes de usarlo
function cleanItem(value: unknown): InventoryItem | null {
  const { name, image } = (value ?? {}) as Partial<InventoryItem>;
  return typeof name === 'string' && typeof image === 'string'
    ? { name: name.slice(0, 100), image: image.slice(0, 200) }
    : null;
}

export function cleanInventory(value: unknown): Inventory {
  const saved = Array.isArray(value) ? value : [];
  return Array.from({ length: INVENTORY_SIZE }, (_, i) => {
    const item = cleanItem(saved[i]);
    const size = item ? pouchSize(item.name) : 0;
    return item && size
      ? {
          ...item,
          runes: Array.from({ length: size }, (_, r) =>
            cleanItem(saved[i].runes?.[r])
          ),
        }
      : item;
  });
}

const fromName = (name: string) => ({ name, image: `${name}.png` });

export const RUNES: InventoryItem[] = [
  'Air',
  'Water',
  'Earth',
  'Fire',
  'Mind',
  'Body',
  'Cosmic',
  'Chaos',
  'Nature',
  'Law',
  'Death',
  'Astral',
  'Blood',
  'Soul',
  'Wrath',
  'Mist',
  'Dust',
  'Mud',
  'Smoke',
  'Steam',
  'Lava',
  'Aether',
  'Sunfire',
].map(element => fromName(`${element} rune`));

// Lo que más se lleva, para agregar sin buscar
export const SUPPLIES: InventoryItem[] = [
  'Prayer potion(4)',
  'Super restore(4)',
  'Saradomin brew(4)',
  'Super combat potion(4)',
  'Divine super combat potion(4)',
  'Ranging potion(4)',
  'Divine ranging potion(4)',
  'Stamina potion(4)',
  'Anti-venom+(4)',
  'Extended super antifire(4)',
  'Shark',
  'Manta ray',
  'Anglerfish',
  'Cooked karambwan',
  'Rune pouch',
  'Divine rune pouch',
  'Teleport to house (tablet)',
].map(fromName);
