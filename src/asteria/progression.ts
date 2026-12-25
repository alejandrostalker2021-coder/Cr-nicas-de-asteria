import { RaceId, SkillDef } from './data';
import { SupplyId } from './items';
import { ZoneId } from './worldZones';

export interface FactionDef {
  id: string;
  name: string;
  race: RaceId;
  color: string;
  identity: string;
  capitalSummary: string;
  description: string;
  titleReward: string;
}

export const FACTIONS: FactionDef[] = [
  {
    id: 'alianza_alba',
    name: 'Alianza del Alba',
    race: 'human',
    color: '#60A5FA',
    identity: 'Disciplina, liderazgo, adaptabilidad y protección.',
    capitalSummary: 'Capital humana (Pueblo de Valdoria): mercado, instructores, herrero, almacén y centro de misiones.',
    description: 'Alianza inicial de los Humanos. Las alianzas entre razas siguen siendo posibles según la reputación.',
    titleReward: 'Escudo del Alba',
  },
  {
    id: 'pacto_ceniza',
    name: 'Pacto de la Ceniza',
    race: 'orc',
    color: '#F87171',
    identity: 'Fuerza, resistencia y dominio del combate.',
    capitalSummary: 'Fortaleza orca (Bastión de Kargath): campos de entrenamiento, comerciantes y centro de misiones.',
    description: 'Fuerza inicial de los Orcos. Forjada para resistir en las tierras volcánicas y batallas campales.',
    titleReward: 'Hijo de la Ceniza',
  },
  {
    id: 'circulo_velo',
    name: 'Círculo del Velo',
    race: 'elf',
    color: '#4ADE80',
    identity: 'Magia, precisión, naturaleza y percepción.',
    capitalSummary: 'Ciudad élfica (Santuario de Sylvaris): santuarios, centros de estudio, comerciantes e instructores.',
    description: 'Círculo inicial de los Elfos. Custodios del bosque plateado y del equilibrio mágico.',
    titleReward: 'Vigía del Velo',
  },
  {
    id: 'forja_juramento',
    name: 'Forja del Juramento',
    race: 'dwarf',
    color: '#FBBF24',
    identity: 'Resistencia, ingeniería, fabricación y defensa.',
    capitalSummary: 'Fortaleza subterránea (Ciudadela de Khaz-Dum): herrerías, talleres, comerciantes y misiones.',
    description: 'Hermandad inicial de los Enanos. Artesanos invencibles de las montañas nevadas.',
    titleReward: 'Juramentado de Hierro',
  },
];

export function getReputationTier(rep: number): { label: string; next: number } {
  if (rep >= 1000) return { label: 'Exaltado', next: 1000 };
  if (rep >= 600) return { label: 'Venerado', next: 1000 };
  if (rep >= 300) return { label: 'Honrado', next: 600 };
  if (rep >= 100) return { label: 'Amistoso', next: 300 };
  return { label: 'Neutral', next: 100 };
}

export interface QuestDef {
  id: string;
  title: string;
  summary: string;
  zoneId: ZoneId;
  giverLabel: string;
  kind: 'kill' | 'visit' | 'boss' | 'chest';
  target: number;
  targetName?: string;
  targetEnemyMatch?: string;
  xpReward: number;
  goldReward: number;
  factionId: string;
  repReward: number;
  rewardItemLevel: number; // Garantiza 1 ítem de equipo por misión
  rewardItemIsBoss?: boolean;
  suppliesReward: { id: SupplyId; qty: number }[];
}

export const STARTER_QUESTS: QuestDef[] = [
  // ---- CAPITALES (mobs y jefe en las afueras) ----
  {
    id: 'q_val_bandidos',
    title: 'Perímetro de Valdoria',
    summary: 'Derrota 2 lobos o bandidos en las afueras de Valdoria.',
    zoneId: 'valdoria_pueblo',
    giverLabel: 'Taberna del Alba',
    kind: 'kill',
    target: 2,
    xpReward: 160,
    goldReward: 45,
    factionId: 'alianza_alba',
    repReward: 80,
    rewardItemLevel: 2,
    suppliesReward: [
      { id: 'pocion_vida', qty: 2 },
      { id: 'pocion_mana', qty: 1 },
    ],
  },
  {
    id: 'q_val_jefe',
    title: 'El Jefe Bandido Marco',
    summary: 'Derrota al Jefe Bandido Marco al sureste de Valdoria.',
    zoneId: 'valdoria_pueblo',
    giverLabel: 'Taberna del Alba',
    kind: 'boss',
    target: 1,
    targetName: 'Jefe Bandido Marco',
    xpReward: 260,
    goldReward: 85,
    factionId: 'alianza_alba',
    repReward: 130,
    rewardItemLevel: 5,
    rewardItemIsBoss: true,
    suppliesReward: [
      { id: 'pocion_vida', qty: 2 },
      { id: 'elixir_fuerza', qty: 1 },
    ],
  },
  {
    id: 'q_val_historia',
    title: 'Crónicas de la Herida',
    summary: 'Escucha la historia inicial y cruza el portal norte hacia la Mazmorra de Prueba.',
    zoneId: 'valdoria_pueblo',
    giverLabel: 'Taberna del Alba',
    kind: 'visit',
    target: 1,
    targetName: 'mazmorra_prueba',
    xpReward: 140,
    goldReward: 55,
    factionId: 'alianza_alba',
    repReward: 95,
    rewardItemLevel: 3,
    suppliesReward: [
      { id: 'pocion_vida', qty: 3 },
      { id: 'pocion_mana', qty: 2 },
    ],
  },
  {
    id: 'q_syl_bosque',
    title: 'Sombra en Sylvaris',
    summary: 'Derrota 2 sátiros o lobos en las afueras de Sylvaris.',
    zoneId: 'santuario_sylvaris',
    giverLabel: 'Pabellón del Velo',
    kind: 'kill',
    target: 2,
    xpReward: 165,
    goldReward: 48,
    factionId: 'circulo_velo',
    repReward: 85,
    rewardItemLevel: 2,
    suppliesReward: [
      { id: 'pocion_mana', qty: 2 },
      { id: 'pocion_vida', qty: 1 },
    ],
  },
  {
    id: 'q_syl_jefe',
    title: 'Guardián Corrompido',
    summary: 'Vence al Guardián Corrompido en el borde de Sylvaris.',
    zoneId: 'santuario_sylvaris',
    giverLabel: 'Pabellón del Velo',
    kind: 'boss',
    target: 1,
    targetName: 'Guardián Corrompido',
    xpReward: 270,
    goldReward: 90,
    factionId: 'circulo_velo',
    repReward: 135,
    rewardItemLevel: 5,
    rewardItemIsBoss: true,
    suppliesReward: [
      { id: 'pocion_mana', qty: 2 },
      { id: 'tonico_escudo', qty: 1 },
    ],
  },
  {
    id: 'q_kar_estepa',
    title: 'Honor de Kargath',
    summary: 'Derrota 2 merodeadores o bestias fuera de Kargath.',
    zoneId: 'bastion_kargath',
    giverLabel: 'Bar del Colmillo',
    kind: 'kill',
    target: 2,
    xpReward: 170,
    goldReward: 50,
    factionId: 'pacto_ceniza',
    repReward: 85,
    rewardItemLevel: 2,
    suppliesReward: [
      { id: 'pocion_vida', qty: 2 },
      { id: 'elixir_fuerza', qty: 1 },
    ],
  },
  {
    id: 'q_kar_jefe',
    title: 'Caudillo Rebelde Krag',
    summary: 'Derrota al Caudillo Rebelde Krag en el perímetro de Kargath.',
    zoneId: 'bastion_kargath',
    giverLabel: 'Bar del Colmillo',
    kind: 'boss',
    target: 1,
    targetName: 'Caudillo Rebelde Krag',
    xpReward: 280,
    goldReward: 92,
    factionId: 'pacto_ceniza',
    repReward: 140,
    rewardItemLevel: 5,
    rewardItemIsBoss: true,
    suppliesReward: [
      { id: 'pocion_vida', qty: 2 },
      { id: 'kit_reparacion', qty: 1 },
    ],
  },
  {
    id: 'q_khz_nieve',
    title: 'Juramento de Khaz-Dum',
    summary: 'Derrota 2 saqueadores o lobos en el límite de Khaz-Dum.',
    zoneId: 'ciudadela_khazdum',
    giverLabel: 'Taberna del Yunque',
    kind: 'kill',
    target: 2,
    xpReward: 170,
    goldReward: 50,
    factionId: 'forja_juramento',
    repReward: 85,
    rewardItemLevel: 2,
    suppliesReward: [
      { id: 'pocion_vida', qty: 2 },
      { id: 'tonico_escudo', qty: 1 },
    ],
  },
  {
    id: 'q_khz_jefe',
    title: 'Barbafría el Usurpador',
    summary: 'Derrota a Barbafría el Usurpador en Khaz-Dum.',
    zoneId: 'ciudadela_khazdum',
    giverLabel: 'Taberna del Yunque',
    kind: 'boss',
    target: 1,
    targetName: 'Barbafría el Usurpador',
    xpReward: 280,
    goldReward: 95,
    factionId: 'forja_juramento',
    repReward: 140,
    rewardItemLevel: 5,
    rewardItemIsBoss: true,
    suppliesReward: [
      { id: 'kit_reparacion', qty: 1 },
      { id: 'pocion_vida', qty: 2 },
    ],
  },

  // ---- ZONAS DE EXPLORACIÓN Y MAZMORRA ----
  {
    id: 'q_frontera_orcos',
    title: 'Orcos de la frontera',
    summary: 'Derrota 3 Orcos exploradores en Tierras Fronterizas.',
    zoneId: 'tierras_fronterizas',
    giverLabel: 'Bar del Roble',
    kind: 'kill',
    target: 3,
    targetEnemyMatch: 'Orco',
    xpReward: 260,
    goldReward: 75,
    factionId: 'alianza_alba',
    repReward: 120,
    rewardItemLevel: 6,
    suppliesReward: [
      { id: 'pocion_vida', qty: 3 },
      { id: 'pocion_mana', qty: 2 },
    ],
  },
  {
    id: 'q_frontera_jefe',
    title: 'Rey Saqueador Grul',
    summary: 'Acaba con el Rey Saqueador Grul al norte de la Frontera.',
    zoneId: 'tierras_fronterizas',
    giverLabel: 'Bar del Roble',
    kind: 'boss',
    target: 1,
    targetName: 'Rey Saqueador Grul',
    xpReward: 460,
    goldReward: 130,
    factionId: 'alianza_alba',
    repReward: 180,
    rewardItemLevel: 11,
    rewardItemIsBoss: true,
    suppliesReward: [
      { id: 'elixir_fuerza', qty: 2 },
      { id: 'kit_reparacion', qty: 1 },
    ],
  },
  // ---- MAZMORRA DE PRUEBA (INDIVIDUAL) ----
  {
    id: 'q_prueba_mobs',
    title: 'Prueba de combate',
    summary: 'Derrota 2 guardias o esqueletos dentro de la Mazmorra de Prueba.',
    zoneId: 'mazmorra_prueba',
    giverLabel: 'Atrio de la Prueba',
    kind: 'kill',
    target: 2,
    xpReward: 210,
    goldReward: 65,
    factionId: 'alianza_alba',
    repReward: 100,
    rewardItemLevel: 5,
    suppliesReward: [
      { id: 'pocion_vida', qty: 2 },
      { id: 'pocion_mana', qty: 2 },
    ],
  },
  {
    id: 'q_prueba_jefe',
    title: 'El Guardián de la Prueba',
    summary: 'Supera las 3 salas y derrota al Guardián de la Prueba en el Sanctum.',
    zoneId: 'mazmorra_prueba',
    giverLabel: 'Atrio de la Prueba',
    kind: 'boss',
    target: 1,
    targetName: 'Guardián de la Prueba',
    xpReward: 340,
    goldReward: 110,
    factionId: 'alianza_alba',
    repReward: 150,
    rewardItemLevel: 8,
    rewardItemIsBoss: true,
    suppliesReward: [
      { id: 'elixir_fuerza', qty: 1 },
      { id: 'tonico_escudo', qty: 1 },
    ],
  },
  {
    id: 'q_prueba_cofre',
    title: 'Recompensa de la Prueba',
    summary: 'Abre el Cofre de la Prueba al fondo de la mazmorra.',
    zoneId: 'mazmorra_prueba',
    giverLabel: 'Atrio de la Prueba',
    kind: 'chest',
    target: 1,
    xpReward: 220,
    goldReward: 80,
    factionId: 'forja_juramento',
    repReward: 100,
    rewardItemLevel: 7,
    suppliesReward: [
      { id: 'kit_reparacion', qty: 1 },
      { id: 'pocion_vida', qty: 2 },
    ],
  },
  // ---- TIERRAS INTERMEDIAS (NV. 10–22) ----
  {
    id: 'q_inter_mobs',
    title: 'Ruinas disputadas',
    summary: 'Derrota 3 enemigos en Tierras Intermedias.',
    zoneId: 'tierras_intermedias',
    giverLabel: 'Posada del Bastión Viejo',
    kind: 'kill',
    target: 3,
    xpReward: 360,
    goldReward: 105,
    factionId: 'alianza_alba',
    repReward: 140,
    rewardItemLevel: 15,
    suppliesReward: [
      { id: 'pocion_vida', qty: 3 },
      { id: 'pocion_mana', qty: 2 },
    ],
  },
  {
    id: 'q_inter_boss',
    title: 'Alcaide Corrupto Vael',
    summary: 'Vence al Alcaide Corrupto Vael en las fortalezas de Tierras Intermedias.',
    zoneId: 'tierras_intermedias',
    giverLabel: 'Posada del Bastión Viejo',
    kind: 'boss',
    target: 1,
    targetName: 'Alcaide Corrupto Vael',
    xpReward: 580,
    goldReward: 165,
    factionId: 'alianza_alba',
    repReward: 200,
    rewardItemLevel: 21,
    rewardItemIsBoss: true,
    suppliesReward: [
      { id: 'elixir_fuerza', qty: 2 },
      { id: 'kit_reparacion', qty: 1 },
    ],
  },
  // ---- TIERRAS PROFUNDAS (NV. 19–30) ----
  {
    id: 'q_prof_mobs',
    title: 'Sombras en la grieta',
    summary: 'Derrota 3 enemigos peligrosos en Tierras Profundas.',
    zoneId: 'tierras_profundas',
    giverLabel: 'Refugio de la Grieta',
    kind: 'kill',
    target: 3,
    xpReward: 520,
    goldReward: 150,
    factionId: 'forja_juramento',
    repReward: 165,
    rewardItemLevel: 24,
    suppliesReward: [
      { id: 'pocion_vida', qty: 3 },
      { id: 'tonico_escudo', qty: 2 },
    ],
  },
  {
    id: 'q_prof_boss',
    title: 'Señor del Abismo Kael',
    summary: 'Derrota al Señor del Abismo Kael y alcanza la maestría de Nv. 30.',
    zoneId: 'tierras_profundas',
    giverLabel: 'Refugio de la Grieta',
    kind: 'boss',
    target: 1,
    targetName: 'Señor del Abismo Kael',
    xpReward: 780,
    goldReward: 225,
    factionId: 'forja_juramento',
    repReward: 240,
    rewardItemLevel: 30,
    rewardItemIsBoss: true,
    suppliesReward: [
      { id: 'elixir_fuerza', qty: 2 },
      { id: 'kit_reparacion', qty: 2 },
    ],
  },
  {
    id: 'q_cueva_mobs',
    title: 'Limpieza de cuarzo',
    summary: 'Derrota 3 Centinelas o Acólitos en la Cueva de Cristales.',
    zoneId: 'cueva_cristales',
    giverLabel: 'Campamento de Mineros',
    kind: 'kill',
    target: 3,
    xpReward: 310,
    goldReward: 85,
    factionId: 'circulo_velo',
    repReward: 120,
    rewardItemLevel: 12,
    suppliesReward: [
      { id: 'pocion_mana', qty: 3 },
      { id: 'pocion_vida', qty: 2 },
    ],
  },
  {
    id: 'q_jefe_cueva',
    title: 'El Arquitecto de Cristal',
    summary: 'Derrota al jefe final de la Cueva de Cristales.',
    zoneId: 'cueva_cristales',
    giverLabel: 'Campamento de Mineros',
    kind: 'boss',
    target: 1,
    targetName: 'Arquitecto de Cristal',
    xpReward: 560,
    goldReward: 150,
    factionId: 'forja_juramento',
    repReward: 180,
    rewardItemLevel: 16,
    rewardItemIsBoss: true,
    suppliesReward: [
      { id: 'elixir_fuerza', qty: 1 },
      { id: 'tonico_escudo', qty: 2 },
    ],
  },
  {
    id: 'q_cofre_mazmorra',
    title: 'Botín de la cámara',
    summary: 'Abre el cofre de la Cueva de Cristales.',
    zoneId: 'cueva_cristales',
    giverLabel: 'Campamento de Mineros',
    kind: 'chest',
    target: 1,
    xpReward: 340,
    goldReward: 105,
    factionId: 'pacto_ceniza',
    repReward: 120,
    rewardItemLevel: 15,
    suppliesReward: [
      { id: 'kit_reparacion', qty: 1 },
      { id: 'pocion_vida', qty: 2 },
    ],
  },
  {
    id: 'q_cumbres_patrulla',
    title: 'Escarcha y acero',
    summary: 'Derrota 3 mobs en las Cumbres Heladas.',
    zoneId: 'cumbres_heladas',
    giverLabel: 'Posada del Pino Helado',
    kind: 'kill',
    target: 3,
    xpReward: 480,
    goldReward: 130,
    factionId: 'forja_juramento',
    repReward: 150,
    rewardItemLevel: 20,
    suppliesReward: [
      { id: 'pocion_vida', qty: 3 },
      { id: 'tonico_escudo', qty: 1 },
    ],
  },
  {
    id: 'q_cumbres_boss',
    title: 'Aullido del Lobo de hielo',
    summary: 'Derrota al jefe Lobo de hielo en las Cumbres Heladas.',
    zoneId: 'cumbres_heladas',
    giverLabel: 'Posada del Pino Helado',
    kind: 'boss',
    target: 1,
    targetName: 'Lobo de hielo',
    xpReward: 680,
    goldReward: 195,
    factionId: 'forja_juramento',
    repReward: 220,
    rewardItemLevel: 26,
    rewardItemIsBoss: true,
    suppliesReward: [
      { id: 'elixir_fuerza', qty: 2 },
      { id: 'kit_reparacion', qty: 1 },
    ],
  },
  {
    id: 'q_ceniza_limpieza',
    title: 'Brasas rebeldes',
    summary: 'Derrota 3 mobs en las Tierras de Ceniza.',
    zoneId: 'tierras_ceniza',
    giverLabel: 'Cantina del Brasero',
    kind: 'kill',
    target: 3,
    xpReward: 560,
    goldReward: 165,
    factionId: 'pacto_ceniza',
    repReward: 160,
    rewardItemLevel: 24,
    suppliesReward: [
      { id: 'pocion_vida', qty: 3 },
      { id: 'elixir_fuerza', qty: 1 },
    ],
  },
  {
    id: 'q_ceniza_boss',
    title: 'Caída del Coloso de hierro',
    summary: 'Derrota al Coloso de hierro en las Tierras de Ceniza.',
    zoneId: 'tierras_ceniza',
    giverLabel: 'Cantina del Brasero',
    kind: 'boss',
    target: 1,
    targetName: 'Coloso de hierro',
    xpReward: 820,
    goldReward: 230,
    factionId: 'pacto_ceniza',
    repReward: 240,
    rewardItemLevel: 28,
    rewardItemIsBoss: true,
    suppliesReward: [
      { id: 'tonico_escudo', qty: 2 },
      { id: 'kit_reparacion', qty: 1 },
    ],
  },
  {
    id: 'q_drakhar_ruta',
    title: 'Caravana segura',
    summary: 'Derrota 3 saqueadores en el Desierto de Drakhar.',
    zoneId: 'desierto_drakhar',
    giverLabel: 'Caravana de Drakhar',
    kind: 'kill',
    target: 3,
    xpReward: 560,
    goldReward: 165,
    factionId: 'circulo_velo',
    repReward: 160,
    rewardItemLevel: 24,
    suppliesReward: [
      { id: 'pocion_mana', qty: 3 },
      { id: 'pocion_vida', qty: 2 },
    ],
  },
  {
    id: 'q_drakhar_boss',
    title: 'Faraón de las Dunas',
    summary: 'Derrota al jefe Faraón de las Dunas en Drakhar.',
    zoneId: 'desierto_drakhar',
    giverLabel: 'Caravana de Drakhar',
    kind: 'boss',
    target: 1,
    targetName: 'Faraón de las Dunas',
    xpReward: 840,
    goldReward: 240,
    factionId: 'circulo_velo',
    repReward: 240,
    rewardItemLevel: 29,
    rewardItemIsBoss: true,
    suppliesReward: [
      { id: 'elixir_fuerza', qty: 2 },
      { id: 'pocion_mana', qty: 2 },
    ],
  },
  {
    id: 'q_herida_mobs',
    title: 'Vanguardia del Vacío',
    summary: 'Derrota 3 enemigos en la Herida Astral.',
    zoneId: 'herida_astral',
    giverLabel: 'Puesto del Asedio',
    kind: 'kill',
    target: 3,
    xpReward: 950,
    goldReward: 280,
    factionId: 'alianza_alba',
    repReward: 220,
    rewardItemLevel: 30,
    suppliesReward: [
      { id: 'pocion_vida', qty: 4 },
      { id: 'pocion_mana', qty: 3 },
    ],
  },
  {
    id: 'q_herida_dragon',
    title: 'Soberano de la Herida',
    summary: 'Enfrenta y derrota al Dragón de Asteria.',
    zoneId: 'herida_astral',
    giverLabel: 'Puesto del Asedio',
    kind: 'boss',
    target: 1,
    targetName: 'Dragón de Asteria',
    xpReward: 1800,
    goldReward: 500,
    factionId: 'alianza_alba',
    repReward: 320,
    rewardItemLevel: 30,
    rewardItemIsBoss: true,
    suppliesReward: [
      { id: 'elixir_fuerza', qty: 3 },
      { id: 'tonico_escudo', qty: 3 },
      { id: 'kit_reparacion', qty: 2 },
    ],
  },
  // ---- ALTO NIVEL (NV. 48–74) ----
  {
    id: 'q_costa_mobs',
    title: 'Espectros de la niebla',
    summary: 'Derrota 3 corsarios o espectros en Costa de Bruma.',
    zoneId: 'costa_bruma',
    giverLabel: 'Taberna del Faro',
    kind: 'kill',
    target: 3,
    xpReward: 840,
    goldReward: 240,
    factionId: 'circulo_velo',
    repReward: 195,
    rewardItemLevel: 54,
    suppliesReward: [
      { id: 'pocion_vida', qty: 3 },
      { id: 'pocion_mana', qty: 3 },
    ],
  },
  {
    id: 'q_costa_boss',
    title: 'Corsario Espectral Malcor',
    summary: 'Derrota al Corsario Espectral Malcor en Costa de Bruma.',
    zoneId: 'costa_bruma',
    giverLabel: 'Taberna del Faro',
    kind: 'boss',
    target: 1,
    targetName: 'Corsario Espectral Malcor',
    xpReward: 1240,
    goldReward: 340,
    factionId: 'circulo_velo',
    repReward: 260,
    rewardItemLevel: 60,
    rewardItemIsBoss: true,
    suppliesReward: [
      { id: 'elixir_fuerza', qty: 2 },
      { id: 'tonico_escudo', qty: 2 },
    ],
  },
  {
    id: 'q_crepusculo_mobs',
    title: 'Sombras del ocaso',
    summary: 'Derrota 3 guardianes caídos en Bosque del Crepúsculo.',
    zoneId: 'bosque_crepusculo',
    giverLabel: 'Campamento del Ocaso',
    kind: 'kill',
    target: 3,
    xpReward: 960,
    goldReward: 280,
    factionId: 'circulo_velo',
    repReward: 210,
    rewardItemLevel: 62,
    suppliesReward: [
      { id: 'pocion_mana', qty: 4 },
      { id: 'pocion_vida', qty: 3 },
    ],
  },
  {
    id: 'q_crepusculo_boss',
    title: 'Señor Sombrío Sylva',
    summary: 'Vence al Señor Sombrío Sylva en Bosque del Crepúsculo.',
    zoneId: 'bosque_crepusculo',
    giverLabel: 'Campamento del Ocaso',
    kind: 'boss',
    target: 1,
    targetName: 'Señor Sombrío Sylva',
    xpReward: 1420,
    goldReward: 390,
    factionId: 'circulo_velo',
    repReward: 280,
    rewardItemLevel: 68,
    rewardItemIsBoss: true,
    suppliesReward: [
      { id: 'elixir_fuerza', qty: 3 },
      { id: 'kit_reparacion', qty: 2 },
    ],
  },
  {
    id: 'q_hierro_mobs',
    title: 'Asalto a la Forja',
    summary: 'Derrota 3 enemigos de la legión en Ciudadela de Hierro.',
    zoneId: 'citadela_hierro',
    giverLabel: 'Forja del Exilio',
    kind: 'kill',
    target: 3,
    xpReward: 1080,
    goldReward: 310,
    factionId: 'forja_juramento',
    repReward: 225,
    rewardItemLevel: 69,
    suppliesReward: [
      { id: 'pocion_vida', qty: 4 },
      { id: 'tonico_escudo', qty: 2 },
    ],
  },
  {
    id: 'q_hierro_boss',
    title: 'General Hierro Negro',
    summary: 'Derrota al General Hierro Negro en Ciudadela de Hierro.',
    zoneId: 'citadela_hierro',
    giverLabel: 'Forja del Exilio',
    kind: 'boss',
    target: 1,
    targetName: 'General Hierro Negro',
    xpReward: 1580,
    goldReward: 440,
    factionId: 'forja_juramento',
    repReward: 300,
    rewardItemLevel: 74,
    rewardItemIsBoss: true,
    suppliesReward: [
      { id: 'elixir_fuerza', qty: 3 },
      { id: 'tonico_escudo', qty: 3 },
    ],
  },
];

export interface AchievementDef {
  id: string;
  category: 'Combate' | 'Exploración' | 'Colección' | 'Facciones' | 'Mazmorras';
  title: string;
  description: string;
  target: number;
  points: number;
  titleReward: string;
}

export const ACHIEVEMENTS: AchievementDef[] = [
  { id: 'ach_kills_5', category: 'Combate', title: 'Leyenda de Guerra', description: 'Derrota 5 enemigos.', target: 5, points: 10, titleReward: 'Iniciado' },
  { id: 'ach_kills_20', category: 'Combate', title: 'Hombre de Acero', description: 'Derrota 20 enemigos.', target: 20, points: 25, titleReward: 'Veterano' },
  { id: 'ach_zones_5', category: 'Exploración', title: 'Cartógrafo de Asteria', description: 'Descubre 5 zonas distintas.', target: 5, points: 20, titleReward: 'Errante' },
  { id: 'ach_zones_10', category: 'Exploración', title: 'Alma de los Reinos', description: 'Visita 10 zonas distintas del mundo.', target: 10, points: 40, titleReward: 'Explorador Real' },
  { id: 'ach_zones_16', category: 'Exploración', title: 'Señor del Atlas', description: 'Descubre las 16 regiones de Asteria (Nv. 1–80).', target: 16, points: 75, titleReward: 'Leyenda de Asteria' },
  { id: 'ach_items_12', category: 'Colección', title: 'Coleccionista II', description: 'Reúne 12 piezas entre equipo e inventario.', target: 12, points: 15, titleReward: 'Coleccionista' },
  { id: 'ach_rep_250', category: 'Facciones', title: 'Voz Respetada', description: 'Alcanza 250 de reputación con una facción.', target: 250, points: 25, titleReward: 'Emisario' },
  { id: 'ach_dungeon', category: 'Mazmorras', title: 'Medalla Mítica', description: 'Abre un cofre de mazmorra.', target: 1, points: 30, titleReward: 'Incursor' },
];

export interface WorldEventDef {
  id: string;
  title: string;
  zoneId: ZoneId;
  levelRange: string;
  status: 'Activo' | 'Próximo';
  duration: string;
  reward: string;
  description: string;
}

export const EVENTS_CALENDAR: WorldEventDef[] = [
  {
    id: 'ev_prueba',
    title: 'Apertura: Mazmorra de Prueba',
    zoneId: 'mazmorra_prueba',
    levelRange: 'Nv. 3–8',
    status: 'Activo',
    duration: 'Siempre disponible',
    reward: 'Cofre garantizado + oro + insumos.',
    description: 'Mazmorra individual de 3 salas con élite y jefe final desde Valdoria.',
  },
  {
    id: 'ev_patrulla',
    title: 'Incursión de Garra Negra',
    zoneId: 'tierras_fronterizas',
    levelRange: 'Nv. 1–11',
    status: 'Activo',
    duration: 'Ciclo de 2 h',
    reward: 'Bolsita rara + 84 oro + 100 rep.',
    description: 'El Capitán Garra Negra patrulla Tierras Fronterizas.',
  },
  {
    id: 'ev_profundas',
    title: 'Umbral de las Profundas',
    zoneId: 'tierras_profundas',
    levelRange: 'Nv. 19–30',
    status: 'Activo',
    duration: 'Hoy',
    reward: 'Botín épico rumbo a la especialización Nv. 30.',
    description: 'El Señor del Abismo Kael protege la antesala de las regiones altas.',
  },
  {
    id: 'ev_herida',
    title: 'Asedio de la Herida Astral',
    zoneId: 'herida_astral',
    levelRange: 'Nv. 68–80',
    status: 'Próximo',
    duration: 'Fin de semana',
    reward: 'Prob. mítica 10% (futura raid 8–15 jug.).',
    description: 'El Dragón de Asteria (Nv. 80) despierta en la Fortaleza central.',
  },
];

export interface EnrichedSkillMeta {
  description: string;
  castTime: number;
  cost: number;
  range: string;
  usableInMovement: boolean;
  interruptible: boolean;
  levelReq: number;
}

export function getSkillMeta(sk: SkillDef, index: number): EnrichedSkillMeta {
  const isHeal = sk.type === 'h';
  const isShield = sk.type === 's';
  const isMove = sk.type === 'm';
  const isUltimate = index === 3 || sk.cooldown >= 30;
  return {
    description:
      sk.type === 'd'
        ? 'Inflige daño directo al objetivo o área cercana.'
        : sk.type === 'o'
        ? 'Aplica daño prolongado durante 4 segundos.'
        : sk.type === 'c'
        ? 'Controla y aturde brevemente a los enemigos cercanos.'
        : isHeal
        ? 'Restaura salud al instante.'
        : isShield
        ? 'Refuerza tu defensa temporalmente.'
        : isMove
        ? 'Desplazamiento táctico para reposicionarte.'
        : 'Potencia tu velocidad y daño de combate.',
    castTime: isUltimate ? 0.9 : isHeal ? 0.5 : 0,
    cost: isUltimate ? 60 : isMove ? 14 : 22,
    range: isHeal || isShield ? 'Personal' : isMove ? '4.5 m' : 'Cuerpo / 7 m',
    usableInMovement: !isUltimate,
    interruptible: isUltimate || isHeal,
    levelReq: [1, 1, 5, 10][Math.min(index, 3)] ?? 1,
  };
}

export const xpNeededForLevel = (lv: number) => Math.round(160 + lv * 85 + lv * lv * 3.5);

export const PENDING_MULTIPLAYER_ROADMAP: { area: string; detail: string }[] = [
  { area: 'Servidor multijugador real', detail: 'Sincronización de jugadores, salas, combate validado en servidor y reconexión.' },
  { area: 'Chat en vivo', detail: 'Canales global, zona, grupo, clan y susurro (actualmente deshabilitado para no simular mensajes).' },
  { area: 'PvP y guerra entre facciones', detail: 'Duelos, zonas con saqueo parcial/completo y batallas de gremio.' },
  { area: 'Clanes y mercado entre jugadores', detail: 'Gestión de hermandades, subasta e intercambio seguro.' },
  { area: 'Mazmorras cooperativas y Raid Nv. 80', detail: 'Grupos de 4–5 jugadores y asedio de 8–15 contra el Dragón de Asteria.' },
  { area: 'Monturas y mascota de apoyo', detail: 'Sistema modular pendiente de assets 3D finales.' },
  { area: 'Empaquetado móvil Android/APK', detail: 'Integración futura mediante Capacitor/WebView con controles táctiles calibrados.' },
];
