import { ClassId, RaceId } from './data';

export type ZoneId =
  | 'valdoria_pueblo'
  | 'santuario_sylvaris'
  | 'bastion_kargath'
  | 'ciudadela_khazdum'
  | 'mazmorra_prueba'
  | 'tierras_fronterizas'
  | 'tierras_intermedias'
  | 'tierras_profundas'
  | 'cueva_cristales'
  | 'cumbres_heladas'
  | 'tierras_ceniza'
  | 'desierto_drakhar'
  | 'costa_bruma'
  | 'bosque_crepusculo'
  | 'citadela_hierro'
  | 'herida_astral';

export type ZoneSafetyTier = 'safe' | 'yellow' | 'red' | 'black';

export interface ZoneTierMeta {
  id: ZoneSafetyTier;
  label: string;
  shortLabel: string;
  color: string;
  border: string;
  bg: string;
  text: string;
  riskDesc: string;
}

export const ZONE_TIER_META: Record<ZoneSafetyTier, ZoneTierMeta> = {
  safe: {
    id: 'safe',
    label: 'Zona Segura (Azul)',
    shortLabel: 'Segura',
    color: '#3B82F6',
    border: '#60A5FA',
    bg: '#10243E',
    text: '#BFDBFE',
    riskDesc: 'Zona segura: impide el combate entre jugadores. Incluye comerciantes, misiones, instructores y herrero.',
  },
  yellow: {
    id: 'yellow',
    label: 'Frontera (Amarilla)',
    shortLabel: 'Frontera',
    color: '#EAB308',
    border: '#FACC15',
    bg: '#33280B',
    text: '#FEF08A',
    riskDesc: 'Dificultad fija por región. Mobs iniciales/intermedios, posada y mazmorras.',
  },
  red: {
    id: 'red',
    label: 'Peligro (Roja)',
    shortLabel: 'Peligro',
    color: '#DC2626',
    border: '#F87171',
    bg: '#3B1212',
    text: '#FECACA',
    riskDesc: 'Enemigos peligrosos de nivel fijo, élites errantes y jefes regionales.',
  },
  black: {
    id: 'black',
    label: 'Alto Nivel (Negra)',
    shortLabel: 'Alto Nv.',
    color: '#A855F7',
    border: '#C084FC',
    bg: '#1B1126',
    text: '#E9D5FF',
    riskDesc: 'Contenido final hasta Nv. 80 y asedio contra el Dragón de Asteria.',
  },
};

export interface ZoneGateDef {
  id: string;
  label: string;
  direction: 'N' | 'S' | 'E' | 'W' | 'D';
  x: number;
  z: number;
  toZoneId: ZoneId;
  toGateId: string;
  spawnOffsetX: number;
  spawnOffsetZ: number;
  kind: 'road' | 'dungeon' | 'portal';
}

export type NpcRole = 'quests' | 'trainer' | 'merchant' | 'blacksmith' | 'storage' | 'board';

export interface ZoneNpcDef {
  id: string;
  name: string;
  title: string;
  role: NpcRole;
  x: number;
  z: number;
  race: RaceId;
  cls: ClassId;
  cloth: string;
  greeting: string;
  zoneQuestFilter?: ZoneId;
}

export interface ZoneOutpostDef {
  name: string;
  kind: 'village' | 'tavern' | 'caravan';
  x: number;
  z: number;
  roofColor: string;
  wallColor: string;
}

export interface ZoneEnemySpawn {
  id: string;
  name: string;
  lv: number;
  x: number;
  z: number;
  race: RaceId;
  cls: ClassId;
  tint?: string;
  scale?: number;
  hp: number;
  isBoss?: boolean;
  isElite?: boolean;
  isWandering?: boolean;
  patrolRadius?: number;
  xp: number;
  goldMin: number;
  goldMax: number;
  dropChance: number; // 0..1 probabilidad de dejar bolsita con ítem
  beastKind?: 'wolf' | 'dragon';
}

export interface ZoneChestDef {
  id: string;
  x: number;
  z: number;
  label: string;
  minLevel: number;
  mythicChance: number;
}

export interface ZoneClusterDef {
  id: ZoneId;
  name: string;
  shortName: string;
  tier: ZoneSafetyTier;
  levelRange: string;
  minLevel: number;
  maxLevel: number;
  faction: string;
  factionTheme?: 'human' | 'elf' | 'orc' | 'dwarf';
  description: string;
  biome: 'forest' | 'village' | 'dungeon' | 'snow' | 'ash' | 'desert' | 'fortress';
  halfSize: number;
  bgColor: string;
  groundColors: [string, string, string];
  roadColor: string;
  treeColor: string;
  rockColor: string;
  graphX: number;
  graphY: number;
  gates: ZoneGateDef[];
  outpost?: ZoneOutpostDef;
  npcs: ZoneNpcDef[];
  spawns: ZoneEnemySpawn[];
  chest?: ZoneChestDef;
  isDungeon?: boolean;
}

const makeCapitalNpcs = (
  prefix: string,
  race: RaceId,
  qName: string,
  qGreet: string,
  zoneId: ZoneId
): ZoneNpcDef[] => [
  {
    id: `${prefix}_q`,
    name: qName,
    title: 'Misiones e historia',
    role: 'quests',
    x: -7,
    z: -5,
    race,
    cls: 'Paladín',
    cloth: race === 'elf' ? '#2B5B4A' : race === 'orc' ? '#70241F' : race === 'dwarf' ? '#6D5432' : '#2E4C7D',
    greeting: qGreet,
    zoneQuestFilter: zoneId,
  },
  {
    id: `${prefix}_tr`,
    name: 'Maestro de Armas',
    title: 'Instructor · Nv. 30',
    role: 'trainer',
    x: 7,
    z: -6,
    race,
    cls: 'Guardián',
    cloth: '#465264',
    greeting: 'Entrena tus 6 habilidades base. Al alcanzar Nivel 30 podrás especializar tu clase y desbloquear tu rama de talentos.',
  },
  {
    id: `${prefix}_mer`,
    name: 'Comerciante Real',
    title: 'Tienda y suministros',
    role: 'merchant',
    x: -10,
    z: 6,
    race,
    cls: 'Explorador',
    cloth: '#3F6A3B',
    greeting: 'Vendo armas, armaduras y pociones para tu viaje, y compro el botín de tus bolsitas.',
  },
  {
    id: `${prefix}_bs`,
    name: 'Maestro Herrero',
    title: 'Forja y reparación',
    role: 'blacksmith',
    x: 10,
    z: 6,
    race,
    cls: 'Berserker',
    cloth: '#6B3424',
    greeting: 'Reparo toda tu armadura y mantengo tu equipo listo antes de entrar a cualquier mazmorra.',
  },
  {
    id: `${prefix}_st`,
    name: 'Custodio del Baúl',
    title: 'Almacén personal',
    role: 'storage',
    x: -2,
    z: -14,
    race,
    cls: 'Clérigo',
    cloth: '#6E634D',
    greeting: 'Guarda tus reliquias y equipo extra en el almacén seguro de la ciudad.',
  },
  {
    id: `${prefix}_bd`,
    name: 'Tablero de Encargos',
    title: 'Encargos y avisos',
    role: 'board',
    x: 2,
    z: 10,
    race,
    cls: 'Duelista',
    cloth: '#5E3D22',
    greeting: 'Revisa avisos de élites errantes, la Mazmorra de Prueba y las regiones de Nv. 1 a 80.',
  },
];

export const WORLD_ZONES: Record<ZoneId, ZoneClusterDef> = {
  // ===== 4 CAPITALES SEGURAS (CON HISTORIA INICIAL, SERVICIOS Y ACCESO A MAZMORRA DE PRUEBA) =====
  valdoria_pueblo: {
    id: 'valdoria_pueblo',
    name: 'Pueblo de Valdoria',
    shortName: 'Valdoria',
    tier: 'safe',
    levelRange: 'Nv. 1',
    minLevel: 1,
    maxLevel: 1,
    faction: 'Alianza del Alba',
    factionTheme: 'human',
    description: 'Capital humana (Alianza del Alba) · Zona segura sin PvP: mercado, instructores, herrero, almacén, centro de misiones y portal a la Mazmorra de Prueba.',
    biome: 'village',
    halfSize: 34,
    bgColor: '#8FBED6',
    groundColors: ['#578F42', '#649D4A', '#4C813B'],
    roadColor: '#B89B6D',
    treeColor: '#2F6E2C',
    rockColor: '#8E9289',
    graphX: 9,
    graphY: 40,
    outpost: { name: 'Taberna del Alba', kind: 'tavern', x: 0, z: -18, roofColor: '#8B3526', wallColor: '#D6C6A8' },
    gates: [
      { id: 'este', label: 'Tierras Fronterizas', direction: 'E', x: 28, z: 0, toZoneId: 'tierras_fronterizas', toGateId: 'oeste', spawnOffsetX: -5.5, spawnOffsetZ: 0, kind: 'road' },
      { id: 'portal_prueba', label: 'Mazmorra de Prueba', direction: 'D', x: 0, z: -26, toZoneId: 'mazmorra_prueba', toGateId: 'entrada', spawnOffsetX: 0, spawnOffsetZ: -4.5, kind: 'dungeon' },
    ],
    npcs: makeCapitalNpcs(
      'val',
      'human',
      'Capitana Elena',
      'Hace siglos la Herida Astral rasgó el cielo de Asteria. Hoy las fronteras arden: cruza la Mazmorra de Prueba al norte o defiende Tierras Fronterizas (Nv. 1–11).',
      'valdoria_pueblo'
    ),
    spawns: [
      { id: 'val_m1', name: 'Lobo del campo', lv: 1, x: -24, z: 20, race: 'human', cls: 'Guardián', scale: 0.9, hp: 62, xp: 40, goldMin: 6, goldMax: 12, dropChance: 0.5, beastKind: 'wolf' },
      { id: 'val_m2', name: 'Lobo del campo', lv: 2, x: 18, z: 22, race: 'human', cls: 'Guardián', scale: 0.92, hp: 70, xp: 44, goldMin: 7, goldMax: 14, dropChance: 0.5, beastKind: 'wolf' },
      { id: 'val_m3', name: 'Bandido de camino', lv: 3, x: 22, z: -18, race: 'human', cls: 'Asesino', tint: '#543A2C', hp: 85, xp: 52, goldMin: 9, goldMax: 18, dropChance: 0.55 },
      { id: 'val_m4', name: 'Bandido de camino', lv: 3, x: -22, z: -16, race: 'human', cls: 'Explorador', tint: '#4E4130', hp: 82, xp: 50, goldMin: 9, goldMax: 16, dropChance: 0.55 },
      { id: 'val_boss', name: 'Jefe Bandido Marco', lv: 6, x: 20, z: 16, race: 'human', cls: 'Duelista', tint: '#6E2620', scale: 1.32, hp: 210, isBoss: true, isWandering: true, patrolRadius: 4, xp: 160, goldMin: 28, goldMax: 52, dropChance: 1.0 },
    ],
  },

  santuario_sylvaris: {
    id: 'santuario_sylvaris',
    name: 'Santuario de Sylvaris',
    shortName: 'Sylvaris',
    tier: 'safe',
    levelRange: 'Nv. 1',
    minLevel: 1,
    maxLevel: 1,
    faction: 'Círculo del Velo',
    factionTheme: 'elf',
    description: 'Ciudad élfica (Círculo del Velo) · Zona segura sin PvP: torres marfil y esmeralda, santuarios, centros de estudio, comerciantes e instructores.',
    biome: 'village',
    halfSize: 34,
    bgColor: '#8AD0BA',
    groundColors: ['#3D7D5C', '#478E68', '#336B4E'],
    roadColor: '#C9C4A8',
    treeColor: '#247A68',
    rockColor: '#B5C9C0',
    graphX: 9,
    graphY: 16,
    outpost: { name: 'Pabellón del Velo', kind: 'tavern', x: 0, z: -18, roofColor: '#1E6E5E', wallColor: '#EAE6D8' },
    gates: [
      { id: 'sureste', label: 'Tierras Fronterizas', direction: 'E', x: 28, z: 6, toZoneId: 'tierras_fronterizas', toGateId: 'oeste', spawnOffsetX: -5.5, spawnOffsetZ: 0, kind: 'road' },
      { id: 'portal_prueba', label: 'Mazmorra de Prueba', direction: 'D', x: 18, z: -24, toZoneId: 'mazmorra_prueba', toGateId: 'entrada', spawnOffsetX: 0, spawnOffsetZ: -4.5, kind: 'dungeon' },
    ],
    npcs: makeCapitalNpcs(
      'syl',
      'elf',
      'Sacerdotisa Lúrien',
      'Los antiguos robles sienten el avance de la Herida Astral. Prepárate en la Mazmorra de Prueba y protege Tierras Fronterizas.',
      'santuario_sylvaris'
    ),
    spawns: [
      { id: 'syl_m1', name: 'Sátiro errante', lv: 2, x: -24, z: 18, race: 'elf', cls: 'Explorador', tint: '#385C45', hp: 74, xp: 45, goldMin: 7, goldMax: 14, dropChance: 0.5 },
      { id: 'syl_m2', name: 'Sátiro errante', lv: 2, x: 20, z: 22, race: 'elf', cls: 'Asesino', tint: '#2F4E3C', hp: 78, xp: 48, goldMin: 8, goldMax: 15, dropChance: 0.52 },
      { id: 'syl_m3', name: 'Lobo sombrío', lv: 3, x: -22, z: -18, race: 'human', cls: 'Guardián', scale: 0.95, hp: 88, xp: 54, goldMin: 9, goldMax: 17, dropChance: 0.55, beastKind: 'wolf' },
      { id: 'syl_boss', name: 'Guardián Corrompido', lv: 6, x: 22, z: -16, race: 'elf', cls: 'Elementalista', tint: '#4E2A5C', scale: 1.35, hp: 220, isBoss: true, isWandering: true, patrolRadius: 4, xp: 170, goldMin: 30, goldMax: 56, dropChance: 1.0 },
    ],
  },

  ciudadela_khazdum: {
    id: 'ciudadela_khazdum',
    name: 'Ciudadela de Khaz-Dum',
    shortName: 'Khaz-Dum',
    tier: 'safe',
    levelRange: 'Nv. 1',
    minLevel: 1,
    maxLevel: 1,
    faction: 'Forja del Juramento',
    factionTheme: 'dwarf',
    description: 'Fortaleza subterránea enana (Forja del Juramento) · Zona segura sin PvP: herrerías, talleres de ingeniería, comerciantes e instructores.',
    biome: 'village',
    halfSize: 34,
    bgColor: '#B5C8DC',
    groundColors: ['#B8C7D4', '#C6D4E0', '#A4B5C4'],
    roadColor: '#7D766A',
    treeColor: '#2E5E54',
    rockColor: '#6F7780',
    graphX: 9,
    graphY: 64,
    outpost: { name: 'Taberna del Yunque', kind: 'tavern', x: 0, z: -18, roofColor: '#4A5568', wallColor: '#8A8377' },
    gates: [
      { id: 'este', label: 'Tierras Fronterizas', direction: 'E', x: 28, z: 0, toZoneId: 'tierras_fronterizas', toGateId: 'oeste', spawnOffsetX: -5.5, spawnOffsetZ: 0, kind: 'road' },
      { id: 'portal_prueba', label: 'Mazmorra de Prueba', direction: 'D', x: 20, z: -24, toZoneId: 'mazmorra_prueba', toGateId: 'entrada', spawnOffsetX: 0, spawnOffsetZ: -4.5, kind: 'dungeon' },
    ],
    npcs: makeCapitalNpcs(
      'khz',
      'dwarf',
      'Thane Balin',
      'La Forja del Juramento lleva generaciones vigilando las montañas. Supera la Mazmorra de Prueba y asegura la Frontera.',
      'ciudadela_khazdum'
    ),
    spawns: [
      { id: 'khz_m1', name: 'Saqueador de nieve', lv: 2, x: -24, z: 18, race: 'dwarf', cls: 'Guardián', tint: '#5B6A7A', hp: 82, xp: 49, goldMin: 8, goldMax: 16, dropChance: 0.52 },
      { id: 'khz_m2', name: 'Saqueador de nieve', lv: 3, x: 20, z: 22, race: 'dwarf', cls: 'Berserker', tint: '#4D5C6B', hp: 88, xp: 54, goldMin: 9, goldMax: 17, dropChance: 0.55 },
      { id: 'khz_m3', name: 'Lobo glacial', lv: 3, x: -20, z: -18, race: 'human', cls: 'Guardián', scale: 0.96, hp: 92, xp: 58, goldMin: 10, goldMax: 19, dropChance: 0.55, beastKind: 'wolf' },
      { id: 'khz_boss', name: 'Barbafría el Usurpador', lv: 6, x: 22, z: -16, race: 'dwarf', cls: 'Inquisidor', tint: '#3B4C63', scale: 1.35, hp: 230, isBoss: true, isWandering: true, patrolRadius: 4, xp: 175, goldMin: 30, goldMax: 56, dropChance: 1.0 },
    ],
  },

  bastion_kargath: {
    id: 'bastion_kargath',
    name: 'Bastión de Kargath',
    shortName: 'Kargath',
    tier: 'safe',
    levelRange: 'Nv. 1',
    minLevel: 1,
    maxLevel: 1,
    faction: 'Pacto de la Ceniza',
    factionTheme: 'orc',
    description: 'Fortaleza orca (Pacto de la Ceniza) · Zona segura sin PvP: empalizadas, campos de entrenamiento, comerciantes y centro de misiones.',
    biome: 'village',
    halfSize: 34,
    bgColor: '#7A4A42',
    groundColors: ['#5C463C', '#695146', '#4F3B32'],
    roadColor: '#8C624A',
    treeColor: '#3B2820',
    rockColor: '#4A3C38',
    graphX: 9,
    graphY: 86,
    outpost: { name: 'Bar del Colmillo', kind: 'tavern', x: 0, z: -18, roofColor: '#78221B', wallColor: '#5C3B28' },
    gates: [
      { id: 'norte', label: 'Tierras Fronterizas', direction: 'N', x: 0, z: -26, toZoneId: 'tierras_fronterizas', toGateId: 'sur', spawnOffsetX: 0, spawnOffsetZ: -5.5, kind: 'road' },
      { id: 'portal_prueba', label: 'Mazmorra de Prueba', direction: 'D', x: 20, z: -20, toZoneId: 'mazmorra_prueba', toGateId: 'entrada', spawnOffsetX: 0, spawnOffsetZ: -4.5, kind: 'dungeon' },
    ],
    npcs: makeCapitalNpcs(
      'kar',
      'orc',
      'Señor de Guerra Ghor',
      'El Pacto de la Ceniza forja campeones en batalla. Demuestra tu fuerza en la Mazmorra de Prueba y marcha al este.',
      'bastion_kargath'
    ),
    spawns: [
      { id: 'kar_m1', name: 'Merodeador de ceniza', lv: 2, x: -23, z: 20, race: 'orc', cls: 'Berserker', tint: '#54352C', hp: 80, xp: 48, goldMin: 8, goldMax: 15, dropChance: 0.52 },
      { id: 'kar_m2', name: 'Merodeador de ceniza', lv: 3, x: 22, z: 20, race: 'orc', cls: 'Duelista', tint: '#4A2C24', hp: 86, xp: 52, goldMin: 9, goldMax: 17, dropChance: 0.55 },
      { id: 'kar_m3', name: 'Bestia de estepa', lv: 3, x: -22, z: -18, race: 'human', cls: 'Guardián', scale: 0.96, hp: 90, xp: 56, goldMin: 10, goldMax: 18, dropChance: 0.55, beastKind: 'wolf' },
      { id: 'kar_boss', name: 'Caudillo Rebelde Krag', lv: 6, x: 20, z: -18, race: 'orc', cls: 'Berserker', tint: '#80231C', scale: 1.38, hp: 235, isBoss: true, isWandering: true, patrolRadius: 4, xp: 180, goldMin: 32, goldMax: 58, dropChance: 1.0 },
    ],
  },

  // ===== MAZMORRA DE PRUEBA (INDIVIDUAL · 3 SALAS · ÉLITE · JEFE · COFRE) =====
  mazmorra_prueba: {
    id: 'mazmorra_prueba',
    name: 'Mazmorra de Prueba',
    shortName: 'M. Prueba',
    tier: 'yellow',
    levelRange: 'Nv. 3–8',
    minLevel: 3,
    maxLevel: 8,
    faction: 'Mazmorra Individual',
    description: 'Mazmorra para un jugador con 3 habitaciones, enemigos normales, un élite, un jefe final con ataque telegrafiado y cofre de botín.',
    biome: 'dungeon',
    halfSize: 32,
    bgColor: '#1A2433',
    groundColors: ['#2C3645', '#344154', '#222B38'],
    roadColor: '#566980',
    treeColor: '#5EE4FF',
    rockColor: '#485466',
    graphX: 25,
    graphY: 14,
    isDungeon: true,
    outpost: { name: 'Atrio de la Prueba', kind: 'caravan', x: -12, z: 22, roofColor: '#3B6E8C', wallColor: '#7F786B' },
    gates: [
      { id: 'entrada', label: 'Regresar a Valdoria', direction: 'S', x: 0, z: 27, toZoneId: 'valdoria_pueblo', toGateId: 'portal_prueba', spawnOffsetX: 0, spawnOffsetZ: 5.0, kind: 'dungeon' },
      { id: 'salida_frontera', label: 'Tierras Fronterizas', direction: 'E', x: 24, z: 22, toZoneId: 'tierras_fronterizas', toGateId: 'portal_prueba', spawnOffsetX: 0, spawnOffsetZ: 5.0, kind: 'dungeon' },
    ],
    npcs: [
      {
        id: 'npc_cronista_prueba',
        name: 'Cronista Aldor',
        title: 'Guía · Mazmorra de Prueba',
        role: 'quests',
        x: -8,
        z: 21,
        race: 'human',
        cls: 'Clérigo',
        cloth: '#3A5878',
        greeting: 'Esta mazmorra tiene 3 salas: supera a los guardias en la Sala 1, al Élite en la Sala 2 y al Guardián de la Prueba en el Sanctum. ¡Evita el círculo rojo en el suelo!',
        zoneQuestFilter: 'mazmorra_prueba',
      },
    ],
    spawns: [
      // Sala 1: Enemigos normales (z: 12..25)
      { id: 'mp_n1', name: 'Esqueleto de la Prueba', lv: 3, x: -9, z: 14, race: 'human', cls: 'Guardián', tint: '#7A838E', hp: 85, xp: 58, goldMin: 12, goldMax: 22, dropChance: 0.65 },
      { id: 'mp_n2', name: 'Guardia de Piedra', lv: 4, x: 9, z: 14, race: 'dwarf', cls: 'Guardián', tint: '#5F6E82', hp: 96, xp: 66, goldMin: 14, goldMax: 26, dropChance: 0.68 },
      // Sala 2: Enemigos normales + 1 Élite (z: -6..9)
      { id: 'mp_n3', name: 'Acólito de Ceniza', lv: 5, x: -12, z: 2, race: 'elf', cls: 'Elementalista', tint: '#634A7A', hp: 105, xp: 76, goldMin: 16, goldMax: 30, dropChance: 0.7 },
      { id: 'mp_n4', name: 'Centinela Rúnico', lv: 5, x: 12, z: 2, race: 'orc', cls: 'Duelista', tint: '#4D5C70', hp: 112, xp: 80, goldMin: 16, goldMax: 32, dropChance: 0.7 },
      { id: 'mp_elite', name: 'Capitán de la Prueba', lv: 6, x: 0, z: 1, race: 'human', cls: 'Berserker', tint: '#7A422B', scale: 1.32, hp: 215, isElite: true, xp: 165, goldMin: 36, goldMax: 65, dropChance: 1.0 },
      // Sala 3: Jefe Final (z: -28..-9)
      { id: 'mp_boss', name: 'Guardián de la Prueba', lv: 8, x: 0, z: -17, race: 'orc', cls: 'Paladín', tint: '#38588A', scale: 1.55, hp: 340, isBoss: true, xp: 310, goldMin: 75, goldMax: 130, dropChance: 1.0 },
    ],
    chest: { id: 'chest_prueba', x: 0, z: -25, label: 'Cofre de la Prueba', minLevel: 6, mythicChance: 0.08 },
  },

  // ===== 3 REGIONES INICIALES EXACTAS (DIFICULTAD FIJA POR REGIÓN) =====
  tierras_fronterizas: {
    id: 'tierras_fronterizas',
    name: 'Tierras Fronterizas',
    shortName: 'Frontera',
    tier: 'yellow',
    levelRange: 'Nv. 1–11',
    minLevel: 1,
    maxLevel: 11,
    faction: 'Alianza del Alba',
    description: 'Región inicial 1–11: pueblo y posada del camino, primeras misiones, lobos, bandidos y orcos exploradores de nivel fijo.',
    biome: 'forest',
    halfSize: 44,
    bgColor: '#95C4DB',
    groundColors: ['#4F8A3C', '#5C9A43', '#467D37'],
    roadColor: '#A98A5C',
    treeColor: '#2F6E2C',
    rockColor: '#8C8F86',
    graphX: 26,
    graphY: 40,
    outpost: { name: 'Bar del Roble', kind: 'tavern', x: -19, z: 16, roofColor: '#874224', wallColor: '#CDBB98' },
    gates: [
      { id: 'oeste', label: 'Pueblo de Valdoria', direction: 'W', x: -38, z: 0, toZoneId: 'valdoria_pueblo', toGateId: 'este', spawnOffsetX: 5.5, spawnOffsetZ: 0, kind: 'road' },
      { id: 'sur', label: 'Bastión de Kargath', direction: 'S', x: 0, z: 38, toZoneId: 'bastion_kargath', toGateId: 'norte', spawnOffsetX: 0, spawnOffsetZ: 5.5, kind: 'road' },
      { id: 'este', label: 'Tierras Intermedias', direction: 'E', x: 38, z: 0, toZoneId: 'tierras_intermedias', toGateId: 'oeste', spawnOffsetX: -5.5, spawnOffsetZ: 0, kind: 'road' },
      { id: 'portal_prueba', label: 'Mazmorra de Prueba', direction: 'D', x: -18, z: -26, toZoneId: 'mazmorra_prueba', toGateId: 'salida_frontera', spawnOffsetX: -5.0, spawnOffsetZ: 0, kind: 'dungeon' },
    ],
    npcs: [
      {
        id: 'npc_tabernero_f',
        name: 'Posadero Tomás',
        title: 'Bar del Roble · Nv. 1–11',
        role: 'quests',
        x: -16,
        z: 18,
        race: 'human',
        cls: 'Duelista',
        cloth: '#6B4226',
        greeting: 'Bienvenido a Tierras Fronterizas (Nv. 1–11). Aquí los enemigos mantienen su nivel fijo; cuando estés listo, marcha al este hacia Tierras Intermedias.',
        zoneQuestFilter: 'tierras_fronterizas',
      },
    ],
    spawns: [
      { id: 'f_wolf_0', name: 'Lobo joven', lv: 1, x: -24, z: 2, race: 'human', cls: 'Guardián', scale: 0.9, hp: 65, xp: 45, goldMin: 8, goldMax: 14, dropChance: 0.55, beastKind: 'wolf' },
      { id: 'f_orc_1', name: 'Orco explorador', lv: 3, x: -10, z: -8, race: 'orc', cls: 'Explorador', tint: '#596E3C', hp: 92, xp: 62, goldMin: 11, goldMax: 22, dropChance: 0.6 },
      { id: 'f_orc_2', name: 'Orco explorador', lv: 4, x: 8, z: -12, race: 'orc', cls: 'Explorador', tint: '#596E3C', hp: 102, xp: 72, goldMin: 13, goldMax: 24, dropChance: 0.62 },
      { id: 'f_orc_3', name: 'Orco explorador', lv: 5, x: -24, z: -6, race: 'orc', cls: 'Explorador', tint: '#4F6335', hp: 112, xp: 80, goldMin: 14, goldMax: 26, dropChance: 0.62 },
      { id: 'f_gob_1', name: 'Bandido del sendero', lv: 6, x: 14, z: 10, race: 'human', cls: 'Asesino', tint: '#463832', hp: 120, xp: 88, goldMin: 16, goldMax: 30, dropChance: 0.65 },
      { id: 'f_gob_2', name: 'Bandido del sendero', lv: 7, x: 28, z: 18, race: 'human', cls: 'Explorador', tint: '#52423A', hp: 128, xp: 96, goldMin: 17, goldMax: 32, dropChance: 0.65 },
      { id: 'f_orc_4', name: 'Saqueador orco', lv: 8, x: 2, z: 18, race: 'orc', cls: 'Berserker', tint: '#634A32', hp: 138, xp: 106, goldMin: 19, goldMax: 36, dropChance: 0.68 },
      { id: 'f_wolf_1', name: 'Lobo de la frontera', lv: 8, x: -26, z: -22, race: 'human', cls: 'Guardián', scale: 1.0, hp: 136, xp: 104, goldMin: 18, goldMax: 34, dropChance: 0.65, beastKind: 'wolf' },
      { id: 'f_wolf_2', name: 'Lobo de la frontera', lv: 9, x: 26, z: -24, race: 'human', cls: 'Guardián', scale: 1.04, hp: 145, xp: 112, goldMin: 20, goldMax: 38, dropChance: 0.68, beastKind: 'wolf' },
      { id: 'f_elite_1', name: 'Capitán Garra Negra', lv: 10, x: 22, z: -18, race: 'orc', cls: 'Duelista', tint: '#3D2A24', scale: 1.25, hp: 255, isElite: true, isWandering: true, patrolRadius: 7, xp: 240, goldMin: 48, goldMax: 84, dropChance: 1.0 },
      { id: 'f_boss_1', name: 'Rey Saqueador Grul', lv: 11, x: 0, z: -28, race: 'orc', cls: 'Berserker', tint: '#7A1F1F', scale: 1.48, hp: 385, isBoss: true, isWandering: true, patrolRadius: 6, xp: 400, goldMin: 95, goldMax: 155, dropChance: 1.0 },
    ],
  },

  tierras_intermedias: {
    id: 'tierras_intermedias',
    name: 'Tierras Intermedias',
    shortName: 'Intermedias',
    tier: 'yellow',
    levelRange: 'Nv. 10–22',
    minLevel: 10,
    maxLevel: 22,
    faction: 'Alianza del Alba',
    description: 'Región intermedia 10–22: fortalezas, bosques densos, ruinas antiguas y acceso a la Cueva de Cristales.',
    biome: 'forest',
    halfSize: 44,
    bgColor: '#7EA8B5',
    groundColors: ['#447342', '#4F824B', '#3A6338'],
    roadColor: '#9C8A6D',
    treeColor: '#255233',
    rockColor: '#7A7D76',
    graphX: 44,
    graphY: 36,
    outpost: { name: 'Posada del Bastión Viejo', kind: 'tavern', x: -18, z: 18, roofColor: '#5B4530', wallColor: '#B8AD99' },
    gates: [
      { id: 'oeste', label: 'Tierras Fronterizas', direction: 'W', x: -38, z: 0, toZoneId: 'tierras_fronterizas', toGateId: 'este', spawnOffsetX: 5.5, spawnOffsetZ: 0, kind: 'road' },
      { id: 'sur', label: 'Tierras Profundas', direction: 'S', x: 0, z: 38, toZoneId: 'tierras_profundas', toGateId: 'norte', spawnOffsetX: 0, spawnOffsetZ: 5.5, kind: 'road' },
      { id: 'este', label: 'Cumbres Heladas', direction: 'E', x: 38, z: -8, toZoneId: 'cumbres_heladas', toGateId: 'oeste', spawnOffsetX: 5.5, spawnOffsetZ: 0, kind: 'road' },
      { id: 'cueva', label: 'Cueva de Cristales', direction: 'D', x: -16, z: -26, toZoneId: 'cueva_cristales', toGateId: 'entrada', spawnOffsetX: 0, spawnOffsetZ: -4.5, kind: 'dungeon' },
    ],
    npcs: [
      {
        id: 'npc_intermedias',
        name: 'Guardia Mira',
        title: 'Bastión Viejo · Nv. 10–22',
        role: 'quests',
        x: -14,
        z: 18,
        race: 'elf',
        cls: 'Explorador',
        cloth: '#355A42',
        greeting: 'Estas fortalezas y ruinas albergan enemigos más recios (Nv. 10–22). Al sur aguardan las Tierras Profundas y al norte la Cueva de Cristales.',
        zoneQuestFilter: 'tierras_intermedias',
      },
    ],
    spawns: [
      { id: 'ti_1', name: 'Mercenario de ruinas', lv: 10, x: -14, z: 4, race: 'human', cls: 'Duelista', tint: '#54463C', hp: 145, xp: 118, goldMin: 20, goldMax: 36, dropChance: 0.62 },
      { id: 'ti_2', name: 'Mercenario de ruinas', lv: 12, x: 10, z: 12, race: 'human', cls: 'Asesino', tint: '#473A32', hp: 158, xp: 130, goldMin: 22, goldMax: 40, dropChance: 0.64 },
      { id: 'ti_3', name: 'Arquero de fortaleza', lv: 14, x: 24, z: 6, race: 'elf', cls: 'Explorador', tint: '#3F523B', hp: 170, xp: 142, goldMin: 24, goldMax: 44, dropChance: 0.65 },
      { id: 'ti_4', name: 'Arquero de fortaleza', lv: 15, x: 18, z: -16, race: 'elf', cls: 'Explorador', tint: '#334530', hp: 178, xp: 150, goldMin: 26, goldMax: 46, dropChance: 0.65 },
      { id: 'ti_5', name: 'Bruto de bosque viejo', lv: 16, x: -8, z: -16, race: 'orc', cls: 'Berserker', tint: '#4E442F', hp: 192, xp: 165, goldMin: 28, goldMax: 50, dropChance: 0.68 },
      { id: 'ti_6', name: 'Lobo de sombra vieja', lv: 17, x: -26, z: -14, race: 'human', cls: 'Guardián', scale: 1.04, hp: 198, xp: 172, goldMin: 30, goldMax: 52, dropChance: 0.68, beastKind: 'wolf' },
      { id: 'ti_7', name: 'Inquisidor rebelde', lv: 18, x: 6, z: 24, race: 'dwarf', cls: 'Inquisidor', tint: '#5C4B38', hp: 208, xp: 182, goldMin: 32, goldMax: 56, dropChance: 0.7 },
      { id: 'ti_elite', name: 'Campeón de las Ruinas', lv: 20, x: 26, z: -22, race: 'human', cls: 'Paladín', tint: '#4A332A', scale: 1.32, hp: 345, isElite: true, isWandering: true, patrolRadius: 6, xp: 310, goldMin: 62, goldMax: 108, dropChance: 1.0 },
      { id: 'ti_boss', name: 'Alcaide Corrupto Vael', lv: 22, x: 0, z: -26, race: 'human', cls: 'Inquisidor', tint: '#6E262E', scale: 1.52, hp: 495, isBoss: true, isWandering: true, patrolRadius: 5, xp: 520, goldMin: 120, goldMax: 200, dropChance: 1.0 },
    ],
  },

  tierras_profundas: {
    id: 'tierras_profundas',
    name: 'Tierras Profundas',
    shortName: 'Profundas',
    tier: 'red',
    levelRange: 'Nv. 19–30',
    minLevel: 19,
    maxLevel: 30,
    faction: 'Forja del Juramento',
    description: 'Región peligrosa 19–30: enemigos letales, élites errantes y jefes. El umbral donde alcanzas Nv. 30 y eliges tu clase derivada.',
    biome: 'ash',
    halfSize: 44,
    bgColor: '#4E3B4A',
    groundColors: ['#433742', '#50424F', '#372C36'],
    roadColor: '#75645C',
    treeColor: '#2E232E',
    rockColor: '#3A323B',
    graphX: 44,
    graphY: 68,
    outpost: { name: 'Refugio de la Grieta', kind: 'caravan', x: -18, z: 20, roofColor: '#7D3546', wallColor: '#5B4D54' },
    gates: [
      { id: 'norte', label: 'Tierras Intermedias', direction: 'N', x: 0, z: -38, toZoneId: 'tierras_intermedias', toGateId: 'sur', spawnOffsetX: 0, spawnOffsetZ: -5.5, kind: 'road' },
      { id: 'este', label: 'Tierras de Ceniza', direction: 'E', x: 38, z: 0, toZoneId: 'tierras_ceniza', toGateId: 'oeste', spawnOffsetX: 5.5, spawnOffsetZ: 0, kind: 'road' },
      { id: 'sureste', label: 'Desierto de Drakhar', direction: 'E', x: 30, z: 26, toZoneId: 'desierto_drakhar', toGateId: 'oeste', spawnOffsetX: 5.5, spawnOffsetZ: 0, kind: 'road' },
    ],
    npcs: [
      {
        id: 'npc_profundas',
        name: 'Capitán Darek',
        title: 'Refugio Grieta · Nv. 19–30',
        role: 'quests',
        x: -14,
        z: 18,
        race: 'dwarf',
        cls: 'Guardián',
        cloth: '#6E2E3B',
        greeting: 'Aquí caen los imprudentes (Nv. 19–30). Sobrevive, derrota al Señor del Abismo y al alcanzar Nivel 30 elige tu especialización.',
        zoneQuestFilter: 'tierras_profundas',
      },
    ],
    spawns: [
      { id: 'tp_1', name: 'Acechador profundo', lv: 19, x: -12, z: -6, race: 'elf', cls: 'Asesino', tint: '#3F2D47', hp: 215, xp: 195, goldMin: 34, goldMax: 60, dropChance: 0.68 },
      { id: 'tp_2', name: 'Acechador profundo', lv: 21, x: 12, z: -10, race: 'orc', cls: 'Asesino', tint: '#4A3142', hp: 230, xp: 212, goldMin: 36, goldMax: 64, dropChance: 0.7 },
      { id: 'tp_3', name: 'Brujo de la grieta', lv: 23, x: 24, z: 8, race: 'elf', cls: 'Brujo', tint: '#542A5E', hp: 242, xp: 230, goldMin: 40, goldMax: 68, dropChance: 0.7 },
      { id: 'tp_4', name: 'Guardia sombrío', lv: 25, x: -24, z: -18, race: 'human', cls: 'Guardián', tint: '#2E2633', hp: 262, xp: 252, goldMin: 44, goldMax: 74, dropChance: 0.72 },
      { id: 'tp_5', name: 'Sabueso abisal', lv: 24, x: 4, z: 20, race: 'human', cls: 'Guardián', scale: 1.08, hp: 250, xp: 240, goldMin: 42, goldMax: 72, dropChance: 0.7, beastKind: 'wolf' },
      { id: 'tp_6', name: 'Campeón de ceniza oscura', lv: 26, x: 22, z: -24, race: 'orc', cls: 'Berserker', tint: '#47222C', hp: 274, xp: 268, goldMin: 46, goldMax: 78, dropChance: 0.74 },
      { id: 'tp_elite', name: 'Ejecutor del Umbral', lv: 28, x: 0, z: -2, race: 'orc', cls: 'Inquisidor', tint: '#631D30', scale: 1.38, hp: 425, isElite: true, isWandering: true, patrolRadius: 7, xp: 400, goldMin: 82, goldMax: 138, dropChance: 1.0 },
      { id: 'tp_boss', name: 'Señor del Abismo Kael', lv: 30, x: 14, z: -26, race: 'human', cls: 'Paladín', tint: '#591A3B', scale: 1.58, hp: 590, isBoss: true, isWandering: true, patrolRadius: 5, xp: 640, goldMin: 155, goldMax: 260, dropChance: 1.0 },
    ],
  },

  cueva_cristales: {
    id: 'cueva_cristales',
    name: 'Cueva de Cristales',
    shortName: 'Cueva',
    tier: 'yellow',
    levelRange: 'Nv. 12–18',
    minLevel: 12,
    maxLevel: 18,
    faction: 'Mazmorra Individual',
    description: 'Mazmorra subterránea iluminada por cristales con campamento base, mobs de cuarzo, jefe y cofre.',
    biome: 'dungeon',
    halfSize: 34,
    bgColor: '#1E2C3A',
    groundColors: ['#2E3B4A', '#354556', '#26313E'],
    roadColor: '#4E6278',
    treeColor: '#5EE4FF',
    rockColor: '#4B5563',
    graphX: 26,
    graphY: 66,
    isDungeon: true,
    outpost: { name: 'Campamento de Mineros', kind: 'caravan', x: -12, z: 22, roofColor: '#2E5B7D', wallColor: '#8E836E' },
    gates: [
      { id: 'entrada', label: 'Tierras Intermedias', direction: 'S', x: 0, z: 28, toZoneId: 'tierras_intermedias', toGateId: 'cueva', spawnOffsetX: 0, spawnOffsetZ: 5.0, kind: 'dungeon' },
    ],
    npcs: [
      {
        id: 'npc_minero',
        name: 'Capataz Dori',
        title: 'Campamento · Nv. 12–18',
        role: 'quests',
        x: -8,
        z: 22,
        race: 'dwarf',
        cls: 'Inquisidor',
        cloth: '#3A5878',
        greeting: 'El Arquitecto despertó los cristales. ¡Derrota al jefe y abre el cofre del fondo!',
        zoneQuestFilter: 'cueva_cristales',
      },
    ],
    spawns: [
      { id: 'd_1', name: 'Centinela de cuarzo', lv: 12, x: -8, z: 10, race: 'dwarf', cls: 'Guardián', tint: '#5A7B9C', hp: 158, xp: 128, goldMin: 22, goldMax: 40, dropChance: 0.65 },
      { id: 'd_2', name: 'Centinela de cuarzo', lv: 13, x: 18, z: 16, race: 'dwarf', cls: 'Guardián', tint: '#4D6D8F', hp: 168, xp: 136, goldMin: 24, goldMax: 42, dropChance: 0.65 },
      { id: 'd_3', name: 'Acólito cristalino', lv: 14, x: 10, z: 6, race: 'elf', cls: 'Arcanista', tint: '#466FA3', hp: 160, xp: 140, goldMin: 26, goldMax: 46, dropChance: 0.65 },
      { id: 'd_4', name: 'Acólito cristalino', lv: 15, x: -20, z: 4, race: 'elf', cls: 'Elementalista', tint: '#3D6294', hp: 170, xp: 148, goldMin: 28, goldMax: 48, dropChance: 0.68 },
      { id: 'd_5', name: 'Acechador de zafiro', lv: 16, x: 20, z: -12, race: 'human', cls: 'Asesino', tint: '#325A8A', hp: 182, xp: 158, goldMin: 30, goldMax: 52, dropChance: 0.68 },
      { id: 'd_elite', name: 'Gólem de Zafiro', lv: 17, x: -12, z: -6, race: 'orc', cls: 'Guardián', tint: '#386E9E', scale: 1.32, hp: 340, isElite: true, xp: 305, goldMin: 64, goldMax: 108, dropChance: 1.0 },
      { id: 'd_boss', name: 'Arquitecto de Cristal', lv: 18, x: 0, z: -18, race: 'elf', cls: 'Elementalista', tint: '#2D6BA3', scale: 1.5, hp: 495, isBoss: true, xp: 540, goldMin: 128, goldMax: 210, dropChance: 1.0 },
    ],
    chest: { id: 'chest_cueva', x: 0, z: -26, label: 'Cofre del Arquitecto', minLevel: 15, mythicChance: 0.1 },
  },

  // ===== REGIONES MEDIAS Y ALTAS (PROGRESIÓN FIJA HASTA NV. 80) =====
  cumbres_heladas: {
    id: 'cumbres_heladas',
    name: 'Cumbres Heladas',
    shortName: 'Cumbres',
    tier: 'red',
    levelRange: 'Nv. 22–34',
    minLevel: 22,
    maxLevel: 34,
    faction: 'Forja del Juramento',
    description: 'Montañas nevadas de dificultad fija (Nv. 22–34) con guerreros de escarcha, Gigante de Escarcha y el Lobo de Hielo.',
    biome: 'snow',
    halfSize: 44,
    bgColor: '#BDD4EA',
    groundColors: ['#E4EEF6', '#D3E3F0', '#F4F8FB'],
    roadColor: '#9FB3C7',
    treeColor: '#2E6B5A',
    rockColor: '#9BB0C4',
    graphX: 62,
    graphY: 18,
    outpost: { name: 'Posada del Pino Helado', kind: 'tavern', x: -18, z: 20, roofColor: '#2B5B78', wallColor: '#D6DCE3' },
    gates: [
      { id: 'oeste', label: 'Tierras Intermedias', direction: 'W', x: -38, z: 0, toZoneId: 'tierras_intermedias', toGateId: 'este', spawnOffsetX: -5.5, spawnOffsetZ: 0, kind: 'road' },
      { id: 'sur', label: 'Tierras de Ceniza', direction: 'S', x: 0, z: 38, toZoneId: 'tierras_ceniza', toGateId: 'norte', spawnOffsetX: 0, spawnOffsetZ: 5.5, kind: 'road' },
      { id: 'este', label: 'Costa de Bruma', direction: 'E', x: 38, z: 0, toZoneId: 'costa_bruma', toGateId: 'oeste', spawnOffsetX: 5.5, spawnOffsetZ: 0, kind: 'road' },
    ],
    npcs: [
      {
        id: 'npc_posadera_cumbres',
        name: 'Tabernera Astrid',
        title: 'Pino Helado · Nv. 22–34',
        role: 'quests',
        x: -14,
        z: 20,
        race: 'dwarf',
        cls: 'Clérigo',
        cloth: '#355A7A',
        greeting: 'Caliéntate junto al fuego. Los guerreros de escarcha y el Lobo de hielo dominan estas cumbres.',
        zoneQuestFilter: 'cumbres_heladas',
      },
    ],
    spawns: [
      { id: 'c_1', name: 'Guerrero de escarcha', lv: 22, x: -10, z: 6, race: 'dwarf', cls: 'Guardián', tint: '#789EC4', hp: 235, xp: 218, goldMin: 36, goldMax: 60, dropChance: 0.65 },
      { id: 'c_2', name: 'Guerrero de escarcha', lv: 25, x: 14, z: 4, race: 'dwarf', cls: 'Guardián', tint: '#688EB5', hp: 258, xp: 245, goldMin: 42, goldMax: 68, dropChance: 0.68 },
      { id: 'c_3', name: 'Guerrero de escarcha', lv: 26, x: 26, z: 22, race: 'orc', cls: 'Berserker', tint: '#5F84AB', hp: 268, xp: 255, goldMin: 44, goldMax: 72, dropChance: 0.68 },
      { id: 'c_4', name: 'Acechador boreal', lv: 28, x: -16, z: -14, race: 'elf', cls: 'Explorador', tint: '#5F84A8', hp: 282, xp: 278, goldMin: 48, goldMax: 78, dropChance: 0.7 },
      { id: 'c_5', name: 'Acechador boreal', lv: 30, x: 24, z: -18, race: 'elf', cls: 'Asesino', tint: '#50759A', hp: 298, xp: 295, goldMin: 50, goldMax: 84, dropChance: 0.7 },
      { id: 'c_6', name: 'Lobo nival', lv: 27, x: -28, z: -2, race: 'human', cls: 'Guardián', scale: 1.05, hp: 274, xp: 268, goldMin: 46, goldMax: 74, dropChance: 0.68, beastKind: 'wolf' },
      { id: 'c_elite', name: 'Gigante de Escarcha', lv: 32, x: -26, z: -26, race: 'orc', cls: 'Guardián', tint: '#3F6E9C', scale: 1.38, hp: 460, isElite: true, isWandering: true, patrolRadius: 6, xp: 430, goldMin: 86, goldMax: 145, dropChance: 1.0 },
      { id: 'c_boss', name: 'Lobo de hielo', lv: 34, x: 0, z: -22, race: 'human', cls: 'Guardián', scale: 1.5, hp: 610, isBoss: true, beastKind: 'wolf', xp: 680, goldMin: 165, goldMax: 275, dropChance: 1.0 },
    ],
  },

  tierras_ceniza: {
    id: 'tierras_ceniza',
    name: 'Tierras de Ceniza',
    shortName: 'Ceniza',
    tier: 'red',
    levelRange: 'Nv. 30–42',
    minLevel: 30,
    maxLevel: 42,
    faction: 'Pacto de la Ceniza',
    description: 'Fallas volcánicas (Nv. 30–42) para héroes recién especializados con tropas de magma y el Coloso de hierro.',
    biome: 'ash',
    halfSize: 44,
    bgColor: '#5E403E',
    groundColors: ['#453C3C', '#51464A', '#3A3234'],
    roadColor: '#6E4C3E',
    treeColor: '#2A2120',
    rockColor: '#2B2628',
    graphX: 62,
    graphY: 50,
    outpost: { name: 'Cantina del Brasero', kind: 'tavern', x: 18, z: -18, roofColor: '#9A2E1A', wallColor: '#4A3936' },
    gates: [
      { id: 'oeste', label: 'Tierras Profundas', direction: 'W', x: -38, z: 0, toZoneId: 'tierras_profundas', toGateId: 'este', spawnOffsetX: -5.5, spawnOffsetZ: 0, kind: 'road' },
      { id: 'norte', label: 'Cumbres Heladas', direction: 'N', x: 0, z: -38, toZoneId: 'cumbres_heladas', toGateId: 'sur', spawnOffsetX: 0, spawnOffsetZ: -5.5, kind: 'road' },
      { id: 'sur', label: 'Desierto de Drakhar', direction: 'S', x: 0, z: 38, toZoneId: 'desierto_drakhar', toGateId: 'norte', spawnOffsetX: 0, spawnOffsetZ: 5.5, kind: 'road' },
      { id: 'este', label: 'Bosque del Crepúsculo', direction: 'E', x: 38, z: 0, toZoneId: 'bosque_crepusculo', toGateId: 'oeste', spawnOffsetX: 5.5, spawnOffsetZ: 0, kind: 'road' },
    ],
    npcs: [
      {
        id: 'npc_cantinero_ceniza',
        name: 'Cantinero Korr',
        title: 'El Brasero · Nv. 30–42',
        role: 'quests',
        x: 15,
        z: -15,
        race: 'orc',
        cls: 'Berserker',
        cloth: '#7A2E20',
        greeting: 'Aquí empieza la prueba de los héroes especializados (Nv. 30–42). Acaba con el Coloso de hierro.',
        zoneQuestFilter: 'tierras_ceniza',
      },
    ],
    spawns: [
      { id: 'a_1', name: 'Guerrero de ceniza', lv: 31, x: -10, z: -6, race: 'orc', cls: 'Berserker', tint: '#382E30', hp: 310, xp: 300, goldMin: 50, goldMax: 84, dropChance: 0.7 },
      { id: 'a_2', name: 'Piromante de escoria', lv: 34, x: 14, z: 8, race: 'orc', cls: 'Elementalista', tint: '#5C2218', hp: 332, xp: 325, goldMin: 56, goldMax: 92, dropChance: 0.7 },
      { id: 'a_3', name: 'Guardia de obsidiana', lv: 36, x: -18, z: 16, race: 'dwarf', cls: 'Inquisidor', tint: '#2B2426', hp: 350, xp: 348, goldMin: 60, goldMax: 98, dropChance: 0.72 },
      { id: 'a_4', name: 'Sabueso ígneo', lv: 37, x: -4, z: -24, race: 'human', cls: 'Guardián', scale: 1.08, hp: 356, xp: 355, goldMin: 62, goldMax: 102, dropChance: 0.72, beastKind: 'wolf' },
      { id: 'a_5', name: 'Piromante de escoria', lv: 38, x: 26, z: 24, race: 'elf', cls: 'Brujo', tint: '#6E261A', hp: 364, xp: 368, goldMin: 65, goldMax: 108, dropChance: 0.72 },
      { id: 'a_elite', name: 'Verdugo de Magma', lv: 40, x: 24, z: -2, race: 'orc', cls: 'Berserker', tint: '#802315', scale: 1.4, hp: 560, isElite: true, isWandering: true, patrolRadius: 7, xp: 520, goldMin: 108, goldMax: 175, dropChance: 1.0 },
      { id: 'a_boss', name: 'Coloso de hierro', lv: 42, x: 0, z: 22, race: 'orc', cls: 'Berserker', tint: '#6E7278', scale: 1.9, hp: 760, isBoss: true, isWandering: true, patrolRadius: 5, xp: 840, goldMin: 190, goldMax: 320, dropChance: 1.0 },
    ],
  },

  desierto_drakhar: {
    id: 'desierto_drakhar',
    name: 'Desierto de Drakhar',
    shortName: 'Drakhar',
    tier: 'red',
    levelRange: 'Nv. 38–50',
    minLevel: 38,
    maxLevel: 50,
    faction: 'Círculo del Velo',
    description: 'Dunas doradas de dificultad fija (Nv. 38–50) con la Caravana de Drakhar y el Faraón de las Dunas.',
    biome: 'desert',
    halfSize: 44,
    bgColor: '#E3C290',
    groundColors: ['#DCB570', '#E6C482', '#D0A762'],
    roadColor: '#B88E52',
    treeColor: '#4D8A45',
    rockColor: '#B98A52',
    graphX: 62,
    graphY: 82,
    outpost: { name: 'Caravana de Drakhar', kind: 'caravan', x: -18, z: 18, roofColor: '#2B8E9C', wallColor: '#E8D2A8' },
    gates: [
      { id: 'oeste', label: 'Tierras Profundas', direction: 'W', x: -38, z: 0, toZoneId: 'tierras_profundas', toGateId: 'sureste', spawnOffsetX: -5.5, spawnOffsetZ: 0, kind: 'road' },
      { id: 'norte', label: 'Tierras de Ceniza', direction: 'N', x: -6, z: -38, toZoneId: 'tierras_ceniza', toGateId: 'sur', spawnOffsetX: 0, spawnOffsetZ: -5.5, kind: 'road' },
      { id: 'este', label: 'Ciudadela de Hierro', direction: 'E', x: 38, z: 0, toZoneId: 'citadela_hierro', toGateId: 'oeste', spawnOffsetX: 5.5, spawnOffsetZ: 0, kind: 'road' },
    ],
    npcs: [
      {
        id: 'npc_caravanero',
        name: 'Jefe Tariq',
        title: 'Caravana · Nv. 38–50',
        role: 'quests',
        x: -14,
        z: 16,
        race: 'human',
        cls: 'Explorador',
        cloth: '#2B6E7D',
        greeting: 'Nuestros carros están bloqueados por saqueadores de dunas (Nv. 38–50). ¡Abre paso hacia la Ciudadela de Hierro!',
        zoneQuestFilter: 'desierto_drakhar',
      },
    ],
    spawns: [
      { id: 'dr_1', name: 'Merodeador del desierto', lv: 39, x: -10, z: -10, race: 'orc', cls: 'Duelista', tint: '#9B6A37', hp: 375, xp: 375, goldMin: 66, goldMax: 112, dropChance: 0.7 },
      { id: 'dr_2', name: 'Saqueador de dunas', lv: 42, x: 10, z: 12, race: 'human', cls: 'Asesino', tint: '#80572C', hp: 395, xp: 400, goldMin: 72, goldMax: 120, dropChance: 0.72 },
      { id: 'dr_3', name: 'Chacal de arena', lv: 44, x: 6, z: 28, race: 'human', cls: 'Guardián', scale: 1.05, hp: 412, xp: 420, goldMin: 76, goldMax: 126, dropChance: 0.72, beastKind: 'wolf' },
      { id: 'dr_4', name: 'Oráculo del sol', lv: 46, x: 16, z: -14, race: 'elf', cls: 'Oráculo', tint: '#C29248', hp: 428, xp: 445, goldMin: 80, goldMax: 132, dropChance: 0.74 },
      { id: 'dr_elite', name: 'Señor de la Tormenta', lv: 48, x: 6, z: 0, race: 'orc', cls: 'Chamán', tint: '#7A4F22', scale: 1.38, hp: 620, isElite: true, isWandering: true, patrolRadius: 9, xp: 610, goldMin: 128, goldMax: 210, dropChance: 1.0 },
      { id: 'dr_boss', name: 'Faraón de las Dunas', lv: 50, x: 26, z: -26, race: 'human', cls: 'Inquisidor', tint: '#A67A2E', scale: 1.6, hp: 840, isBoss: true, isWandering: true, patrolRadius: 5, xp: 960, goldMin: 225, goldMax: 375, dropChance: 1.0 },
    ],
  },

  costa_bruma: {
    id: 'costa_bruma',
    name: 'Costa de Bruma',
    shortName: 'Costa Bruma',
    tier: 'red',
    levelRange: 'Nv. 48–60',
    minLevel: 48,
    maxLevel: 60,
    faction: 'Círculo del Velo',
    description: 'Acantilados envueltos en niebla marina (Nv. 48–60), corsarios espectrales y ruinas hundidas.',
    biome: 'snow',
    halfSize: 44,
    bgColor: '#7B98A8',
    groundColors: ['#6F8A96', '#7F9BA8', '#5D7682'],
    roadColor: '#9E9A8A',
    treeColor: '#365F59',
    rockColor: '#56646E',
    graphX: 78,
    graphY: 22,
    outpost: { name: 'Taberna del Faro', kind: 'tavern', x: -18, z: 18, roofColor: '#2B5B6E', wallColor: '#CBD4D8' },
    gates: [
      { id: 'oeste', label: 'Cumbres Heladas', direction: 'W', x: -38, z: 0, toZoneId: 'cumbres_heladas', toGateId: 'este', spawnOffsetX: -5.5, spawnOffsetZ: 0, kind: 'road' },
      { id: 'sur', label: 'Bosque del Crepúsculo', direction: 'S', x: 0, z: 38, toZoneId: 'bosque_crepusculo', toGateId: 'norte', spawnOffsetX: 0, spawnOffsetZ: 5.5, kind: 'road' },
      { id: 'este', label: 'Herida Astral', direction: 'E', x: 38, z: 12, toZoneId: 'herida_astral', toGateId: 'norte', spawnOffsetX: 0, spawnOffsetZ: 6.0, kind: 'portal' },
    ],
    npcs: [
      {
        id: 'npc_faro',
        name: 'Capitana Solís',
        title: 'El Faro · Nv. 48–60',
        role: 'quests',
        x: -14,
        z: 18,
        race: 'human',
        cls: 'Explorador',
        cloth: '#2D5869',
        greeting: 'La niebla trae espectros del mar (Nv. 48–60). Hundamos al Corsario Espectral Malcor antes de que tome el faro.',
        zoneQuestFilter: 'costa_bruma',
      },
    ],
    spawns: [
      { id: 'cb_1', name: 'Corsario de niebla', lv: 48, x: -10, z: -8, race: 'human', cls: 'Duelista', tint: '#3F5D6B', hp: 445, xp: 470, goldMin: 84, goldMax: 140, dropChance: 0.74 },
      { id: 'cb_2', name: 'Marinero espectral', lv: 52, x: 14, z: 8, race: 'elf', cls: 'Asesino', tint: '#385C6E', hp: 478, xp: 515, goldMin: 92, goldMax: 152, dropChance: 0.75 },
      { id: 'cb_3', name: 'Místico de la marea', lv: 55, x: 22, z: -14, race: 'elf', cls: 'Oráculo', tint: '#2E627A', hp: 498, xp: 555, goldMin: 98, goldMax: 162, dropChance: 0.76 },
      { id: 'cb_4', name: 'Bestia de arrecife', lv: 56, x: -24, z: -16, race: 'human', cls: 'Guardián', scale: 1.1, hp: 515, xp: 575, goldMin: 102, goldMax: 170, dropChance: 0.76, beastKind: 'wolf' },
      { id: 'cb_elite', name: 'Contramaestre de Sal', lv: 58, x: 0, z: -4, race: 'orc', cls: 'Berserker', tint: '#2C4959', scale: 1.4, hp: 690, isElite: true, isWandering: true, patrolRadius: 7, xp: 710, goldMin: 150, goldMax: 245, dropChance: 1.0 },
      { id: 'cb_boss', name: 'Corsario Espectral Malcor', lv: 60, x: 18, z: -26, race: 'human', cls: 'Duelista', tint: '#1F3E54', scale: 1.62, hp: 920, isBoss: true, isWandering: true, patrolRadius: 5, xp: 1120, goldMin: 260, goldMax: 430, dropChance: 1.0 },
    ],
  },

  bosque_crepusculo: {
    id: 'bosque_crepusculo',
    name: 'Bosque del Crepúsculo',
    shortName: 'Crepúsculo',
    tier: 'black',
    levelRange: 'Nv. 56–68',
    minLevel: 56,
    maxLevel: 68,
    faction: 'Círculo del Velo',
    description: 'Bosque maldito de alto nivel (Nv. 56–68), guardianes corrompidos y el Señor Sombrío Sylva.',
    biome: 'forest',
    halfSize: 44,
    bgColor: '#2B2338',
    groundColors: ['#2F3530', '#38403A', '#262B28'],
    roadColor: '#695C6E',
    treeColor: '#4A315E',
    rockColor: '#443E4D',
    graphX: 78,
    graphY: 52,
    outpost: { name: 'Campamento del Ocaso', kind: 'caravan', x: -18, z: 20, roofColor: '#5B2D7A', wallColor: '#4E4459' },
    gates: [
      { id: 'oeste', label: 'Tierras de Ceniza', direction: 'W', x: -38, z: 0, toZoneId: 'tierras_ceniza', toGateId: 'este', spawnOffsetX: -5.5, spawnOffsetZ: 0, kind: 'road' },
      { id: 'norte', label: 'Costa de Bruma', direction: 'N', x: 0, z: -38, toZoneId: 'costa_bruma', toGateId: 'sur', spawnOffsetX: 0, spawnOffsetZ: -5.5, kind: 'road' },
      { id: 'sur', label: 'Ciudadela de Hierro', direction: 'S', x: 0, z: 38, toZoneId: 'citadela_hierro', toGateId: 'norte', spawnOffsetX: 0, spawnOffsetZ: 5.5, kind: 'road' },
      { id: 'este', label: 'Herida Astral', direction: 'E', x: 38, z: 0, toZoneId: 'herida_astral', toGateId: 'oeste', spawnOffsetX: 6.0, spawnOffsetZ: 0, kind: 'portal' },
    ],
    npcs: [
      {
        id: 'npc_ocaso',
        name: 'Vigilante Nyra',
        title: 'El Ocaso · Nv. 56–68',
        role: 'quests',
        x: -14,
        z: 18,
        race: 'elf',
        cls: 'Brujo',
        cloth: '#4F2B6B',
        greeting: 'Las sombras antiguas se ciernen sobre el bosque (Nv. 56–68). Solo derrotando a Sylva se abrirá la ruta más segura a la Herida Astral.',
        zoneQuestFilter: 'bosque_crepusculo',
      },
    ],
    spawns: [
      { id: 'bc_1', name: 'Espectro de corteza', lv: 57, x: -12, z: -6, race: 'elf', cls: 'Explorador', tint: '#3F2D54', hp: 525, xp: 590, goldMin: 105, goldMax: 175, dropChance: 0.78 },
      { id: 'bc_2', name: 'Acechador lunar', lv: 60, x: 14, z: 8, race: 'elf', cls: 'Asesino', tint: '#36234D', hp: 560, xp: 635, goldMin: 112, goldMax: 186, dropChance: 0.8 },
      { id: 'bc_3', name: 'Druida caído', lv: 63, x: 22, z: -18, race: 'elf', cls: 'Oráculo', tint: '#4E2A6E', hp: 585, xp: 675, goldMin: 120, goldMax: 198, dropChance: 0.8 },
      { id: 'bc_4', name: 'Lobo del ocaso', lv: 62, x: -24, z: -16, race: 'human', cls: 'Guardián', scale: 1.12, hp: 575, xp: 660, goldMin: 118, goldMax: 195, dropChance: 0.8, beastKind: 'wolf' },
      { id: 'bc_elite', name: 'Cazador del Vacío', lv: 66, x: 0, z: -2, race: 'orc', cls: 'Duelista', tint: '#421D52', scale: 1.42, hp: 780, isElite: true, isWandering: true, patrolRadius: 7, xp: 820, goldMin: 175, goldMax: 290, dropChance: 1.0 },
      { id: 'bc_boss', name: 'Señor Sombrío Sylva', lv: 68, x: 12, z: -26, race: 'elf', cls: 'Brujo', tint: '#341347', scale: 1.65, hp: 1020, isBoss: true, isWandering: true, patrolRadius: 5, xp: 1280, goldMin: 300, goldMax: 500, dropChance: 1.0 },
    ],
  },

  citadela_hierro: {
    id: 'citadela_hierro',
    name: 'Ciudadela de Hierro',
    shortName: 'C. Hierro',
    tier: 'black',
    levelRange: 'Nv. 64–74',
    minLevel: 64,
    maxLevel: 74,
    faction: 'Forja del Juramento',
    description: 'Bastión militar de hierro y ceniza (Nv. 64–74) custodiado por la legión del General Hierro Negro.',
    biome: 'fortress',
    halfSize: 42,
    bgColor: '#362D2E',
    groundColors: ['#4A4447', '#3F393C', '#564E52'],
    roadColor: '#7A7068',
    treeColor: '#7A4235',
    rockColor: '#383336',
    graphX: 78,
    graphY: 82,
    outpost: { name: 'Forja del Exilio', kind: 'tavern', x: -22, z: 22, roofColor: '#6B3424', wallColor: '#52494A' },
    gates: [
      { id: 'oeste', label: 'Desierto de Drakhar', direction: 'W', x: -36, z: 0, toZoneId: 'desierto_drakhar', toGateId: 'este', spawnOffsetX: -5.5, spawnOffsetZ: 0, kind: 'road' },
      { id: 'norte', label: 'Bosque del Crepúsculo', direction: 'N', x: 0, z: -36, toZoneId: 'bosque_crepusculo', toGateId: 'sur', spawnOffsetX: 0, spawnOffsetZ: -5.5, kind: 'road' },
      { id: 'este', label: 'Herida Astral', direction: 'E', x: 36, z: -12, toZoneId: 'herida_astral', toGateId: 'sur', spawnOffsetX: 0, spawnOffsetZ: -6.0, kind: 'portal' },
    ],
    npcs: [
      {
        id: 'npc_forja_exilio',
        name: 'Herrera Bruna',
        title: 'Forja Exilio · Nv. 64–74',
        role: 'quests',
        x: -18,
        z: 20,
        race: 'dwarf',
        cls: 'Paladín',
        cloth: '#6B3424',
        greeting: 'Esta ciudadela forja armas para el fin del mundo (Nv. 64–74). Derrota al General Hierro Negro y prepárate para la Herida Astral.',
        zoneQuestFilter: 'citadela_hierro',
      },
    ],
    spawns: [
      { id: 'ch_1', name: 'Legionario de hierro', lv: 65, x: -12, z: -8, race: 'dwarf', cls: 'Guardián', tint: '#545861', hp: 595, xp: 695, goldMin: 125, goldMax: 210, dropChance: 0.82 },
      { id: 'ch_2', name: 'Artillero de escoria', lv: 68, x: 14, z: 10, race: 'orc', cls: 'Elementalista', tint: '#6E3629', hp: 625, xp: 740, goldMin: 135, goldMax: 225, dropChance: 0.82 },
      { id: 'ch_3', name: 'Paladín caído', lv: 70, x: 18, z: -18, race: 'human', cls: 'Paladín', tint: '#3F3A40', hp: 655, xp: 785, goldMin: 145, goldMax: 240, dropChance: 0.84 },
      { id: 'ch_4', name: 'Bestia acorazada', lv: 69, x: -20, z: -18, race: 'human', cls: 'Guardián', scale: 1.15, hp: 645, xp: 770, goldMin: 140, goldMax: 230, dropChance: 0.84, beastKind: 'wolf' },
      { id: 'ch_elite', name: 'Comandante de la Forja', lv: 72, x: 4, z: 2, race: 'dwarf', cls: 'Berserker', tint: '#7A2A1E', scale: 1.44, hp: 850, isElite: true, isWandering: true, patrolRadius: 6, xp: 940, goldMin: 200, goldMax: 330, dropChance: 1.0 },
      { id: 'ch_boss', name: 'General Hierro Negro', lv: 74, x: 0, z: -24, race: 'orc', cls: 'Inquisidor', tint: '#2B2B30', scale: 1.72, hp: 1120, isBoss: true, isWandering: true, patrolRadius: 5, xp: 1420, goldMin: 340, goldMax: 560, dropChance: 1.0 },
    ],
  },

  herida_astral: {
    id: 'herida_astral',
    name: 'Herida Astral',
    shortName: 'H. Astral',
    tier: 'black',
    levelRange: 'Nv. 68–80',
    minLevel: 68,
    maxLevel: 80,
    faction: 'Herida Astral',
    description: 'Fortaleza octogonal de alto nivel (Nv. 68–80) con el Puesto de Asedio y el jefe mundial Dragón de Asteria.',
    biome: 'fortress',
    halfSize: 40,
    bgColor: '#3D2A3F',
    groundColors: ['#5C5663', '#4F4957', '#68616E'],
    roadColor: '#8D8A80',
    treeColor: '#8E5EA2',
    rockColor: '#48434E',
    graphX: 92,
    graphY: 52,
    outpost: { name: 'Puesto del Asedio', kind: 'caravan', x: -24, z: 22, roofColor: '#6D358C', wallColor: '#564E63' },
    gates: [
      { id: 'oeste', label: 'Bosque del Crepúsculo', direction: 'W', x: -34, z: 0, toZoneId: 'bosque_crepusculo', toGateId: 'este', spawnOffsetX: -5.5, spawnOffsetZ: 0, kind: 'portal' },
      { id: 'norte', label: 'Costa de Bruma', direction: 'N', x: 0, z: -34, toZoneId: 'costa_bruma', toGateId: 'este', spawnOffsetX: -5.5, spawnOffsetZ: 0, kind: 'portal' },
      { id: 'sur', label: 'Ciudadela de Hierro', direction: 'S', x: 0, z: 34, toZoneId: 'citadela_hierro', toGateId: 'este', spawnOffsetX: -5.5, spawnOffsetZ: 0, kind: 'portal' },
    ],
    npcs: [
      {
        id: 'npc_heraldo_astral',
        name: 'Heraldo Valen',
        title: 'Asedio · Nv. 68–80',
        role: 'quests',
        x: -20,
        z: 20,
        race: 'human',
        cls: 'Oráculo',
        cloth: '#4F2B6B',
        greeting: 'El Dragón de Asteria (Nv. 80) domina la ciudadela. Solo los héroes más poderosos logran derrotarlo.',
        zoneQuestFilter: 'herida_astral',
      },
    ],
    spawns: [
      { id: 'h_1', name: 'Acólito del Vacío', lv: 68, x: -15, z: -12, race: 'elf', cls: 'Brujo', tint: '#3F2354', hp: 625, isElite: true, xp: 750, goldMin: 130, goldMax: 220, dropChance: 0.85 },
      { id: 'h_2', name: 'Acólito del Vacío', lv: 71, x: 20, z: -20, race: 'elf', cls: 'Arcanista', tint: '#4E2A69', hp: 660, isElite: true, xp: 810, goldMin: 145, goldMax: 240, dropChance: 0.85 },
      { id: 'h_3', name: 'Caballero de la Herida', lv: 74, x: 15, z: 12, race: 'human', cls: 'Inquisidor', tint: '#422229', hp: 700, isElite: true, xp: 880, goldMin: 165, goldMax: 270, dropChance: 0.9 },
      { id: 'h_4', name: 'Caballero de la Herida', lv: 76, x: -18, z: 6, race: 'orc', cls: 'Paladín', tint: '#3A1C26', hp: 730, isElite: true, xp: 940, goldMin: 175, goldMax: 290, dropChance: 0.9 },
      { id: 'h_5', name: 'Centinela astral', lv: 72, x: 0, z: 24, race: 'dwarf', cls: 'Guardián', tint: '#5A3A70', hp: 680, xp: 840, goldMin: 150, goldMax: 250, dropChance: 0.88 },
      { id: 'h_6', name: 'Centinela astral', lv: 75, x: -4, z: -24, race: 'dwarf', cls: 'Inquisidor', tint: '#4A2C5E', hp: 715, xp: 910, goldMin: 170, goldMax: 280, dropChance: 0.88 },
      { id: 'h_boss', name: 'Dragón de Asteria', lv: 80, x: 0, z: 0, race: 'human', cls: 'Guardián', scale: 2.05, hp: 1450, isBoss: true, beastKind: 'dragon', xp: 2400, goldMin: 480, goldMax: 800, dropChance: 1.0 },
    ],
  },
};

export const ZONE_LIST: ZoneClusterDef[] = Object.values(WORLD_ZONES);
