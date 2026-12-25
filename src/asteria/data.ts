export type RaceId = 'human' | 'elf' | 'orc' | 'dwarf';

export type ClassId =
  | 'Paladín'
  | 'Berserker'
  | 'Guardián'
  | 'Asesino'
  | 'Duelista'
  | 'Explorador'
  | 'Elementalista'
  | 'Brujo'
  | 'Chamán'
  | 'Arcanista'
  | 'Clérigo'
  | 'Inquisidor'
  | 'Oráculo';

export type EquipSlotId =
  | 'weapon'
  | 'offhand'
  | 'helm'
  | 'chest'
  | 'shoulders'
  | 'bracers'
  | 'gloves'
  | 'belt'
  | 'legs'
  | 'boots'
  | 'cloak';

export type WeaponId =
  | ''
  | 'sword_royal'
  | 'greatsword'
  | 'axe'
  | 'dual_axes'
  | 'warhammer'
  | 'mace'
  | 'daggers'
  | 'bow'
  | 'crossbow'
  | 'staff'
  | 'wand_book'
  | 'orb'
  | 'totem';

export type GearState = Record<EquipSlotId, string>;

export interface RaceInfo {
  id: RaceId;
  name: string;
  faction: string;
  capitalName: string;
  capitalZoneId: 'valdoria_pueblo' | 'santuario_sylvaris' | 'bastion_kargath' | 'ciudadela_khazdum';
  scale: [number, number, number];
  headScale: [number, number, number];
  skin: string;
  hair: string;
  racialName: string;
  racialKind: 'b' | 'm' | 's';
  racialDesc: string;
}

export type BaseClassId = 'guerrero' | 'picaro' | 'mago' | 'sacerdote';

export interface BaseClassInfo {
  id: BaseClassId;
  name: string;
  defaultClass: ClassId;
  roleSummary: string;
  specializations: { cls: ClassId; subtitle: string; accent: string }[];
  accent: string;
}

export const BASE_CLASSES: Record<BaseClassId, BaseClassInfo> = {
  guerrero: {
    id: 'guerrero',
    name: 'Guerrero',
    defaultClass: 'Guardián',
    roleSummary: 'Vanguardia cuerpo a cuerpo, escudos y acero pesado.',
    accent: '#9AB8D8',
    specializations: [
      { cls: 'Guardián', subtitle: 'Tanque · Escudo y control', accent: '#8FB6E0' },
      { cls: 'Berserker', subtitle: 'DPS · Furia y mandobles', accent: '#FF4B2B' },
      { cls: 'Paladín', subtitle: 'Híbrido · Luz y martillo sagrado', accent: '#FFD154' },
    ],
  },
  picaro: {
    id: 'picaro',
    name: 'Cazador / Pícaro',
    defaultClass: 'Explorador',
    roleSummary: 'Agilidad, arcos de precisión y filos silenciosos.',
    accent: '#86D674',
    specializations: [
      { cls: 'Explorador', subtitle: 'Distancia · Arco y trampas', accent: '#86D674' },
      { cls: 'Asesino', subtitle: 'Sigilo · Dagas y veneno', accent: '#8F4CE8' },
      { cls: 'Duelista', subtitle: 'Esgrima · Parada y movilidad', accent: '#E8C15D' },
    ],
  },
  mago: {
    id: 'mago',
    name: 'Mago',
    defaultClass: 'Elementalista',
    roleSummary: 'Conjuros elementales, maldiciones y magia arcana.',
    accent: '#FF7B1A',
    specializations: [
      { cls: 'Elementalista', subtitle: 'Fuego, Hielo y Rayo', accent: '#FF7B1A' },
      { cls: 'Brujo', subtitle: 'Maldiciones y corrupción', accent: '#5BFF7E' },
      { cls: 'Chamán', subtitle: 'Tótems y tormenta', accent: '#3EE2C7' },
      { cls: 'Arcanista', subtitle: 'Espacio y tiempo arcano', accent: '#6EE2FF' },
    ],
  },
  sacerdote: {
    id: 'sacerdote',
    name: 'Sacerdote',
    defaultClass: 'Clérigo',
    roleSummary: 'Sanación luminosa, escudos de fe y juicio sagrado.',
    accent: '#FFE07D',
    specializations: [
      { cls: 'Clérigo', subtitle: 'Sanación y protección', accent: '#FFE07D' },
      { cls: 'Inquisidor', subtitle: 'Juicio y purificación', accent: '#FF7043' },
      { cls: 'Oráculo', subtitle: 'Presagios y destino', accent: '#C084FC' },
    ],
  },
};

export function getBaseClassFor(cls: ClassId): BaseClassId {
  for (const bc of Object.values(BASE_CLASSES)) {
    if (bc.specializations.some((s) => s.cls === cls)) return bc.id;
  }
  return 'guerrero';
}

export const RACES: Record<RaceId, RaceInfo> = {
  human: {
    id: 'human',
    name: 'Humano',
    faction: 'Alianza del Alba',
    capitalName: 'Pueblo de Valdoria',
    capitalZoneId: 'valdoria_pueblo',
    scale: [1, 1, 1],
    headScale: [0.34, 0.4, 0.3],
    skin: '#D6A680',
    hair: '#5A3E28',
    racialName: 'Determinación',
    racialKind: 'b',
    racialDesc: 'Aumenta la resistencia y protege contra interrupciones.',
  },
  elf: {
    id: 'elf',
    name: 'Elfo',
    faction: 'Círculo del Velo',
    capitalName: 'Santuario de Sylvaris',
    capitalZoneId: 'santuario_sylvaris',
    scale: [0.92, 1.08, 0.92],
    headScale: [0.33, 0.39, 0.29],
    skin: '#E0C3A8',
    hair: '#C9AE6E',
    racialName: 'Paso del velo',
    racialKind: 'm',
    racialDesc: 'Desplazamiento corto para evitar ataques y reposicionarse.',
  },
  orc: {
    id: 'orc',
    name: 'Orco',
    faction: 'Pacto de la Ceniza',
    capitalName: 'Bastión de Kargath',
    capitalZoneId: 'bastion_kargath',
    scale: [1.18, 1.05, 1.12],
    headScale: [0.43, 0.39, 0.36],
    skin: '#5E854E',
    hair: '#29231E',
    racialName: 'Furia ancestral',
    racialKind: 'b',
    racialDesc: 'Aumenta el daño y reduce efectos de ralentización.',
  },
  dwarf: {
    id: 'dwarf',
    name: 'Enano',
    faction: 'Forja del Juramento',
    capitalName: 'Ciudadela de Khaz-Dum',
    capitalZoneId: 'ciudadela_khazdum',
    scale: [1.15, 0.82, 1.12],
    headScale: [0.36, 0.35, 0.31],
    skin: '#D4A47C',
    hair: '#A05B2E',
    racialName: 'Bastión de piedra',
    racialKind: 's',
    racialDesc: 'Reduce temporalmente el daño recibido.',
  },
};

export interface ClassVisualTheme {
  primary: string;
  secondary: string;
  trim: string;
  cloth: string;
  glow: string;
  aura: 'fire' | 'ice' | 'holy' | 'paladin' | 'shadow' | 'nature' | 'crimson' | 'steel' | 'arcane' | 'fel' | 'storm' | 'royal';
  helmStyle: 'hood' | 'plate_visor' | 'horned_visor' | 'winged_visor' | 'halo' | 'ranger_hood' | 'flame_hood' | 'ice_hood' | 'shaman' | 'wizard';
  pauldronStyle: 'winged' | 'spiked' | 'layered_steel' | 'flame' | 'ice_crystal' | 'fur' | 'feathered' | 'shadow' | 'arcane';
  sheetNumber?: string;
}

export const CLASS_VISUALS: Record<ClassId, ClassVisualTheme> = {
  // 1. PÍCARO (Asesino) — sheet #1
  Asesino: {
    primary: '#2B2836',
    secondary: '#453D4F',
    trim: '#7D6A54',
    cloth: '#24202D',
    glow: '#8F4CE8',
    aura: 'shadow',
    helmStyle: 'hood',
    pauldronStyle: 'shadow',
    sheetNumber: '1. Pícaro',
  },
  Duelista: {
    primary: '#5C2238',
    secondary: '#2E252D',
    trim: '#D9BA66',
    cloth: '#44192A',
    glow: '#E8C15D',
    aura: 'royal',
    helmStyle: 'hood',
    pauldronStyle: 'layered_steel',
  },
  // 2. CAZADOR (Explorador) — sheet #2
  Explorador: {
    primary: '#3B6E38',
    secondary: '#6B4E34',
    trim: '#C9A45A',
    cloth: '#2E542B',
    glow: '#86D674',
    aura: 'nature',
    helmStyle: 'ranger_hood',
    pauldronStyle: 'fur',
    sheetNumber: '2. Cazador',
  },
  // 3. WARRIOR TANQUE (Guardián) — sheet #3
  Guardián: {
    primary: '#7D8B99',
    secondary: '#525C68',
    trim: '#B8C4CE',
    cloth: '#5F4B38',
    glow: '#8FB6E0',
    aura: 'steel',
    helmStyle: 'plate_visor',
    pauldronStyle: 'layered_steel',
    sheetNumber: '3. Warrior Tanque',
  },
  // 4. WARRIOR DPS (Berserker) — sheet #4
  Berserker: {
    primary: '#33363C',
    secondary: '#9E2A25',
    trim: '#C4C8CE',
    cloth: '#5C1E1A',
    glow: '#FF4B2B',
    aura: 'crimson',
    helmStyle: 'horned_visor',
    pauldronStyle: 'spiked',
    sheetNumber: '4. Warrior DPS',
  },
  // 5 & 6. ELEMENTALISTA (Fuego default, Hielo/Rayo swap dynamically by branch!)
  Elementalista: {
    primary: '#A8261E',
    secondary: '#5E1814',
    trim: '#E3B04B',
    cloth: '#7A1B16',
    glow: '#FF7B1A',
    aura: 'fire',
    helmStyle: 'flame_hood',
    pauldronStyle: 'flame',
    sheetNumber: '5. Mago Fuego',
  },
  Brujo: {
    primary: '#3A1E54',
    secondary: '#241436',
    trim: '#967BB6',
    cloth: '#2A1640',
    glow: '#5BFF7E',
    aura: 'fel',
    helmStyle: 'hood',
    pauldronStyle: 'spiked',
  },
  Chamán: {
    primary: '#6E4C32',
    secondary: '#36585A',
    trim: '#D9B664',
    cloth: '#4F3725',
    glow: '#3EE2C7',
    aura: 'storm',
    helmStyle: 'shaman',
    pauldronStyle: 'fur',
  },
  Arcanista: {
    primary: '#25337A',
    secondary: '#182152',
    trim: '#A9D6F5',
    cloth: '#1D2961',
    glow: '#6EE2FF',
    aura: 'arcane',
    helmStyle: 'wizard',
    pauldronStyle: 'arcane',
  },
  // 7. SACERDOTE SANACIÓN (Clérigo) — sheet #7
  Clérigo: {
    primary: '#F0EAD8',
    secondary: '#FFFFFF',
    trim: '#DFB44E',
    cloth: '#E6DCCA',
    glow: '#FFE07D',
    aura: 'holy',
    helmStyle: 'halo',
    pauldronStyle: 'feathered',
    sheetNumber: '7. Sacerdote Sanación',
  },
  // 8. SACERDOTE DPS / PALADÍN — sheet #8
  Paladín: {
    primary: '#EDE9DF',
    secondary: '#D9B154',
    trim: '#F0CA6C',
    cloth: '#E6DFCE',
    glow: '#FFD154',
    aura: 'paladin',
    helmStyle: 'winged_visor',
    pauldronStyle: 'winged',
    sheetNumber: '8. Sacerdote DPS (Paladín)',
  },
  Inquisidor: {
    primary: '#2E2224',
    secondary: '#9E2A24',
    trim: '#D9B154',
    cloth: '#4A1F1E',
    glow: '#FF7043',
    aura: 'fire',
    helmStyle: 'plate_visor',
    pauldronStyle: 'spiked',
  },
  Oráculo: {
    primary: '#4E3B75',
    secondary: '#2D2147',
    trim: '#F2C964',
    cloth: '#3D2E5E',
    glow: '#FFD875',
    aura: 'holy',
    helmStyle: 'halo',
    pauldronStyle: 'feathered',
  },
};

export function getVisualThemeForBranch(cls: ClassId, branchIdx: number): ClassVisualTheme {
  if (cls === 'Elementalista') {
    if (branchIdx === 1) {
      // 6. MAGO HIELO — sheet #6
      return {
        primary: '#75A8D6',
        secondary: '#3A5E8A',
        trim: '#D9F0FF',
        cloth: '#4E7AA8',
        glow: '#7CE4FF',
        aura: 'ice',
        helmStyle: 'ice_hood',
        pauldronStyle: 'ice_crystal',
        sheetNumber: '6. Mago Hielo',
      };
    }
    if (branchIdx === 2) {
      return {
        primary: '#30435E',
        secondary: '#1D293B',
        trim: '#E8C95A',
        cloth: '#26364D',
        glow: '#7DE8FF',
        aura: 'storm',
        helmStyle: 'wizard',
        pauldronStyle: 'arcane',
      };
    }
  }
  return CLASS_VISUALS[cls];
}

export interface ClassStyle {
  tempo: number;
  stance: number;
  attack: [number, number, number, number, number, number];
  special: [number, number, number, number, number, number];
  defend: [number, number, number, number, number, number];
  ultimate: [number, number, number, number, number, number];
  victory: [number, number, number, number, number, number];
}

const mkStyle = (
  tempo: number,
  stance: number,
  attack: [number, number, number, number, number, number],
  special: [number, number, number, number, number, number],
  defend: [number, number, number, number, number, number],
  ultimate: [number, number, number, number, number, number],
  victory: [number, number, number, number, number, number]
): ClassStyle => ({ tempo, stance, attack, special, defend, ultimate, victory });

export const CLASS_STYLES: Record<ClassId, ClassStyle> = {
  Paladín: mkStyle(0.9, 0.08, [-1.7, -0.3, 0.2, 0.1, -0.4, 0], [-2.6, -2.6, 0.2, -0.15, 0, 0.1], [-0.9, -1.3, 0.1, 0.1, 0.3, 0], [-3, -1.2, 0.3, -0.25, 0, 0.35], [-3, -0.2, 0.1, -0.05, 0, 0]),
  Berserker: mkStyle(1.3, 0.2, [-2.4, -0.5, 0.5, 0.35, -0.7, 0], [-2, -2, 0.9, 0.25, 6.28, 0], [-0.8, -0.8, 0.6, 0.3, 0, 0], [-2.8, -2.8, 0.7, 0.5, 0, 0.7], [-2.6, -2.6, 1, -0.3, 0, 0.2]),
  Guardián: mkStyle(0.75, 0.24, [-1.2, -0.8, 0.15, 0.15, -0.25, 0], [-0.4, -1.6, 0.1, 0.4, 0.2, 0], [-0.3, -1.5, 0.05, 0.25, 0.45, 0], [-1.5, -1.5, 0.8, -0.2, 0, 0.2], [-0.3, -1.8, 0.2, 0, 0, 0]),
  Asesino: mkStyle(1.6, 0.3, [-1.3, -1.3, -0.2, 0.45, -0.5, 0], [-2.2, -2.2, -0.35, 0.6, 6.28, 0.3], [0.3, 0.3, 0.2, 0.4, 0.6, 0], [-2.8, -2.8, -0.4, 0.7, 12.56, 0.5], [-0.2, -1.6, -0.3, 0.1, 0.4, 0]),
  Duelista: mkStyle(1.4, 0.14, [-1.55, 0.5, 0.15, 0.15, -0.6, 0], [-1.6, 0.8, 0.3, 0.3, 0.8, 0.15], [-1.9, 0.2, -0.3, -0.1, 0.5, 0], [-1.6, -1.6, 0.2, 0.3, 6.28, 0.25], [-2.9, 0.4, 0.5, 0.2, -0.3, 0]),
  Explorador: mkStyle(1.2, 0.12, [-1.55, -1.55, 0, 0, -0.5, 0], [-2.1, -2.1, 0.1, -0.3, -0.5, 0.2], [0.2, -0.6, 0.4, 0.2, 0.9, 0], [-2.6, -2.6, 0.2, -0.45, 0, 0.4], [-0.4, -2.9, 0.3, 0, 0, 0.1]),
  Elementalista: mkStyle(1, 0.1, [-1.4, -0.6, 0.3, 0, -0.2, 0], [-1.6, -1.6, 0.6, 0.1, 0, 0], [-1.1, -1.1, -0.4, 0.1, 0, 0], [-2.9, -2.9, 0.8, -0.3, 0, 0.45], [-2.2, -2.2, 0.9, -0.1, 6.28, 0]),
  Brujo: mkStyle(0.85, 0.18, [-1.2, 0.2, 0.2, 0.2, -0.35, 0], [-0.7, -1.8, 0.5, 0.35, 0.3, 0], [-1.3, -1.3, -0.5, 0.3, 0, 0], [-0.9, -0.9, 1.3, -0.4, 0, 0.3], [-0.3, -1.5, 0.6, -0.15, 0.3, 0]),
  Chamán: mkStyle(1, 0.2, [-1.8, -0.2, 0.35, 0.25, -0.3, 0], [-0.3, -0.3, 0.9, 0.5, 0, 0.2], [-1, -1, 0.5, 0.35, 0, 0], [-2.7, -2.7, 0.5, 0.4, 6.28, 0.3], [-2.4, -0.8, 0.7, 0, 0, 0.25]),
  Arcanista: mkStyle(1.1, 0.04, [-1.6, -0.9, 0.1, -0.05, -0.15, 0], [-2, -0.8, 0.7, -0.1, 0.5, 0.15], [-1.5, -1.5, 0.35, 0, 0, 0.1], [-3.1, -3.1, 0.35, -0.35, 12.56, 0.5], [-1.5, -2.8, 0.4, -0.1, 0, 0.3]),
  Clérigo: mkStyle(0.8, 0.06, [-1.3, -0.4, 0.15, 0.05, -0.2, 0], [-1.9, -1.9, -0.3, 0.2, 0, 0], [-1.2, -1.2, -0.55, 0.15, 0, 0], [-2.8, -2.8, 1, -0.25, 0, 0.3], [-2, -2, -0.2, -0.1, 0, 0]),
  Inquisidor: mkStyle(1.05, 0.16, [-2.1, -0.3, 0.1, 0.3, -0.5, 0], [-1.6, -0.2, 0.05, 0.15, -0.8, 0.1], [-0.7, -1.4, 0, 0.1, 0.25, 0], [-3, -2, 0.3, 0.45, 0, 0.5], [-1.6, 0, 0, -0.05, 0, 0]),
  Oráculo: mkStyle(0.7, 0.02, [-1.1, -1.1, 0.5, -0.1, 0, 0], [-1.8, -1.8, 1.1, -0.2, 0, 0.2], [-0.9, -0.9, -0.6, 0, 0, 0.15], [-2.5, -2.5, 1.4, -0.35, 6.28, 0.6], [-1.2, -1.2, 1.2, -0.2, 0, 0.2]),
};

export const CLASS_WEAPONS: Record<ClassId, WeaponId[]> = {
  Paladín: ['warhammer', 'sword_royal', 'mace'],
  Berserker: ['greatsword', 'dual_axes', 'axe'],
  Guardián: ['sword_royal', 'axe', 'mace'],
  Asesino: ['daggers'],
  Duelista: ['sword_royal', 'daggers'],
  Explorador: ['bow', 'crossbow'],
  Elementalista: ['staff', 'orb'],
  Brujo: ['wand_book', 'staff'],
  Chamán: ['totem', 'mace', 'axe'],
  Arcanista: ['orb', 'wand_book', 'staff'],
  Clérigo: ['staff', 'mace'],
  Inquisidor: ['warhammer', 'mace', 'crossbow'],
  Oráculo: ['orb', 'staff'],
};

export const SHIELD_CLASSES: ClassId[] = ['Guardián', 'Paladín', 'Clérigo', 'Inquisidor', 'Chamán'];
export const TWO_HANDED: string[] = ['greatsword', 'warhammer', 'bow', 'crossbow', 'staff', 'dual_axes', 'daggers', 'wand_book'];

export const DEFAULT_CLASS_OFFHAND: Partial<Record<ClassId, string>> = {
  Guardián: 'shield',
  Paladín: '', // Two-handed golden hammer by default matching sheet #8!
};

export const SKILL_DATA: Record<ClassId, string> = {
  Paladín: 'Luz Sagrada:Golpe de luz,Castigo sagrado,Explosión divina,Cólera celestial:dddd|Protección:Escudo bendecido,Aura protectora,Intercepción,Bastión divino:ssms|Justicia:Sentencia,Marca del culpable,Golpe ejecutor,Veredicto final:dodd',
  Berserker: 'Furia:Golpe furioso,Frenesí,Grito de guerra,Furia imparable:dbbb|Destrucción:Quebrantahuesos,Hender armadura,Golpe devastador,Terremoto de guerra:dodc|Supervivencia:Sangre ardiente,Recuperación salvaje,Resistencia desesperada,Último superviviente:bhss',
  Guardián: 'Fortaleza:Muro de escudos,Piel de hierro,Guardia absoluta,Fortaleza viviente:ssss|Protector:Provocación,Interceptar,Protección aliada,Juramento del guardián:cmss|Dominio:Golpe sísmico,Cadena de control,Desafío,Dominio del campo:ccdc',
  Asesino: 'Ejecución:Golpe por la espalda,Marca mortal,Corte letal,Muerte silenciosa:dodd|Veneno:Hoja envenenada,Toxina debilitante,Nube tóxica,Plaga mortal:oooo|Sombras:Invisibilidad,Paso sombrío,Emboscada,Danza de las sombras:smdd',
  Duelista: 'Esgrima:Estocada precisa,Corte cruzado,Secuencia de golpes,Danza de acero:dddd|Contraataque:Parada,Riposta,Desvío,Respuesta perfecta:sdsd|Movilidad:Paso lateral,Salto evasivo,Ataque veloz,Tormenta de filos:mmdd',
  Explorador: 'Puntería:Disparo preciso,Disparo perforante,Lluvia de flechas,Flecha del horizonte:dddd|Trampas:Trampa de raíces,Trampa explosiva,Trampa ralentizadora,Territorio mortal:cdco|Supervivencia:Camuflaje,Rastreo,Disparo de retirada,Cazador supremo:sbmb',
  Elementalista: 'Fuego:Proyectil ígneo,Quemadura,Explosión de fuego,Lluvia de meteoros:dodd|Hielo:Lanza de hielo,Congelación,Barrera glacial,Prisión de invierno:dcsc|Rayo:Descarga eléctrica,Cadena de relámpagos,Sobrecarga,Tormenta celestial:ddbd',
  Brujo: 'Maldiciones:Marca de agonía,Debilidad,Maldición de vulnerabilidad,Condena eterna:ocoo|Corrupción:Drenaje vital,Corrupción,Explosión corrupta,Abismo devorador:oodd|Invocación:Familiar oscuro,Criatura del vacío,Orden de ataque,Señor de las sombras:bbdd',
  Chamán: 'Espíritu:Espíritu protector,Llama espiritual,Curación ancestral,Ancestros despiertos:sdhb|Tormenta:Descarga tormentosa,Viento cortante,Tótem de tormenta,Cólera de la tormenta:ddod|Ancestros:Tótem de protección,Tótem de debilitamiento,Llamado ancestral,Ejército ancestral:scbd',
  Arcanista: 'Espacio:Paso dimensional,Portal breve,Distorsión espacial,Prisión dimensional:mmcc|Energía:Proyectil arcano,Sobrecarga arcana,Campo de energía,Nova arcana:dbsd|Tiempo:Aceleración,Lentitud temporal,Rebobinado limitado,Paradoja temporal:bchc',
  Clérigo: 'Curación:Sanación menor,Curación en cadena,Renovación,Milagro:hhhh|Protección:Escudo sagrado,Bendición,Aura de resistencia,Santuario celestial:sbss|Luz:Rayo sagrado,Nova de luz,Castigo luminoso,Luz purificadora:dddd',
  Inquisidor: 'Juicio:Sentencia sagrada,Marca inquisitorial,Castigo,Juicio final:dodd|Purificación:Purga,Luz purificadora,Ruptura de maldición,Purificación absoluta:ddhd|Combate:Golpe consagrado,Hoja de luz,Persecución,Cruzada sagrada:ddmd',
  Oráculo: 'Presagios:Visión futura,Marca del destino,Advertencia,Profecía:bosb|Destino:Fortuna,Desgracia,Alteración del destino,Hilos del destino:bocc|Espíritu:Espíritu sanador,Vínculo espiritual,Protección ancestral,Trascendencia:hhsb',
};

export interface SkillDef {
  name: string;
  type: string;
  cooldown: number;
  damage: number;
  anim:
    | 'attack'
    | 'special'
    | 'defend'
    | 'ultimate'
    | 'victory'
    | 'walk'
    | 'slash'
    | 'whirl'
    | 'slam'
    | 'leap'
    | 'dash'
    | 'shoot'
    | 'cast_nova'
    | 'cast_beam'
    | 'heal_aura'
    | 'shield_wall'
    | 'roar';
}

export function getBranchNames(cls: ClassId): string[] {
  return SKILL_DATA[cls].split('|').map((chunk) => chunk.split(':')[0]);
}

export function buildSkillsForClass(cls: ClassId, branchIdx: number, race: RaceId): SkillDef[] {
  const branches = SKILL_DATA[cls].split('|').map((chunk) => chunk.split(':'));
  const order = [branchIdx, ...[0, 1, 2].filter((i) => i !== branchIdx)];
  const list: SkillDef[] = [];
  for (const idx of order) {
    const names = branches[idx][1].split(',');
    const types = branches[idx][2];
    names.forEach((name, k) => {
      const t = types[k];
      list.push({
        name,
        type: t,
        cooldown: [4, 8, 12, 40][k],
        damage: [35, 55, 72, 150][k],
        anim: t === 's' || t === 'h' ? 'defend' : t === 'b' ? 'victory' : k === 3 ? 'ultimate' : k ? 'special' : 'attack',
      });
    });
  }
  const rac = RACES[race];
  list.push({ name: rac.racialName, type: rac.racialKind, cooldown: 25, damage: 0, anim: 'victory' });
  list.push({ name: 'Esquiva', type: 'm', cooldown: 6, damage: 0, anim: 'walk' });
  list.push({ name: 'Salto', type: 'm', cooldown: 8, damage: 0, anim: 'special' });
  return list;
}

export interface ShowcasePreset {
  id: string;
  label: string;
  cls: ClassId;
  branch: number;
  race: RaceId;
  accent: string;
}

// The 8 exact armor archetypes from the attached reference sheet!
export const SHEET_SHOWCASE_PRESETS: ShowcasePreset[] = [
  { id: 'picaro', label: '1. Pícaro', cls: 'Asesino', branch: 0, race: 'elf', accent: '#8F4CE8' },
  { id: 'cazador', label: '2. Cazador', cls: 'Explorador', branch: 0, race: 'elf', accent: '#6CC462' },
  { id: 'tanque', label: '3. Warrior Tanque', cls: 'Guardián', branch: 0, race: 'human', accent: '#9AB8D8' },
  { id: 'dps', label: '4. Warrior DPS', cls: 'Berserker', branch: 0, race: 'orc', accent: '#E64637' },
  { id: 'fuego', label: '5. Mago Fuego', cls: 'Elementalista', branch: 0, race: 'human', accent: '#FF7B1A' },
  { id: 'hielo', label: '6. Mago Hielo', cls: 'Elementalista', branch: 1, race: 'elf', accent: '#6EDDFF' },
  { id: 'clerigo', label: '7. Sacerdote Sanación', cls: 'Clérigo', branch: 0, race: 'human', accent: '#FFE07D' },
  { id: 'paladin', label: '8. Paladín', cls: 'Paladín', branch: 0, race: 'human', accent: '#F2C95A' },
];

export interface WorldRegion {
  id: string;
  name: string;
  levelRange: string;
  faction: string;
  description: string;
  centerX: number;
  centerZ: number;
  labelColor: string;
}

export const WORLD_REGIONS: WorldRegion[] = [
  {
    id: 'valdoria',
    name: 'Bosque de Valdoria',
    levelRange: 'Nv. 1–11',
    faction: 'Alianza del Alba',
    description: 'Tierras fronterizas serenas con la aldea inicial, ríos claros y primeros campamentos orcos.',
    centerX: -32,
    centerZ: -32,
    labelColor: '#2B4C23',
  },
  {
    id: 'cumbres',
    name: 'Cumbres Heladas',
    levelRange: 'Nv. 10–22',
    faction: 'Forja del Juramento',
    description: 'Montañas nevadas y ruinas ancestrales patrulladas por guerreros de escarcha y el Lobo de Hielo.',
    centerX: 33,
    centerZ: -32,
    labelColor: '#203E59',
  },
  {
    id: 'ceniza',
    name: 'Tierras de Ceniza',
    levelRange: 'Nv. 19–30',
    faction: 'Pacto de la Ceniza',
    description: 'Ríos de lava, grietas volcánicas y el temible Coloso de Hierro que resguarda el sur.',
    centerX: -33,
    centerZ: 34,
    labelColor: '#591D16',
  },
  {
    id: 'drakhar',
    name: 'Desierto de Drakhar',
    levelRange: 'Nv. 19–30',
    faction: 'Círculo del Velo',
    description: 'Dunas doradas, lagunas turquesa y antiguos caminos de caravanas rumbo a la ciudadela central.',
    centerX: 33,
    centerZ: 34,
    labelColor: '#5C3C15',
  },
  {
    id: 'fortaleza',
    name: 'Fortaleza del Dragón',
    levelRange: 'Nv. 30–80',
    faction: 'Herida Astral',
    description: 'Bastión octogonal en el corazón de Asteria. Morada del legendario Dragón de Asteria.',
    centerX: 0,
    centerZ: 0,
    labelColor: '#5C1814',
  },
];

export interface WorldPOI {
  id: string;
  name: string;
  kind: 'capital' | 'dungeon' | 'boss' | 'landmark';
  x: number;
  z: number;
  level?: string;
  detail: string;
}

export const WORLD_POIS: WorldPOI[] = [
  { id: 'camp_alba', name: 'Puesto de Valdoria', kind: 'capital', x: -46, z: -42, detail: 'Zona segura · Alianza del Alba' },
  { id: 'camp_ceniza', name: 'Bastión de la Ceniza', kind: 'capital', x: 44, z: 41, detail: 'Campamento avanzado del sur' },
  { id: 'cueva', name: 'Cueva de Cristales', kind: 'dungeon', x: -52, z: -4, level: 'Nv. 12–18', detail: 'Mazmorra de prueba individual' },
  { id: 'volcan', name: 'Cráter de Ceniza', kind: 'landmark', x: -50, z: 10, detail: 'Anomalía volcánica activa' },
  { id: 'boss_dragon', name: 'Dragón de Asteria', kind: 'boss', x: 0, z: 0, level: 'Nv. 80', detail: 'Jefe mundial · Fortaleza central' },
  { id: 'boss_lobo', name: 'Lobo de Hielo', kind: 'boss', x: 42, z: -40, level: 'Nv. 70', detail: 'Élite de las Cumbres Heladas' },
  { id: 'boss_coloso', name: 'Coloso de Hierro', kind: 'boss', x: -46, z: 41, level: 'Nv. 70', detail: 'Élite de las Tierras de Ceniza' },
];

export const EQUIPMENT_LABELS: Record<EquipSlotId, string> = {
  weapon: 'Arma',
  offhand: 'Escudo',
  helm: 'Casco',
  chest: 'Pecho',
  shoulders: 'Hombros',
  bracers: 'Brazales',
  gloves: 'Guantes',
  belt: 'Cintura',
  legs: 'Piernas',
  boots: 'Botas',
  cloak: 'Capa',
};

export const WEAPON_LABELS: Record<string, string> = {
  '': '— Ninguno —',
  sword_royal: 'Espada de la Corona',
  greatsword: 'Mandoble Carmesí',
  axe: 'Hacha Rompehuesos',
  dual_axes: 'Hachas Gemelas',
  warhammer: 'Martillo Forjarruna',
  mace: 'Maza del Vigía',
  daggers: 'Dagas de Sombra',
  bow: 'Arco de Raíz Antigua',
  crossbow: 'Ballesta de Asedio',
  staff: 'Bastón Elemental',
  wand_book: 'Varita y Grimorio',
  orb: 'Orbe Arcano',
  totem: 'Tótem Ancestral',
  shield: 'Escudo del Bastión',
};

export const WEAPON_ASPD: Record<string, number> = {
  daggers: 1.85,
  dual_axes: 1.5,
  sword_royal: 1.25,
  wand_book: 1.2,
  axe: 1.1,
  bow: 1.15,
  mace: 1.0,
  staff: 0.95,
  crossbow: 0.85,
  greatsword: 0.72,
  warhammer: 0.68,
  orb: 1.1,
  totem: 1.0,
};

export const DEFAULT_GEAR = (): GearState => ({
  weapon: 'warhammer',
  offhand: '',
  helm: 'helm',
  chest: 'chest',
  shoulders: 'shoulders',
  bracers: 'bracers',
  gloves: 'gloves',
  belt: 'belt',
  legs: 'legs',
  boots: 'boots',
  cloak: 'cloak',
});

export const BIOME_NAME = (x: number, z: number): string => {
  if (Math.hypot(x, z) < 19.5) return 'Fortaleza del Dragón';
  const nx = x + Math.sin(z * 0.23) * 4 + Math.sin(z * 0.7);
  const nz = z + Math.sin(x * 0.19) * 4;
  const idx = nz < 0 ? (nx < 0 ? 0 : 1) : nx < 0 ? 2 : 3;
  return ['Bosque de Valdoria', 'Cumbres Heladas', 'Tierras de Ceniza', 'Desierto de Drakhar'][idx];
};

export const BIOME_INDEX = (x: number, z: number): number => {
  const nx = x + Math.sin(z * 0.23) * 4 + Math.sin(z * 0.7);
  const nz = z + Math.sin(x * 0.19) * 4;
  return nz < 0 ? (nx < 0 ? 0 : 1) : nx < 0 ? 2 : 3;
};

export const RIVERS: [number, number][][] = [
  [[-4, -60], [-14, -42], [-17, -26], [-26, -10], [-34, 0]],
  [[10, -60], [14, -40], [22, -22], [36, -8], [60, -4]],
];

export const LAVA_RIVERS: [number, number][][] = [
  [[-34, 0], [-28, 14], [-36, 26], [-26, 42], [-30, 60]],
  [[-60, 16], [-46, 22], [-36, 26]],
  [[-28, 14], [-14, 30], [-12, 52]],
];

export const ROADS: [number, number][][] = [
  [[-46, -42], [-30, -28], [-14, -14], [0, 0]],
  [[44, 41], [30, 28], [14, 14], [0, 0]],
  [[42, -40], [24, -24], [0, 0]],
  [[-46, 41], [-22, 22], [0, 0]],
];

export const LAGOONS: [number, number][] = [
  [30, 48],
  [50, 18],
];
