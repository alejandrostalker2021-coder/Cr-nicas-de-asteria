export type GamePhase = 'TITLE_MENU' | 'PLAYING' | 'PAUSED' | 'UPGRADE' | 'GAME_OVER';

export type ToolMode = 'DRAW' | 'ERASE' | 'EXPRESS';

export type CityId = 'rio-claro' | 'bahia-sur' | 'dos-valles';

export type LineColor = 'crimson' | 'cobalt' | 'ochre' | 'emerald';

export type CellTerrain = 'land' | 'water' | 'park';

export type SymbolShape = 'circle' | 'square' | 'triangle' | 'diamond';

export interface LineTheme {
  id: LineColor;
  label: string;
  hex: string;
  softHex: string;
  darkHex: string;
  shape: SymbolShape;
}

export const LINE_THEMES: Record<LineColor, LineTheme> = {
  crimson: {
    id: 'crimson',
    label: 'Roja',
    hex: '#C93A32',
    softHex: '#F3D7D5',
    darkHex: '#8E251F',
    shape: 'circle',
  },
  cobalt: {
    id: 'cobalt',
    label: 'Azul',
    hex: '#1E5A9E',
    softHex: '#D1E0F0',
    darkHex: '#133C6B',
    shape: 'square',
  },
  ochre: {
    id: 'ochre',
    label: 'Ámbar',
    hex: '#CF8416',
    softHex: '#F5E4C8',
    darkHex: '#8F590A',
    shape: 'triangle',
  },
  emerald: {
    id: 'emerald',
    label: 'Verde',
    hex: '#1B7A58',
    softHex: '#CDE5DC',
    darkHex: '#11513A',
    shape: 'diamond',
  },
};

export const LINE_ORDER: LineColor[] = ['crimson', 'cobalt', 'ochre', 'emerald'];

export interface GridPoint {
  x: number;
  y: number;
}

export interface CityConfig {
  id: CityId;
  name: string;
  subtitle: string;
  cols: number;
  rows: number;
  seed: number;
  initialRoads: number;
  initialBridges: number;
  initialExpress: number;
}

export interface CellData {
  x: number;
  y: number;
  terrain: CellTerrain;
  hasRoad: boolean;
  isBridge: boolean;
  isExpress: boolean;
  nodeId: string | null;
}

export type NodeKind = 'origin' | 'hub';

export interface CityNode {
  id: string;
  kind: NodeKind;
  color: LineColor;
  x: number;
  y: number;
  /** For hubs: number of waiting demand pips */
  demand: number;
  /** For hubs: max safe demand before overload meter starts filling */
  capacity: number;
  /** 0..1 overload gauge */
  overload: number;
  /** Spawn timer in seconds */
  timer: number;
  /** Pulse animation (0..1) on spawn/delivery */
  pulse: number;
  /** Number of vehicles currently ready at origin (max 2) */
  readyVehicles: number;
  /** Max vehicles owned by this origin */
  maxVehicles: number;
  /** Out of service / active delivery cooldown */
  spawnInterval: number;
  /** Number of completed deliveries to this hub */
  served: number;
  /** Spawn animation scale (0..1) */
  appear: number;
  /** Last direction/axis to orient origin house neatly */
  facing: number;
}

export interface Vehicle {
  id: number;
  color: LineColor;
  originId: string;
  targetHubId: string;
  path: GridPoint[];
  segmentIndex: number;
  progress: number;
  x: number;
  y: number;
  angle: number;
  speed: number;
  returning: boolean;
  stuckTimer: number;
  bobPhase: number;
  onExpress: boolean;
}

export interface RippleParticle {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  alpha: number;
  color: string;
  lineWidth: number;
}

export interface BurstParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  color: string;
}

export interface FloatingPop {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

export type UpgradeId = 'roads_pack' | 'bridges_pack' | 'express_pack' | 'combo_pack' | 'relief_pack';

export interface UpgradeChoice {
  id: UpgradeId;
  title: string;
  detail: string;
  roads: number;
  bridges: number;
  express: number;
  relief?: boolean;
}

export interface HudSnapshot {
  phase: GamePhase;
  cityId: CityId;
  cityName: string;
  score: number;
  bestScore: number;
  week: number;
  weekProgress: number; // 0..1
  roadsLeft: number;
  bridgesLeft: number;
  expressLeft: number;
  tool: ToolMode;
  speedMultiplier: 1 | 2;
  muted: boolean;
  activeHubs: number;
  dangerHubs: number;
  upgradeChoices: UpgradeChoice[];
  failedHubColor: LineColor | null;
  peakStreak: number;
  isNewBest: boolean;
  roadLengthBuilt: number;
  bridgesBuilt: number;
}

export const GRID_COLS = 30;
export const GRID_ROWS = 18;
