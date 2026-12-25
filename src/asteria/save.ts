import { BaseClassId, ClassId, GearState, RaceId } from './data';
import { ArmorAccessorySlot, OwnedItem, SupplyId } from './items';
import { ZoneId } from './worldZones';

export const SAVE_STORAGE_KEY = 'asteria-save-v5';

export interface SavedQuestProgress {
  accepted: boolean;
  progress: number;
  claimed: boolean;
}

export type PpssppBackend = 'webgl2' | 'webgl1';
export type PpssppRenderMode = 'buffered' | 'skip_buffer';
export type PpssppTexFilter = 'auto' | 'nearest' | 'linear' | 'linear_fmv';
export type PpssppTexScaling = 'off' | 'xbrz' | 'hybrid' | 'bicubic';
export type PpssppPostShader = 'off' | 'fxaa' | 'crt' | 'bloom' | 'contrast' | 'vignette';
export type PpssppSplineQuality = 'low' | 'medium' | 'high';
export type PpssppSpeedCounter = 'off' | 'fps' | 'speed' | 'both';

export type HudLayoutItemId =
  | 'playerFrame'
  | 'minimap'
  | 'joystick'
  | 'potions'
  | 'skill1'
  | 'skill2'
  | 'skill3'
  | 'skill4'
  | 'skill5'
  | 'skill6'
  | 'racial'
  | 'attack'
  | 'mainDock'
  | 'mobileShortcuts';

export interface HudLayoutPosition {
  x: number;
  y: number;
}

export type HudLayout = Record<HudLayoutItemId, HudLayoutPosition>;

export const DEFAULT_HUD_LAYOUT = (): HudLayout => ({
  playerFrame: { x: 0, y: 0 },
  minimap: { x: 0, y: 0 },
  joystick: { x: 0, y: 0 },
  potions: { x: 0, y: 0 },
  skill1: { x: 0, y: 0 },
  skill2: { x: 0, y: 0 },
  skill3: { x: 0, y: 0 },
  skill4: { x: 0, y: 0 },
  skill5: { x: 0, y: 0 },
  skill6: { x: 0, y: 0 },
  racial: { x: 0, y: 0 },
  attack: { x: 0, y: 0 },
  mainDock: { x: 0, y: 0 },
  mobileShortcuts: { x: 0, y: 0 },
});

export interface AsteriaSettings {
  // ===== GRÁFICOS (Todos los ajustes de PPSSPP APK + N64 OoT) =====
  backend: PpssppBackend;
  renderMode: PpssppRenderMode;
  frameskip: 0 | 1 | 2 | 3; // 0 = Off, 3 = Auto
  renderRes: 1 | 2 | 3 | 4; // 1x..4x PSP
  displayRes: 'auto' | 'native' | '720p' | '1080p';
  res: number;
  fps: 30 | 60;
  view: number;
  line: 0 | 1;
  filter: 0 | 1; // 0 = Nearest (N64/PSP), 1 = Linear
  texFilter: PpssppTexFilter;
  anisotropic: 0 | 2 | 4 | 8 | 16;
  texScaling: PpssppTexScaling;
  texScaleLevel: 0 | 2 | 3;
  deposterize: 0 | 1;
  postShader: PpssppPostShader;
  splineQuality: PpssppSplineQuality;
  hwTransform: 0 | 1;
  vertexCache: 0 | 1;
  disableSlowerFx: 0 | 1;
  n64Shading: 0 | 1;
  shadows: 0 | 1;
  speedCounter: PpssppSpeedCounter;
  showFps: 0 | 1;

  // ===== INTERFAZ (Personalizable — pociones a la DERECHA por defecto) =====
  hudScale: number; // 0.8 .. 1.2
  hudOpacity: number; // 0.65 .. 1.0
  skillsCount: 4 | 6;
  potionsSide: 'right' | 'left';
  minimapSide: 'right' | 'left';
  joystickSide: 'left' | 'right';
  compactDock: 0 | 1;
  showDamageNums: 0 | 1;
  showNameplates: 0 | 1;
  showXpBar: 0 | 1;
  hudLayout: HudLayout;

  // ===== CONTROLES =====
  zoom: number;
  joystickSize: number; // 0.8 .. 1.25
  moveSensitivity: number; // 0.7 .. 1.4
  autoAttack: 0 | 1;
  autoLootBags: 0 | 1;
  invertMoveY: 0 | 1;
}

export const DEFAULT_ASTERIA_SETTINGS = (): AsteriaSettings => ({
  backend: 'webgl2',
  renderMode: 'buffered',
  frameskip: 0,
  renderRes: 2,
  displayRes: 'auto',
  res: 1,
  fps: 60,
  view: 78,
  line: 1,
  filter: 0,
  texFilter: 'nearest',
  anisotropic: 4,
  texScaling: 'off',
  texScaleLevel: 0,
  deposterize: 0,
  postShader: 'off',
  splineQuality: 'medium',
  hwTransform: 1,
  vertexCache: 1,
  disableSlowerFx: 0,
  n64Shading: 1,
  shadows: 1,
  speedCounter: 'off',
  showFps: 0,

  hudScale: 1,
  hudOpacity: 0.94,
  skillsCount: 6,
  potionsSide: 'right', // Por defecto del lado DERECHO
  minimapSide: 'right',
  joystickSide: 'left',
  compactDock: 0,
  showDamageNums: 1,
  showNameplates: 1,
  showXpBar: 1,
  hudLayout: DEFAULT_HUD_LAYOUT(),

  zoom: 4.2,
  joystickSize: 1,
  moveSensitivity: 1,
  autoAttack: 1,
  autoLootBags: 1,
  invertMoveY: 0,
});

// Perfil optimizado para teléfonos Android de recursos limitados
export const ANDROID_LOW_PRESET: Partial<AsteriaSettings> = {
  backend: 'webgl1',
  renderMode: 'skip_buffer',
  frameskip: 3,
  renderRes: 1,
  displayRes: 'native',
  res: 0.75,
  fps: 30,
  view: 52,
  line: 0,
  filter: 0,
  texFilter: 'nearest',
  anisotropic: 0,
  texScaling: 'off',
  texScaleLevel: 0,
  deposterize: 0,
  postShader: 'off',
  splineQuality: 'low',
  hwTransform: 1,
  vertexCache: 1,
  disableSlowerFx: 1,
  n64Shading: 1,
  shadows: 0,
  speedCounter: 'fps',
  showFps: 1,
  showDamageNums: 0,
  showNameplates: 1,
};

export interface HeroProfileSave {
  id: string;
  name: string;
  race: RaceId;
  baseClass: BaseClassId;
  cls: ClassId;
  specialized: boolean;
  lockedBranch: number | null; // Rama de talentos bloqueada permanentemente (0/1/2)
  talentRanks: Record<string, number>;
  branch: number;
  gearStore: Record<string, GearState>;
  zoneId: ZoneId;
  heroX: number;
  heroZ: number;
  level: number;
  xp: number;
  gold: number;
  skillPoints: number;
  defeatedCount: number;
  bagsCollected: number;
  bossDefeatedNames: string[];
  openedChests: string[];
  discoveredZones: ZoneId[];
  reputation: Record<string, number>;
  questState: Record<string, SavedQuestProgress>;
  inventory: OwnedItem[];
  storage: OwnedItem[];
  equippedItems: Partial<Record<ArmorAccessorySlot, OwnedItem>>;
  supplies?: Partial<Record<SupplyId, number>>;
  createdAt: number;
}

export interface AsteriaSaveBundle {
  version: 5;
  activeHeroId: string;
  heroes: HeroProfileSave[];
  settings: AsteriaSettings;
}

export function loadAsteriaBundle(): AsteriaSaveBundle | null {
  try {
    const raw =
      window.localStorage.getItem(SAVE_STORAGE_KEY) ??
      window.localStorage.getItem('asteria-save-v4');
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AsteriaSaveBundle;
    if (parsed && Array.isArray(parsed.heroes) && parsed.heroes.length > 0) {
      return parsed;
    }
  } catch {
    return null;
  }
  return null;
}

export function writeAsteriaBundle(bundle: AsteriaSaveBundle): boolean {
  try {
    window.localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(bundle));
    return true;
  } catch {
    return false;
  }
}
