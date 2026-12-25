import { CellData, CellTerrain, CityConfig, CityId, GRID_COLS, GRID_ROWS, GridPoint, LineColor } from './types';

export const CITY_CONFIGS: CityConfig[] = [
  {
    id: 'rio-claro',
    name: 'Río Claro',
    subtitle: 'Cauce central suave',
    cols: GRID_COLS,
    rows: GRID_ROWS,
    seed: 104,
    initialRoads: 34,
    initialBridges: 2,
    initialExpress: 2,
  },
  {
    id: 'bahia-sur',
    name: 'Bahía del Sur',
    subtitle: 'Islas y estuario amplio',
    cols: GRID_COLS,
    rows: GRID_ROWS,
    seed: 217,
    initialRoads: 38,
    initialBridges: 3,
    initialExpress: 2,
  },
  {
    id: 'dos-valles',
    name: 'Dos Valles',
    subtitle: 'Doble canal serpenteante',
    cols: GRID_COLS,
    rows: GRID_ROWS,
    seed: 389,
    initialRoads: 40,
    initialBridges: 4,
    initialExpress: 3,
  },
];

export function getCityConfig(id: CityId): CityConfig {
  return CITY_CONFIGS.find((c) => c.id === id) ?? CITY_CONFIGS[0];
}

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface RiverCurve {
  points: GridPoint[];
  halfWidth: number;
}

export interface MapBlueprint {
  config: CityConfig;
  grid: CellData[][];
  rivers: RiverCurve[];
  parks: { x: number; y: number; rx: number; ry: number; rot: number }[];
  blocks: { x: number; y: number; w: number; h: number }[];
  starterNodes: { kind: 'origin' | 'hub'; color: LineColor; x: number; y: number }[];
  demoRoads: { x1: number; y1: number; x2: number; y2: number; express?: boolean }[];
}

function distToSegment(px: number, py: number, ax: number, ay: number, bx: number, by: number): number {
  const dx = bx - ax;
  const dy = by - ay;
  const lenSq = dx * dx + dy * dy;
  if (lenSq < 1e-6) return Math.hypot(px - ax, py - ay);
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / lenSq));
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}

function distToPolyline(px: number, py: number, pts: GridPoint[]): number {
  let min = Infinity;
  for (let i = 0; i < pts.length - 1; i++) {
    const d = distToSegment(px, py, pts[i].x, pts[i].y, pts[i + 1].x, pts[i + 1].y);
    if (d < min) min = d;
  }
  return min;
}

function buildRivers(id: CityId): RiverCurve[] {
  if (id === 'rio-claro') {
    const pts: GridPoint[] = [];
    for (let i = 0; i <= 24; i++) {
      const t = i / 24;
      const x = -0.8 + t * (GRID_COLS + 1.6);
      const y = GRID_ROWS * 0.52 + Math.sin(t * Math.PI * 2.1 - 0.5) * 2.6 + Math.cos(t * Math.PI * 1.1) * 0.6;
      pts.push({ x, y });
    }
    return [{ points: pts, halfWidth: 1.05 }];
  }

  if (id === 'bahia-sur') {
    const main: GridPoint[] = [];
    for (let i = 0; i <= 28; i++) {
      const t = i / 28;
      const x = GRID_COLS * 0.54 + Math.sin(t * Math.PI * 1.7 + 0.4) * 2.8;
      const y = -0.8 + t * (GRID_ROWS + 1.6);
      main.push({ x, y });
    }
    const branch: GridPoint[] = [];
    for (let i = 0; i <= 20; i++) {
      const t = i / 20;
      const x = -0.8 + t * (GRID_COLS * 0.56);
      const y = GRID_ROWS * 0.66 - Math.sin(t * Math.PI * 1.2) * 1.4;
      branch.push({ x, y });
    }
    return [
      { points: main, halfWidth: 1.12 },
      { points: branch, halfWidth: 0.92 },
    ];
  }

  // dos-valles
  const west: GridPoint[] = [];
  const east: GridPoint[] = [];
  for (let i = 0; i <= 24; i++) {
    const t = i / 24;
    const y = -0.8 + t * (GRID_ROWS + 1.6);
    west.push({
      x: GRID_COLS * 0.31 + Math.sin(t * Math.PI * 2.0 + 0.2) * 1.5,
      y,
    });
    east.push({
      x: GRID_COLS * 0.69 + Math.cos(t * Math.PI * 1.8 - 0.4) * 1.5,
      y,
    });
  }
  return [
    { points: west, halfWidth: 0.9 },
    { points: east, halfWidth: 0.9 },
  ];
}

export function generateCityBlueprint(id: CityId): MapBlueprint {
  const config = getCityConfig(id);
  const rand = mulberry32(config.seed);
  const rivers = buildRivers(id);

  // Subtle decorative parks
  const parks: { x: number; y: number; rx: number; ry: number; rot: number }[] = [];
  for (let i = 0; i < 11; i++) {
    const px = 2 + rand() * (GRID_COLS - 4);
    const py = 2 + rand() * (GRID_ROWS - 4);
    const minRiver = Math.min(...rivers.map((r) => distToPolyline(px, py, r.points) - r.halfWidth));
    if (minRiver > 1.2) {
      parks.push({
        x: px,
        y: py,
        rx: 1.4 + rand() * 1.6,
        ry: 1.0 + rand() * 1.3,
        rot: rand() * Math.PI,
      });
    }
  }

  const grid: CellData[][] = [];
  for (let y = 0; y < GRID_ROWS; y++) {
    const row: CellData[] = [];
    for (let x = 0; x < GRID_COLS; x++) {
      const cx = x + 0.5;
      const cy = y + 0.5;
      let terrain: CellTerrain = 'land';

      for (const r of rivers) {
        if (distToPolyline(cx, cy, r.points) <= r.halfWidth) {
          terrain = 'water';
          break;
        }
      }

      if (terrain === 'land') {
        for (const p of parks) {
          const dx = cx - p.x;
          const dy = cy - p.y;
          const cos = Math.cos(-p.rot);
          const sin = Math.sin(-p.rot);
          const rx = dx * cos - dy * sin;
          const ry = dx * sin + dy * cos;
          if ((rx * rx) / (p.rx * p.rx) + (ry * ry) / (p.ry * p.ry) <= 1) {
            terrain = 'park';
            break;
          }
        }
      }

      row.push({
        x,
        y,
        terrain,
        hasRoad: false,
        isBridge: false,
        isExpress: false,
        nodeId: null,
      });
    }
    grid.push(row);
  }

  // Generate subtle background architectural building footprints on land cells
  const blocks: { x: number; y: number; w: number; h: number }[] = [];
  for (let y = 0; y < GRID_ROWS; y++) {
    for (let x = 0; x < GRID_COLS; x++) {
      if (grid[y][x].terrain !== 'land') continue;
      if (rand() < 0.48) {
        const w = 0.28 + rand() * 0.34;
        const h = 0.28 + rand() * 0.34;
        blocks.push({
          x: x + 0.14 + rand() * (0.72 - w),
          y: y + 0.14 + rand() * (0.72 - h),
          w,
          h,
        });
      }
      if (rand() < 0.22) {
        const w = 0.18 + rand() * 0.24;
        const h = 0.18 + rand() * 0.24;
        blocks.push({
          x: x + 0.12 + rand() * (0.76 - w),
          y: y + 0.12 + rand() * (0.76 - h),
          w,
          h,
        });
      }
    }
  }

  // Curated initial nodes guaranteeing clean land cells & dramatic river geography
  const ensureLand = (tx: number, ty: number): GridPoint => {
    const cx = Math.max(2, Math.min(GRID_COLS - 3, tx));
    const cy = Math.max(2, Math.min(GRID_ROWS - 3, ty));
    if (grid[cy][cx].terrain !== 'water') return { x: cx, y: cy };
    for (let rad = 1; rad <= 5; rad++) {
      for (let dy = -rad; dy <= rad; dy++) {
        for (let dx = -rad; dx <= rad; dx++) {
          const nx = cx + dx;
          const ny = cy + dy;
          if (nx >= 2 && nx < GRID_COLS - 2 && ny >= 2 && ny < GRID_ROWS - 2) {
            if (grid[ny][nx].terrain !== 'water') return { x: nx, y: ny };
          }
        }
      }
    }
    return { x: cx, y: cy };
  };

  let starterNodes: { kind: 'origin' | 'hub'; color: LineColor; x: number; y: number }[];
  let demoRoads: { x1: number; y1: number; x2: number; y2: number; express?: boolean }[];

  if (id === 'rio-claro') {
    const h1 = ensureLand(18, 5);
    const o1 = ensureLand(10, 5);
    const o2 = ensureLand(19, 13);
    const h2 = ensureLand(8, 12);
    const o3 = ensureLand(5, 13);
    starterNodes = [
      { kind: 'hub', color: 'crimson', ...h1 },
      { kind: 'origin', color: 'crimson', ...o1 },
      { kind: 'origin', color: 'crimson', ...o2 },
      { kind: 'hub', color: 'cobalt', ...h2 },
      { kind: 'origin', color: 'cobalt', ...o3 },
    ];
    demoRoads = [
      { x1: o1.x, y1: o1.y, x2: h1.x, y2: h1.y, express: true },
      { x1: o2.x, y1: o2.y, x2: h1.x, y2: h1.y },
      { x1: o3.x, y1: o3.y, x2: h2.x, y2: h2.y },
      { x1: o2.x, y1: o2.y, x2: h2.x, y2: h2.y },
    ];
  } else if (id === 'bahia-sur') {
    const h1 = ensureLand(22, 6);
    const o1 = ensureLand(11, 5);
    const h2 = ensureLand(8, 14);
    const o2 = ensureLand(19, 14);
    const o3 = ensureLand(11, 9);
    starterNodes = [
      { kind: 'hub', color: 'crimson', ...h1 },
      { kind: 'origin', color: 'crimson', ...o1 },
      { kind: 'origin', color: 'crimson', ...o3 },
      { kind: 'hub', color: 'cobalt', ...h2 },
      { kind: 'origin', color: 'cobalt', ...o2 },
    ];
    demoRoads = [
      { x1: o1.x, y1: o1.y, x2: h1.x, y2: h1.y, express: true },
      { x1: o3.x, y1: o3.y, x2: o1.x, y2: o1.y },
      { x1: o2.x, y1: o2.y, x2: h2.x, y2: h2.y },
    ];
  } else {
    const h1 = ensureLand(15, 6);
    const o1 = ensureLand(5, 6);
    const h2 = ensureLand(24, 12);
    const o2 = ensureLand(15, 12);
    const o3 = ensureLand(5, 12);
    starterNodes = [
      { kind: 'hub', color: 'crimson', ...h1 },
      { kind: 'origin', color: 'crimson', ...o1 },
      { kind: 'origin', color: 'crimson', ...o3 },
      { kind: 'hub', color: 'cobalt', ...h2 },
      { kind: 'origin', color: 'cobalt', ...o2 },
    ];
    demoRoads = [
      { x1: o1.x, y1: o1.y, x2: h1.x, y2: h1.y, express: true },
      { x1: o2.x, y1: o2.y, x2: h2.x, y2: h2.y },
      { x1: o3.x, y1: o3.y, x2: o2.x, y2: o2.y },
    ];
  }

  return { config, grid, rivers, parks, blocks, starterNodes, demoRoads };
}
