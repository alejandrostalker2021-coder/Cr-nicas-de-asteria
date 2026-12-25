export type RarityId = 'comun' | 'raro' | 'epico' | 'legendario' | 'mitico';

export type ArmorAccessorySlot =
  | 'helm'
  | 'chest'
  | 'shoulders'
  | 'legs'
  | 'boots'
  | 'gloves'
  | 'neck'
  | 'ring1'
  | 'ring2'
  | 'belt';

export interface StatBlock {
  fuerza: number;
  inteligencia: number;
  agilidad: number;
  vitalidad: number;
  defensa: number;
  poderMagico: number;
  probCritico: number;
  danoCritico: number;
  velocidadAtaque: number;
  resistenciaMagica: number;
  regeneracion: number;
  penetracion: number;
}

export const STAT_LABELS: { key: keyof StatBlock; label: string; suffix?: string }[] = [
  { key: 'fuerza', label: 'Fuerza' },
  { key: 'inteligencia', label: 'Inteligencia' },
  { key: 'agilidad', label: 'Agilidad' },
  { key: 'vitalidad', label: 'Vitalidad' },
  { key: 'defensa', label: 'Defensa' },
  { key: 'poderMagico', label: 'Poder mágico' },
  { key: 'probCritico', label: 'Prob. crítica', suffix: '%' },
  { key: 'danoCritico', label: 'Daño crítico', suffix: '%' },
  { key: 'velocidadAtaque', label: 'Vel. de ataque', suffix: '%' },
  { key: 'resistenciaMagica', label: 'Resist. mágica' },
  { key: 'regeneracion', label: 'Regeneración' },
  { key: 'penetracion', label: 'Penetración' },
];

export const SLOT_LABELS_10: Record<ArmorAccessorySlot, string> = {
  helm: 'Casco',
  chest: 'Pechera',
  shoulders: 'Hombreras',
  legs: 'Pantalones',
  boots: 'Botas',
  gloves: 'Guantes',
  neck: 'Collar',
  ring1: 'Anillo 1',
  ring2: 'Anillo 2',
  belt: 'Cinturón',
};

export interface RarityMeta {
  id: RarityId;
  label: string;
  color: string;
  bg: string;
  mult: number;
  weight?: number;
}

// Pesos documentados del master doc: Común 60, Raro 40, Épico 20, Legendario 5 (normalizados = 125).
// Mítico es 10% exclusivo de jefes.
export const RARITY_META: Record<RarityId, RarityMeta> = {
  comun: { id: 'comun', label: 'Común', color: '#B5B8BC', bg: '#22262C', mult: 1.0, weight: 60 },
  raro: { id: 'raro', label: 'Raro', color: '#60A5FA', bg: '#15253E', mult: 1.28, weight: 40 },
  epico: { id: 'epico', label: 'Épico', color: '#C084FC', bg: '#2B1840', mult: 1.62, weight: 20 },
  legendario: { id: 'legendario', label: 'Legendario', color: '#F59E0B', bg: '#3B2309', mult: 2.05, weight: 5 },
  mitico: { id: 'mitico', label: 'Mítico', color: '#F43F5E', bg: '#3B101D', mult: 2.65 },
};

export interface ItemDef {
  id: string;
  name: string;
  slot: ArmorAccessorySlot;
  levelReq: number;
  rarity: RarityId;
  value: number;
  maxDurability: number;
  stats: Partial<StatBlock>;
  source: string;
}

export interface OwnedItem {
  uid: string;
  itemId: string;
  durability: number;
  maxDurability: number;
}

const SLOTS_ORDER: ArmorAccessorySlot[] = [
  'helm',
  'chest',
  'shoulders',
  'legs',
  'boots',
  'gloves',
  'neck',
  'ring1',
  'ring2',
  'belt',
];

const SET_PREFIXES: { label: string; lv: number; rarity: RarityId; source: string }[] = [
  { label: 'del Aprendiz', lv: 1, rarity: 'comun', source: 'Valdoria' },
  { label: 'de la Guardia', lv: 4, rarity: 'comun', source: 'Tierras Fronterizas' },
  { label: 'del Explorador', lv: 7, rarity: 'comun', source: 'Tierras Fronterizas' },
  { label: 'del Cristal', lv: 10, rarity: 'raro', source: 'Cueva de Cristales' },
  { label: 'del Velo', lv: 13, rarity: 'raro', source: 'Cumbres Heladas' },
  { label: 'de la Escarcha', lv: 16, rarity: 'raro', source: 'Cumbres Heladas' },
  { label: 'de Drakhar', lv: 20, rarity: 'epico', source: 'Desierto de Drakhar' },
  { label: 'de la Ceniza', lv: 23, rarity: 'epico', source: 'Tierras de Ceniza' },
  { label: 'del Juramento', lv: 27, rarity: 'legendario', source: 'Élite / Cofre' },
  { label: 'de Asteria', lv: 30, rarity: 'mitico', source: 'Jefes (10%)' },
];

const BASE_NAMES: Record<ArmorAccessorySlot, string> = {
  helm: 'Yelmo',
  chest: 'Coraza',
  shoulders: 'Hombreras',
  legs: 'Grebas',
  boots: 'Botas',
  gloves: 'Guanteletes',
  neck: 'Collar',
  ring1: 'Sello',
  ring2: 'Sortija',
  belt: 'Cinturón',
};

function buildBaseStats(slot: ArmorAccessorySlot, lv: number, mult: number): Partial<StatBlock> {
  const s = (v: number) => Math.max(1, Math.round(v * mult));
  switch (slot) {
    case 'helm':
      return { defensa: s(3 + lv * 1.1), vitalidad: s(2 + lv * 0.7), resistenciaMagica: s(1 + lv * 0.5) };
    case 'chest':
      return { defensa: s(5 + lv * 1.6), vitalidad: s(4 + lv * 1.1), fuerza: s(1 + lv * 0.4) };
    case 'shoulders':
      return { defensa: s(2 + lv * 0.9), fuerza: s(1 + lv * 0.45), inteligencia: s(1 + lv * 0.35) };
    case 'legs':
      return { defensa: s(4 + lv * 1.2), vitalidad: s(3 + lv * 0.8), agilidad: s(1 + lv * 0.35) };
    case 'boots':
      return { defensa: s(2 + lv * 0.7), agilidad: s(2 + lv * 0.55), velocidadAtaque: s(1 + lv * 0.12) };
    case 'gloves':
      return { fuerza: s(1 + lv * 0.5), probCritico: s(1 + lv * 0.14), velocidadAtaque: s(1 + lv * 0.16) };
    case 'neck':
      return { poderMagico: s(2 + lv * 0.8), inteligencia: s(2 + lv * 0.6), regeneracion: s(1 + lv * 0.3) };
    case 'ring1':
      return { probCritico: s(1 + lv * 0.18), danoCritico: s(2 + lv * 0.4), penetracion: s(1 + lv * 0.25) };
    case 'ring2':
      return { resistenciaMagica: s(2 + lv * 0.7), regeneracion: s(1 + lv * 0.35), vitalidad: s(2 + lv * 0.5) };
    case 'belt':
      return { defensa: s(2 + lv * 0.6), vitalidad: s(2 + lv * 0.75), penetracion: s(1 + lv * 0.3) };
  }
}

// Genera exactamente 100 ítems distintos (10 sets Nv. 1–30 × 10 ranuras)
export const ITEM_CATALOG: ItemDef[] = SET_PREFIXES.flatMap((set, sIdx) =>
  SLOTS_ORDER.map((slot, slotIdx) => {
    const mult = RARITY_META[set.rarity].mult;
    return {
      id: `item_${sIdx}_${slot}`,
      name: `${BASE_NAMES[slot]} ${set.label}`,
      slot,
      levelReq: set.lv,
      rarity: set.rarity,
      value: Math.round((12 + set.lv * 9 + slotIdx * 2) * mult),
      maxDurability: Math.round(60 + set.lv * 2 + (set.rarity === 'mitico' ? 40 : 0)),
      stats: buildBaseStats(slot, set.lv, mult),
      source: set.source,
    };
  })
);

export const ITEM_MAP: Record<string, ItemDef> = Object.fromEntries(ITEM_CATALOG.map((it) => [it.id, it]));

export function rollRarity(isBoss: boolean): RarityId {
  if (isBoss && Math.random() < 0.1) return 'mitico';
  // Normalización de pesos 60/40/20/5 (suma = 125)
  const r = Math.random() * 125;
  if (r < 60) return 'comun';
  if (r < 100) return 'raro';
  if (r < 120) return 'epico';
  return 'legendario';
}

export function rollLootItem(levelHint: number, isBoss: boolean): OwnedItem {
  const rarity = rollRarity(isBoss);
  const candidates = ITEM_CATALOG.filter((it) => it.rarity === rarity && Math.abs(it.levelReq - levelHint) <= 12);
  const pool = candidates.length > 0 ? candidates : ITEM_CATALOG.filter((it) => it.rarity === rarity);
  const picked = pool[Math.floor(Math.random() * pool.length)] ?? ITEM_CATALOG[0];
  return {
    uid: `drop_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    itemId: picked.id,
    durability: picked.maxDurability,
    maxDurability: picked.maxDurability,
  };
}

export function createStarterInventory(): {
  inventory: OwnedItem[];
  equipped: Partial<Record<ArmorAccessorySlot, OwnedItem>>;
} {
  const make = (itemId: string): OwnedItem => {
    const def = ITEM_MAP[itemId];
    return {
      uid: `starter_${itemId}`,
      itemId,
      durability: def.maxDurability,
      maxDurability: def.maxDurability,
    };
  };
  return {
    equipped: {
      helm: make('item_0_helm'),
      chest: make('item_0_chest'),
      shoulders: make('item_0_shoulders'),
      legs: make('item_0_legs'),
      boots: make('item_0_boots'),
      gloves: make('item_0_gloves'),
      belt: make('item_0_belt'),
    },
    inventory: [make('item_0_neck'), make('item_0_ring1'), make('item_1_chest')],
  };
}

export function aggregateStats(
  level: number,
  equipped: Partial<Record<ArmorAccessorySlot, OwnedItem>>
): StatBlock {
  const total: StatBlock = {
    fuerza: 10 + level * 2,
    inteligencia: 10 + level * 2,
    agilidad: 10 + level * 2,
    vitalidad: 14 + level * 3,
    defensa: 8 + level * 2,
    poderMagico: 8 + level * 2,
    probCritico: 5 + Math.floor(level * 0.2),
    danoCritico: 150,
    velocidadAtaque: 100,
    resistenciaMagica: 6 + level,
    regeneracion: 4 + Math.floor(level * 0.4),
    penetracion: Math.floor(level * 0.5),
  };

  for (const item of Object.values(equipped)) {
    if (!item || item.durability <= 0) continue; // Piezas rotas no aportan stats
    const def = ITEM_MAP[item.itemId];
    if (!def) continue;
    (Object.keys(def.stats) as (keyof StatBlock)[]).forEach((k) => {
      total[k] += def.stats[k] ?? 0;
    });
  }
  return total;
}

export const MERCHANT_STOCK_IDS = [
  'item_0_neck',
  'item_0_ring1',
  'item_0_ring2',
  'item_1_helm',
  'item_1_chest',
  'item_2_boots',
  'item_2_gloves',
  'item_3_belt',
];

export function rollSingleQuestItem(levelHint: number, isBossQuest = false): OwnedItem {
  // Garantiza 1 único ítem de equipamiento por misión, acorde al nivel de la zona
  let rarity: RarityId;
  if (isBossQuest) {
    const r = Math.random();
    rarity = r < 0.12 ? 'mitico' : r < 0.35 ? 'legendario' : r < 0.72 ? 'epico' : 'raro';
  } else {
    const r = Math.random();
    rarity = r < 0.08 ? 'epico' : r < 0.45 ? 'raro' : 'comun';
  }
  const candidates = ITEM_CATALOG.filter((it) => it.rarity === rarity && Math.abs(it.levelReq - levelHint) <= 10);
  const pool = candidates.length > 0 ? candidates : ITEM_CATALOG.filter((it) => it.rarity === rarity);
  const picked = pool[Math.floor(Math.random() * pool.length)] ?? ITEM_CATALOG[0];
  return {
    uid: `quest_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    itemId: picked.id,
    durability: picked.maxDurability,
    maxDurability: picked.maxDurability,
  };
}

// ===== SISTEMA DE INSUMOS (Consumibles otorgados por misiones y tienda) =====
export type SupplyId =
  | 'pocion_vida'
  | 'pocion_mana'
  | 'elixir_fuerza'
  | 'tonico_escudo'
  | 'kit_reparacion';

export interface SupplyDef {
  id: SupplyId;
  name: string;
  shortName: string;
  color: string;
  price: number;
  effectLabel: string;
}

export const SUPPLY_CATALOG: SupplyDef[] = [
  { id: 'pocion_vida', name: 'Poción de Vida', shortName: 'Vida', color: '#EF4444', price: 22, effectLabel: '+150 HP al instante' },
  { id: 'pocion_mana', name: 'Poción de Maná', shortName: 'Maná', color: '#3B82F6', price: 20, effectLabel: '+120 Maná al instante' },
  { id: 'elixir_fuerza', name: 'Elixir de Furia', shortName: 'Furia', color: '#F59E0B', price: 45, effectLabel: '+Celeridad y furia (15 s)' },
  { id: 'tonico_escudo', name: 'Tónico de Acero', shortName: 'Acero', color: '#94A3B8', price: 42, effectLabel: '+Defensa reforzada (15 s)' },
  { id: 'kit_reparacion', name: 'Kit de Reparación', shortName: 'Reparar', color: '#10B981', price: 55, effectLabel: '+35% durabilidad del equipo' },
];

export const SUPPLY_MAP: Record<SupplyId, SupplyDef> = Object.fromEntries(
  SUPPLY_CATALOG.map((s) => [s.id, s])
) as Record<SupplyId, SupplyDef>;

export function createStarterSupplies(): Partial<Record<SupplyId, number>> {
  return {
    pocion_vida: 3,
    pocion_mana: 2,
    elixir_fuerza: 1,
  };
}

