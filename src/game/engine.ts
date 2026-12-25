import { arteriaAudio } from './audio';
import { generateCityBlueprint, getCityConfig, MapBlueprint } from './cities';
import {
  BurstParticle,
  CellData,
  CityId,
  CityNode,
  FloatingPop,
  GamePhase,
  GRID_COLS,
  GRID_ROWS,
  GridPoint,
  HudSnapshot,
  LINE_ORDER,
  LINE_THEMES,
  LineColor,
  RippleParticle,
  SymbolShape,
  ToolMode,
  UpgradeChoice,
  Vehicle,
} from './types';

const WEEK_DURATION = 26; // seconds per week at 1x speed
const BEST_SCORE_PREFIX = 'arteria_best_v1_';

const DIRS: GridPoint[] = [
  { x: 1, y: 0 },
  { x: -1, y: 0 },
  { x: 0, y: 1 },
  { x: 0, y: -1 },
];

export class ArteriaEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private terrainCanvas: HTMLCanvasElement;
  private terrainCtx: CanvasRenderingContext2D;
  private onHudUpdate: (snapshot: HudSnapshot) => void;

  private rafId: number | null = null;
  private lastTimestamp = 0;
  private hudEmitAccum = 0;
  private animTime = 0;

  // Viewport transform
  private width = 1280;
  private height = 720;
  private dpr = 1;
  private cellSize = 40;
  private offsetX = 0;
  private offsetY = 0;
  private terrainDirty = true;

  // Camera shake
  private shakeIntensity = 0;
  private shakeX = 0;
  private shakeY = 0;

  // World state
  private phase: GamePhase = 'TITLE_MENU';
  private cityId: CityId = 'rio-claro';
  private blueprint!: MapBlueprint;
  private grid: CellData[][] = [];
  private nodes: CityNode[] = [];
  private vehicles: Vehicle[] = [];
  private ripples: RippleParticle[] = [];
  private bursts: BurstParticle[] = [];
  private pops: FloatingPop[] = [];

  private nextNodeId = 1;
  private nextVehicleId = 1;

  // Economy & progression
  private score = 0;
  private bestScore = 0;
  private isNewBest = false;
  private week = 1;
  private weekTimer = 0;
  private spawnNodeTimer = 7.5;
  private roadsLeft = 34;
  private bridgesLeft = 2;
  private expressLeft = 2;
  private tool: ToolMode = 'DRAW';
  private speedMultiplier: 1 | 2 = 1;
  private roadLengthBuilt = 0;
  private bridgesBuilt = 0;
  private streak = 0;
  private streakTimer = 0;
  private peakStreak = 0;
  private warningSoundTimer = 0;
  private failedHubColor: LineColor | null = null;
  private upgradeChoices: UpgradeChoice[] = [];
  private hasDrawnAnyRoad = false;

  // Pointer & dragging state
  private hoverCell: GridPoint | null = null;
  private isPointerDown = false;
  private activePointerTool: ToolMode = 'DRAW';
  private lastDragCell: GridPoint | null = null;

  // Path cache: key = `${originId}->${hubId}`
  private pathCache = new Map<string, GridPoint[] | null>();
  private pathDirty = true;

  // Event listeners cleanup
  private cleanupListeners: (() => void)[] = [];

  constructor(canvas: HTMLCanvasElement, onHudUpdate: (snapshot: HudSnapshot) => void) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Could not initialize 2D context');
    }
    this.ctx = ctx;

    this.terrainCanvas = document.createElement('canvas');
    const tCtx = this.terrainCanvas.getContext('2d');
    if (!tCtx) {
      throw new Error('Could not initialize offscreen context');
    }
    this.terrainCtx = tCtx;
    this.onHudUpdate = onHudUpdate;

    this.loadBestScore(this.cityId);
    this.setupCity(this.cityId, true);
    this.bindEvents();
    this.resize();
    this.emitHud();
    this.startLoop();
  }

  private loadBestScore(cityId: CityId) {
    try {
      const saved = window.localStorage.getItem(BEST_SCORE_PREFIX + cityId);
      this.bestScore = saved ? parseInt(saved, 10) || 0 : 0;
    } catch {
      this.bestScore = 0;
    }
  }

  private saveBestScore(cityId: CityId, value: number) {
    try {
      window.localStorage.setItem(BEST_SCORE_PREFIX + cityId, String(value));
    } catch {
      // ignore storage errors
    }
  }

  private bindEvents() {
    const onResize = () => this.resize();
    const onPointerDown = (e: PointerEvent) => this.handlePointerDown(e);
    const onPointerMove = (e: PointerEvent) => this.handlePointerMove(e);
    const onPointerUp = () => this.handlePointerUp();
    const onContextMenu = (e: MouseEvent) => e.preventDefault();
    const onBlur = () => {
      this.isPointerDown = false;
      this.lastDragCell = null;
      this.hoverCell = null;
    };

    window.addEventListener('resize', onResize);
    window.addEventListener('blur', onBlur);
    window.addEventListener('pointerup', onPointerUp);
    this.canvas.addEventListener('pointerdown', onPointerDown);
    this.canvas.addEventListener('pointermove', onPointerMove);
    this.canvas.addEventListener('contextmenu', onContextMenu);

    this.cleanupListeners.push(() => {
      window.removeEventListener('resize', onResize);
      window.removeEventListener('blur', onBlur);
      window.removeEventListener('pointerup', onPointerUp);
      this.canvas.removeEventListener('pointerdown', onPointerDown);
      this.canvas.removeEventListener('pointermove', onPointerMove);
      this.canvas.removeEventListener('contextmenu', onContextMenu);
    });
  }

  destroy() {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.cleanupListeners.forEach((fn) => fn());
    this.cleanupListeners = [];
  }

  private resize() {
    const rect = this.canvas.parentElement?.getBoundingClientRect();
    this.width = Math.max(320, Math.floor(rect?.width ?? window.innerWidth));
    this.height = Math.max(320, Math.floor(rect?.height ?? window.innerHeight));
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);

    this.canvas.width = Math.floor(this.width * this.dpr);
    this.canvas.height = Math.floor(this.height * this.dpr);
    this.canvas.style.width = `${this.width}px`;
    this.canvas.style.height = `${this.height}px`;

    // Fit full grid neatly inside viewport with breathing room for floating perimeter HUD
    const padX = this.width > 900 ? 48 : 16;
    const padTop = 74;
    const padBottom = 86;
    const usableW = Math.max(240, this.width - padX * 2);
    const usableH = Math.max(200, this.height - padTop - padBottom);

    this.cellSize = Math.floor(Math.min(usableW / GRID_COLS, usableH / GRID_ROWS));
    const mapW = this.cellSize * GRID_COLS;
    const mapH = this.cellSize * GRID_ROWS;
    this.offsetX = Math.floor((this.width - mapW) / 2);
    this.offsetY = Math.floor(padTop + (usableH - mapH) / 2);

    this.terrainDirty = true;
  }

  // Public API for React shell
  selectCity(cityId: CityId) {
    if (this.cityId === cityId && this.phase === 'TITLE_MENU') return;
    this.cityId = cityId;
    this.loadBestScore(cityId);
    this.setupCity(cityId, this.phase === 'TITLE_MENU');
    this.emitHud();
  }

  startGame() {
    arteriaAudio.unlock();
    this.phase = 'PLAYING';
    this.loadBestScore(this.cityId);
    this.setupCity(this.cityId, false);
    this.emitHud();
  }

  restartGame() {
    arteriaAudio.unlock();
    this.phase = 'PLAYING';
    this.loadBestScore(this.cityId);
    this.setupCity(this.cityId, false);
    this.emitHud();
  }

  returnToTitle() {
    this.phase = 'TITLE_MENU';
    this.setupCity(this.cityId, true);
    this.emitHud();
  }

  togglePause() {
    if (this.phase === 'PLAYING') {
      this.phase = 'PAUSED';
      this.isPointerDown = false;
      this.lastDragCell = null;
      this.emitHud();
    } else if (this.phase === 'PAUSED') {
      this.phase = 'PLAYING';
      this.lastTimestamp = performance.now();
      this.emitHud();
    }
  }

  setTool(tool: ToolMode) {
    this.tool = tool;
    this.emitHud();
  }

  toggleSpeed() {
    this.speedMultiplier = this.speedMultiplier === 1 ? 2 : 1;
    this.emitHud();
  }

  toggleMute() {
    arteriaAudio.setMuted(!arteriaAudio.isMuted());
    if (!arteriaAudio.isMuted()) {
      arteriaAudio.unlock();
    }
    this.emitHud();
  }

  chooseUpgrade(id: string) {
    const choice = this.upgradeChoices.find((c) => c.id === id);
    if (!choice) return;
    this.roadsLeft += choice.roads;
    this.bridgesLeft += choice.bridges;
    this.expressLeft += choice.express;
    if (choice.relief) {
      for (const n of this.nodes) {
        if (n.kind === 'hub') {
          n.demand = Math.max(0, n.demand - 3);
          n.overload = Math.max(0, n.overload - 0.55);
          this.spawnRipple(n.x, n.y, LINE_THEMES[n.color].hex, 1.8);
        }
      }
    }
    arteriaAudio.playExpressPlace();
    this.upgradeChoices = [];
    this.phase = 'PLAYING';
    this.emitHud();
  }

  private setupCity(cityId: CityId, isDemo: boolean) {
    this.blueprint = generateCityBlueprint(cityId);
    this.grid = this.blueprint.grid.map((row) => row.map((c) => ({ ...c })));
    this.nodes = [];
    this.vehicles = [];
    this.ripples = [];
    this.bursts = [];
    this.pops = [];
    this.nextNodeId = 1;
    this.nextVehicleId = 1;

    this.score = 0;
    this.isNewBest = false;
    this.week = 1;
    this.weekTimer = 0;
    this.spawnNodeTimer = 7.0;
    this.roadsLeft = this.blueprint.config.initialRoads;
    this.bridgesLeft = this.blueprint.config.initialBridges;
    this.expressLeft = this.blueprint.config.initialExpress;
    this.tool = 'DRAW';
    this.speedMultiplier = 1;
    this.roadLengthBuilt = 0;
    this.bridgesBuilt = 0;
    this.streak = 0;
    this.streakTimer = 0;
    this.peakStreak = 0;
    this.warningSoundTimer = 0;
    this.failedHubColor = null;
    this.upgradeChoices = [];
    this.hasDrawnAnyRoad = false;
    this.shakeIntensity = 0;
    this.isPointerDown = false;
    this.lastDragCell = null;

    // Place starter nodes
    for (const sn of this.blueprint.starterNodes) {
      this.addNode(sn.kind, sn.color, sn.x, sn.y, isDemo);
    }

    // In demo/title mode, pre-build graceful live arterial roads so the map feels immediately alive
    if (isDemo) {
      for (const dr of this.blueprint.demoRoads) {
        this.layDemoCorridor(dr.x1, dr.y1, dr.x2, dr.y2, dr.express);
      }
      // Also seed a couple of extra scenic hubs
      this.spawnExtraDemoTraffic();
    } else {
      // Ensure starter nodes themselves have subtle apron road flags (free foundation)
      for (const n of this.nodes) {
        this.grid[n.y][n.x].hasRoad = true;
      }
    }

    this.pathDirty = true;
    this.terrainDirty = true;
  }

  private layDemoCorridor(x1: number, y1: number, x2: number, y2: number, express?: boolean) {
    let cx = x1;
    let cy = y1;
    this.setDemoRoad(cx, cy, express);
    while (cx !== x2) {
      cx += cx < x2 ? 1 : -1;
      this.setDemoRoad(cx, cy, express);
    }
    while (cy !== y2) {
      cy += cy < y2 ? 1 : -1;
      this.setDemoRoad(cx, cy, express);
    }
  }

  private setDemoRoad(x: number, y: number, express?: boolean) {
    const cell = this.grid[y]?.[x];
    if (!cell) return;
    cell.hasRoad = true;
    if (cell.terrain === 'water') cell.isBridge = true;
    if (express && !cell.nodeId) cell.isExpress = true;
  }

  private spawnExtraDemoTraffic() {
    this.recomputePaths();
    for (const n of this.nodes) {
      if (n.kind === 'hub') {
        n.demand = 1;
      }
    }
  }

  private addNode(kind: 'origin' | 'hub', color: LineColor, x: number, y: number, instant = false): CityNode {
    const id = `n_${this.nextNodeId++}`;
    const node: CityNode = {
      id,
      kind,
      color,
      x,
      y,
      demand: kind === 'hub' ? 1 : 0,
      capacity: 6,
      overload: 0,
      timer: kind === 'hub' ? 2.4 + Math.random() * 1.4 : 0,
      pulse: instant ? 0 : 1,
      readyVehicles: 2,
      maxVehicles: 2,
      spawnInterval: 4.8,
      served: 0,
      appear: instant ? 1 : 0,
      facing: Math.floor(Math.random() * 4),
    };
    this.nodes.push(node);
    this.grid[y][x].nodeId = id;
    this.grid[y][x].hasRoad = true;
    this.pathDirty = true;
    return node;
  }

  // Convert pointer event to grid cell
  private eventToCell(e: PointerEvent): GridPoint | null {
    const rect = this.canvas.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;
    const gx = Math.floor((px - this.offsetX) / this.cellSize);
    const gy = Math.floor((py - this.offsetY) / this.cellSize);
    if (gx < 0 || gy < 0 || gx >= GRID_COLS || gy >= GRID_ROWS) return null;
    return { x: gx, y: gy };
  }

  private handlePointerDown(e: PointerEvent) {
    if (this.phase !== 'PLAYING') return;
    arteriaAudio.unlock();

    const cell = this.eventToCell(e);
    if (!cell) return;

    this.isPointerDown = true;
    this.activePointerTool = e.button === 2 ? 'ERASE' : this.tool;
    this.lastDragCell = cell;
    this.hoverCell = cell;
    this.applyToolAtCell(cell, this.activePointerTool);
  }

  private handlePointerMove(e: PointerEvent) {
    const cell = this.eventToCell(e);
    this.hoverCell = cell;
    if (!this.isPointerDown || this.phase !== 'PLAYING' || !cell) return;

    if (!this.lastDragCell) {
      this.lastDragCell = cell;
      this.applyToolAtCell(cell, this.activePointerTool);
      return;
    }

    if (cell.x === this.lastDragCell.x && cell.y === this.lastDragCell.y) return;

    // Manhattan step interpolation to prevent gaps on fast drags
    let cx = this.lastDragCell.x;
    let cy = this.lastDragCell.y;
    const tx = cell.x;
    const ty = cell.y;
    let safety = 0;
    while ((cx !== tx || cy !== ty) && safety < 64) {
      safety++;
      const dx = tx - cx;
      const dy = ty - cy;
      if (Math.abs(dx) >= Math.abs(dy)) {
        cx += Math.sign(dx);
      } else {
        cy += Math.sign(dy);
      }
      this.applyToolAtCell({ x: cx, y: cy }, this.activePointerTool);
    }
    this.lastDragCell = cell;
  }

  private handlePointerUp() {
    this.isPointerDown = false;
    this.lastDragCell = null;
  }

  private applyToolAtCell(pt: GridPoint, tool: ToolMode) {
    const cell = this.grid[pt.y]?.[pt.x];
    if (!cell) return;

    if (tool === 'DRAW') {
      if (cell.hasRoad || cell.nodeId) return;
      const needsBridge = cell.terrain === 'water';
      if (needsBridge) {
        if (this.bridgesLeft <= 0 || this.roadsLeft <= 0) {
          arteriaAudio.playError();
          this.spawnRipple(pt.x, pt.y, '#C93A32', 0.9);
          return;
        }
        this.bridgesLeft--;
        this.bridgesBuilt++;
        cell.isBridge = true;
      }
      if (this.roadsLeft <= 0) {
        arteriaAudio.playError();
        return;
      }
      this.roadsLeft--;
      this.roadLengthBuilt++;
      cell.hasRoad = true;
      this.hasDrawnAnyRoad = true;
      this.pathDirty = true;
      arteriaAudio.playRoadPlace(needsBridge);
      this.spawnBurst(pt.x, pt.y, needsBridge ? '#537D8F' : '#404854', 5);
      this.emitHud();
      return;
    }

    if (tool === 'ERASE') {
      if (!cell.hasRoad || cell.nodeId) return;
      cell.hasRoad = false;
      this.roadsLeft++;
      if (cell.isBridge) {
        cell.isBridge = false;
        this.bridgesLeft++;
      }
      if (cell.isExpress) {
        cell.isExpress = false;
        this.expressLeft++;
      }
      this.pathDirty = true;
      arteriaAudio.playRoadErase();
      this.spawnBurst(pt.x, pt.y, '#8D8679', 6);
      this.emitHud();
      return;
    }

    if (tool === 'EXPRESS') {
      if (cell.nodeId) return;
      if (cell.isExpress) return;
      if (!cell.hasRoad) {
        // Auto-lay road underneath if player clicks an empty cell with Express tool
        const needsBridge = cell.terrain === 'water';
        if (this.expressLeft <= 0 || this.roadsLeft <= 0 || (needsBridge && this.bridgesLeft <= 0)) {
          arteriaAudio.playError();
          return;
        }
        this.roadsLeft--;
        this.roadLengthBuilt++;
        if (needsBridge) {
          this.bridgesLeft--;
          this.bridgesBuilt++;
          cell.isBridge = true;
        }
        cell.hasRoad = true;
        this.hasDrawnAnyRoad = true;
      } else if (this.expressLeft <= 0) {
        arteriaAudio.playError();
        return;
      }
      this.expressLeft--;
      cell.isExpress = true;
      this.pathDirty = true;
      arteriaAudio.playExpressPlace();
      this.spawnRipple(pt.x, pt.y, '#CF8416', 1.25);
      this.emitHud();
    }
  }

  private recomputePaths() {
    this.pathCache.clear();
    const hubs = this.nodes.filter((n) => n.kind === 'hub');
    const origins = this.nodes.filter((n) => n.kind === 'origin');

    for (const hub of hubs) {
      // Dijkstra backwards from hub so every origin can query cheapest path to this hub
      const dist: number[][] = Array.from({ length: GRID_ROWS }, () => Array(GRID_COLS).fill(Infinity));
      const prev: (GridPoint | null)[][] = Array.from({ length: GRID_ROWS }, () => Array(GRID_COLS).fill(null));
      const visited: boolean[][] = Array.from({ length: GRID_ROWS }, () => Array(GRID_COLS).fill(false));

      dist[hub.y][hub.x] = 0;
      const pq: { x: number; y: number; d: number }[] = [{ x: hub.x, y: hub.y, d: 0 }];

      while (pq.length > 0) {
        pq.sort((a, b) => a.d - b.d);
        const cur = pq.shift()!;
        if (visited[cur.y][cur.x]) continue;
        visited[cur.y][cur.x] = true;

        for (const dir of DIRS) {
          const nx = cur.x + dir.x;
          const ny = cur.y + dir.y;
          if (nx < 0 || ny < 0 || nx >= GRID_COLS || ny >= GRID_ROWS) continue;
          const cell = this.grid[ny][nx];
          if (!cell.hasRoad) continue;

          const stepCost = cell.isExpress ? 0.48 : 1.0;
          const nd = cur.d + stepCost;
          if (nd < dist[ny][nx]) {
            dist[ny][nx] = nd;
            prev[ny][nx] = { x: cur.x, y: cur.y };
            pq.push({ x: nx, y: ny, d: nd });
          }
        }
      }

      for (const origin of origins) {
        if (origin.color !== hub.color) continue;
        const key = `${origin.id}->${hub.id}`;
        if (!Number.isFinite(dist[origin.y][origin.x])) {
          this.pathCache.set(key, null);
          continue;
        }
        const path: GridPoint[] = [];
        let cursor: GridPoint | null = { x: origin.x, y: origin.y };
        let guard = 0;
        while (cursor && guard < 200) {
          guard++;
          path.push(cursor);
          if (cursor.x === hub.x && cursor.y === hub.y) break;
          cursor = prev[cursor.y][cursor.x];
        }
        this.pathCache.set(key, path.length >= 2 ? path : null);
      }
    }

    this.pathDirty = false;
  }

  private startLoop() {
    this.lastTimestamp = performance.now();
    const tick = (now: number) => {
      const rawDt = (now - this.lastTimestamp) / 1000;
      this.lastTimestamp = now;
      const clampedDt = Math.min(Math.max(rawDt, 0), 0.05);

      this.update(clampedDt);
      this.render();

      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  private update(baseDt: number) {
    this.animTime += baseDt;

    // Camera shake decay always runs smoothly
    if (this.shakeIntensity > 0.05) {
      this.shakeX = (Math.random() * 2 - 1) * this.shakeIntensity;
      this.shakeY = (Math.random() * 2 - 1) * this.shakeIntensity;
      this.shakeIntensity *= Math.pow(0.015, baseDt);
    } else {
      this.shakeIntensity = 0;
      this.shakeX = 0;
      this.shakeY = 0;
    }

    // Update cosmetic animations even in pause? Only in playing or title
    if (this.phase === 'PAUSED' || this.phase === 'UPGRADE' || this.phase === 'GAME_OVER') {
      this.updateParticles(baseDt);
      return;
    }

    const isDemo = this.phase === 'TITLE_MENU';
    const dt = baseDt * (isDemo ? 1 : this.speedMultiplier);

    if (this.pathDirty) {
      this.recomputePaths();
    }

    if (this.streakTimer > 0) {
      this.streakTimer -= dt;
      if (this.streakTimer <= 0) {
        this.streak = 0;
      }
    }

    // Week progression in active play
    if (!isDemo) {
      this.weekTimer += dt;
      if (this.weekTimer >= WEEK_DURATION) {
        this.weekTimer -= WEEK_DURATION;
        this.week++;
        this.triggerWeeklyUpgrade();
        return;
      }

      // Dynamic city expansion (new origins & hubs)
      this.spawnNodeTimer -= dt;
      if (this.spawnNodeTimer <= 0) {
        this.spawnDynamicNode();
        const ramp = Math.max(6.2, 11.5 - this.week * 0.65);
        this.spawnNodeTimer = ramp;
      }
    }

    // Update hubs & demand generation
    let dangerCount = 0;
    for (const node of this.nodes) {
      if (node.appear < 1) {
        node.appear = Math.min(1, node.appear + dt * 3.4);
      }
      if (node.pulse > 0) {
        node.pulse = Math.max(0, node.pulse - dt * 2.5);
      }

      if (node.kind === 'hub') {
        const paceScale = isDemo ? 1.15 : Math.max(0.46, 1 - (this.week - 1) * 0.085);
        const interval = node.spawnInterval * paceScale;
        node.timer -= dt;
        if (node.timer <= 0) {
          node.timer = interval;
          if (!isDemo || node.demand < 3) {
            node.demand = Math.min(12, node.demand + 1);
            node.pulse = 0.65;
          }
        }

        // Dispatch ready vehicles from matching connected origins
        if (node.demand > 0) {
          const incomingCount = this.vehicles.filter((v) => !v.returning && v.targetHubId === node.id).length;
          if (incomingCount < node.demand + 1) {
            this.tryDispatchForHub(node);
          }
        }

        // Overload meter (only in active play)
        if (!isDemo) {
          if (node.demand > node.capacity) {
            const pressure = 0.075 + (node.demand - node.capacity) * 0.022;
            node.overload = Math.min(1, node.overload + dt * pressure);
            dangerCount++;
            if (node.overload >= 1) {
              this.triggerGameOver(node);
              return;
            }
          } else {
            node.overload = Math.max(0, node.overload - dt * 0.14);
          }
        }
      }
    }

    if (!isDemo && dangerCount > 0) {
      this.warningSoundTimer -= baseDt;
      if (this.warningSoundTimer <= 0) {
        this.warningSoundTimer = 1.05;
        arteriaAudio.playWarningTick();
      }
    } else {
      this.warningSoundTimer = 0.25;
    }

    // Update vehicles
    this.updateVehicles(dt, isDemo);

    // Update particles
    this.updateParticles(baseDt);

    // Throttled HUD updates
    this.hudEmitAccum += baseDt;
    if (!isDemo && this.hudEmitAccum >= 0.12) {
      this.hudEmitAccum = 0;
      this.emitHud();
    }
  }

  private tryDispatchForHub(hub: CityNode) {
    const candidates = this.nodes.filter((n) => n.kind === 'origin' && n.color === hub.color && n.readyVehicles > 0);
    if (candidates.length === 0) return;

    let bestOrigin: CityNode | null = null;
    let bestPath: GridPoint[] | null = null;
    let bestCost = Infinity;

    for (const origin of candidates) {
      const p = this.pathCache.get(`${origin.id}->${hub.id}`);
      if (p && p.length >= 2) {
        const len = p.reduce((acc, pt) => acc + (this.grid[pt.y][pt.x].isExpress ? 0.55 : 1), 0);
        if (len < bestCost) {
          bestCost = len;
          bestPath = p;
          bestOrigin = origin;
        }
      }
    }

    if (!bestOrigin || !bestPath) return;

    bestOrigin.readyVehicles--;
    bestOrigin.pulse = 0.5;
    const start = bestPath[0];
    const next = bestPath[1];

    this.vehicles.push({
      id: this.nextVehicleId++,
      color: hub.color,
      originId: bestOrigin.id,
      targetHubId: hub.id,
      path: bestPath,
      segmentIndex: 0,
      progress: 0,
      x: start.x + 0.5,
      y: start.y + 0.5,
      angle: Math.atan2(next.y - start.y, next.x - start.x),
      speed: 3.15,
      returning: false,
      stuckTimer: 0,
      bobPhase: Math.random() * Math.PI * 2,
      onExpress: this.grid[start.y][start.x].isExpress,
    });
  }

  private updateVehicles(dt: number, isDemo: boolean) {
    for (let i = this.vehicles.length - 1; i >= 0; i--) {
      const v = this.vehicles[i];
      const curPt = v.path[v.segmentIndex];
      const nextPt = v.path[v.segmentIndex + 1];

      if (!curPt || !nextPt) {
        this.completeVehicleLeg(v, i, isDemo);
        continue;
      }

      // Check road integrity — if user erased a road underneath, return gracefully to origin
      const nextCell = this.grid[nextPt.y]?.[nextPt.x];
      if (!nextCell || !nextCell.hasRoad) {
        const origin = this.nodes.find((n) => n.id === v.originId);
        if (origin) origin.readyVehicles = Math.min(origin.maxVehicles, origin.readyVehicles + 1);
        this.spawnBurst(v.x - 0.5, v.y - 0.5, LINE_THEMES[v.color].hex, 4);
        this.vehicles.splice(i, 1);
        continue;
      }

      const cell = this.grid[curPt.y]?.[curPt.x];
      const expressBoost = cell?.isExpress || nextCell.isExpress ? 1.85 : 1.0;
      v.onExpress = Boolean(cell?.isExpress || nextCell.isExpress);
      v.bobPhase += dt * (v.onExpress ? 16 : 10);

      const moveSpeed = v.speed * expressBoost;
      v.progress += dt * moveSpeed;

      while (v.progress >= 1 && v.segmentIndex < v.path.length - 1) {
        v.progress -= 1;
        v.segmentIndex++;
        if (v.segmentIndex >= v.path.length - 1) {
          this.completeVehicleLeg(v, i, isDemo);
          break;
        }
      }

      if (this.vehicles[i] === v && v.segmentIndex < v.path.length - 1) {
        const a = v.path[v.segmentIndex];
        const b = v.path[v.segmentIndex + 1];
        v.x = a.x + 0.5 + (b.x - a.x) * v.progress;
        v.y = a.y + 0.5 + (b.y - a.y) * v.progress;
        v.angle = Math.atan2(b.y - a.y, b.x - a.x);
      }
    }
  }

  private completeVehicleLeg(v: Vehicle, idx: number, isDemo: boolean) {
    if (!v.returning) {
      const hub = this.nodes.find((n) => n.id === v.targetHubId);
      if (hub) {
        hub.demand = Math.max(0, hub.demand - 1);
        hub.overload = Math.max(0, hub.overload - 0.16);
        hub.served++;
        hub.pulse = 1;
        this.spawnRipple(hub.x, hub.y, LINE_THEMES[hub.color].hex, 1.35);

        if (!isDemo) {
          this.score++;
          this.streak++;
          this.streakTimer = 4.2;
          if (this.streak > this.peakStreak) this.peakStreak = this.streak;
          if (this.score > this.bestScore) {
            this.bestScore = this.score;
            this.isNewBest = true;
            this.saveBestScore(this.cityId, this.bestScore);
          }
          arteriaAudio.playDelivery(this.streak);
          if (this.streak >= 4 && this.streak % 3 === 0) {
            this.pops.push({
              x: hub.x + 0.5,
              y: hub.y + 0.05,
              vy: -0.9,
              text: `+1 · ×${this.streak}`,
              color: LINE_THEMES[hub.color].darkHex,
              life: 0.95,
              maxLife: 0.95,
            });
          } else {
            this.pops.push({
              x: hub.x + 0.5,
              y: hub.y + 0.05,
              vy: -0.75,
              text: '+1',
              color: LINE_THEMES[hub.color].darkHex,
              life: 0.72,
              maxLife: 0.72,
            });
          }
        }
      }
      // Flip path and head home
      v.returning = true;
      v.path = [...v.path].reverse();
      v.segmentIndex = 0;
      v.progress = 0;
    } else {
      const origin = this.nodes.find((n) => n.id === v.originId);
      if (origin) {
        origin.readyVehicles = Math.min(origin.maxVehicles, origin.readyVehicles + 1);
      }
      this.vehicles.splice(idx, 1);
    }
  }

  private spawnDynamicNode() {
    const hubs = this.nodes.filter((n) => n.kind === 'hub');
    const origins = this.nodes.filter((n) => n.kind === 'origin');

    // Determine unlocked colors by week
    const maxColors = this.week >= 3 ? 4 : this.week >= 2 ? 3 : 2;
    const availableColors = LINE_ORDER.slice(0, maxColors);
    const activeHubColors = new Set(hubs.map((h) => h.color));

    // Spawn a hub if a newly unlocked color doesn't have one yet, otherwise mostly origins
    let spawnHub = false;
    let chosenColor: LineColor = availableColors[Math.floor(Math.random() * availableColors.length)];

    for (const c of availableColors) {
      if (!activeHubColors.has(c)) {
        spawnHub = true;
        chosenColor = c;
        break;
      }
    }

    if (!spawnHub && hubs.length < 5 && origins.length >= hubs.length * 2 + 2) {
      spawnHub = true;
      chosenColor = availableColors[Math.floor(Math.random() * availableColors.length)];
    }

    if (!spawnHub) {
      // Pick an existing hub color so new origins always have purpose
      const existingColors = Array.from(activeHubColors);
      chosenColor = existingColors[Math.floor(Math.random() * existingColors.length)] ?? 'crimson';
    }

    const pos = this.findSpawnLocation(spawnHub);
    if (!pos) return;

    this.addNode(spawnHub ? 'hub' : 'origin', chosenColor, pos.x, pos.y, false);
    this.spawnRipple(pos.x, pos.y, LINE_THEMES[chosenColor].hex, 2.0);
    arteriaAudio.playNewNode();
    this.emitHud();
  }

  private findSpawnLocation(isHub: boolean): GridPoint | null {
    const minDistNode = isHub ? 4.2 : 2.3;
    const margin = 2;

    for (let attempt = 0; attempt < 90; attempt++) {
      const x = margin + Math.floor(Math.random() * (GRID_COLS - margin * 2));
      const y = margin + Math.floor(Math.random() * (GRID_ROWS - margin * 2));
      const cell = this.grid[y][x];
      if (cell.terrain === 'water' || cell.nodeId || cell.hasRoad) continue;

      let tooClose = false;
      for (const n of this.nodes) {
        const d = Math.hypot(n.x - x, n.y - y);
        if (d < minDistNode) {
          tooClose = true;
          break;
        }
      }
      if (!tooClose) return { x, y };
    }
    return null;
  }

  private triggerWeeklyUpgrade() {
    arteriaAudio.playWeekComplete();
    this.isPointerDown = false;
    this.lastDragCell = null;

    const anyOverloaded = this.nodes.some((n) => n.kind === 'hub' && n.overload > 0.25);

    const options: UpgradeChoice[] = [
      {
        id: 'roads_pack',
        title: 'Ampliación Vial',
        detail: 'Mayor alcance para conectar barrios lejanos.',
        roads: 24,
        bridges: 0,
        express: 0,
      },
      {
        id: 'bridges_pack',
        title: 'Paquete de Puentes',
        detail: 'Cruces adicionales sobre el río y canales.',
        roads: 12,
        bridges: 2,
        express: 0,
      },
      {
        id: 'express_pack',
        title: 'Carril Expreso',
        detail: 'Tramos rápidos que aceleran el tráfico ×1.85.',
        roads: 12,
        bridges: 0,
        express: 4,
      },
    ];

    if (anyOverloaded) {
      options[2] = {
        id: 'relief_pack',
        title: 'Descongestionar Red',
        detail: 'Reduce la presión en núcleos activos + 14 vías.',
        roads: 14,
        bridges: 1,
        express: 1,
        relief: true,
      };
    }

    // Always offer 2 crisp distinct choices
    this.upgradeChoices = Math.random() > 0.5 ? [options[0], options[1]] : [options[1], options[2]];
    if (anyOverloaded) {
      this.upgradeChoices = [options[0], options[2]];
    }

    this.phase = 'UPGRADE';
    this.emitHud();
  }

  private triggerGameOver(hub: CityNode) {
    this.failedHubColor = hub.color;
    this.phase = 'GAME_OVER';
    this.isPointerDown = false;
    this.lastDragCell = null;
    this.shakeIntensity = 9.5;
    this.spawnRipple(hub.x, hub.y, '#C93A32', 3.4);
    this.spawnBurst(hub.x, hub.y, '#C93A32', 18);
    arteriaAudio.playGameOver();
    this.emitHud();
  }

  private spawnRipple(gx: number, gy: number, color: string, maxScale = 1.4) {
    this.ripples.push({
      x: gx + 0.5,
      y: gy + 0.5,
      radius: 0.35,
      maxRadius: maxScale,
      alpha: 0.85,
      color,
      lineWidth: 2.5,
    });
  }

  private spawnBurst(gx: number, gy: number, color: string, count = 6) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 0.8 + Math.random() * 2.1;
      this.bursts.push({
        x: gx + 0.5,
        y: gy + 0.5,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        size: 1.8 + Math.random() * 2.2,
        life: 0.35 + Math.random() * 0.25,
        maxLife: 0.55,
        color,
      });
    }
  }

  private updateParticles(dt: number) {
    for (let i = this.ripples.length - 1; i >= 0; i--) {
      const r = this.ripples[i];
      r.radius += dt * 2.2;
      r.alpha = Math.max(0, 1 - r.radius / r.maxRadius) * 0.7;
      if (r.radius >= r.maxRadius) {
        this.ripples.splice(i, 1);
      }
    }

    for (let i = this.bursts.length - 1; i >= 0; i--) {
      const p = this.bursts[i];
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.92;
      p.vy *= 0.92;
      if (p.life <= 0) {
        this.bursts.splice(i, 1);
      }
    }

    for (let i = this.pops.length - 1; i >= 0; i--) {
      const f = this.pops[i];
      f.life -= dt;
      f.y += f.vy * dt;
      if (f.life <= 0) {
        this.pops.splice(i, 1);
      }
    }
  }

  private emitHud() {
    const hubs = this.nodes.filter((n) => n.kind === 'hub');
    const dangerHubs = hubs.filter((n) => n.demand > n.capacity || n.overload > 0.1).length;
    this.onHudUpdate({
      phase: this.phase,
      cityId: this.cityId,
      cityName: getCityConfig(this.cityId).name,
      score: this.score,
      bestScore: this.bestScore,
      week: this.week,
      weekProgress: Math.min(1, this.weekTimer / WEEK_DURATION),
      roadsLeft: this.roadsLeft,
      bridgesLeft: this.bridgesLeft,
      expressLeft: this.expressLeft,
      tool: this.tool,
      speedMultiplier: this.speedMultiplier,
      muted: arteriaAudio.isMuted(),
      activeHubs: hubs.length,
      dangerHubs,
      upgradeChoices: this.upgradeChoices,
      failedHubColor: this.failedHubColor,
      peakStreak: this.peakStreak,
      isNewBest: this.isNewBest,
      roadLengthBuilt: this.roadLengthBuilt,
      bridgesBuilt: this.bridgesBuilt,
    });
  }

  // =========================================================================
  // RENDERING (Architectural European Atlas Aesthetic)
  // =========================================================================

  private rebuildTerrainCache() {
    this.terrainCanvas.width = this.canvas.width;
    this.terrainCanvas.height = this.canvas.height;
    const t = this.terrainCtx;
    t.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    // 1. Warm alabaster cartographic paper ground
    t.fillStyle = '#F2EFE9';
    t.fillRect(0, 0, this.width, this.height);

    // Subtle paper vignette
    const vig = t.createRadialGradient(
      this.width * 0.5,
      this.height * 0.48,
      Math.min(this.width, this.height) * 0.25,
      this.width * 0.5,
      this.height * 0.5,
      Math.max(this.width, this.height) * 0.72
    );
    vig.addColorStop(0, 'rgba(255, 252, 246, 0.35)');
    vig.addColorStop(1, 'rgba(186, 178, 162, 0.22)');
    t.fillStyle = vig;
    t.fillRect(0, 0, this.width, this.height);

    t.save();
    t.translate(this.offsetX, this.offsetY);

    const mapW = GRID_COLS * this.cellSize;
    const mapH = GRID_ROWS * this.cellSize;

    // Subtle atlas sheet backing with delicate hairline border
    t.fillStyle = '#EDE9E0';
    t.fillRect(0, 0, mapW, mapH);

    // 2. Parks (soft sage botanical zones)
    t.fillStyle = '#CAD8C2';
    for (const p of this.blueprint.parks) {
      t.save();
      t.translate(p.x * this.cellSize, p.y * this.cellSize);
      t.rotate(p.rot);
      t.beginPath();
      t.ellipse(0, 0, p.rx * this.cellSize, p.ry * this.cellSize, 0, 0, Math.PI * 2);
      t.fill();
      t.strokeStyle = 'rgba(72, 102, 66, 0.16)';
      t.lineWidth = 1;
      t.stroke();
      t.restore();
    }

    // 3. Subtle city-block footprints
    t.fillStyle = 'rgba(182, 174, 160, 0.28)';
    for (const b of this.blueprint.blocks) {
      const bx = b.x * this.cellSize;
      const by = b.y * this.cellSize;
      const bw = b.w * this.cellSize;
      const bh = b.h * this.cellSize;
      t.beginPath();
      t.roundRect(bx, by, bw, bh, 2);
      t.fill();
    }

    // 4. Rivers clipped cleanly to atlas bounds
    t.save();
    t.beginPath();
    t.rect(0, 0, mapW, mapH);
    t.clip();

    // Bank shadow / shoreline
    for (const r of this.blueprint.rivers) {
      t.beginPath();
      this.traceSmoothCurve(t, r.points);
      t.lineCap = 'round';
      t.lineJoin = 'round';
      t.strokeStyle = '#9BB8C5';
      t.lineWidth = (r.halfWidth * 2 + 0.24) * this.cellSize;
      t.stroke();

      // Main river body
      t.strokeStyle = '#B8D2DC';
      t.lineWidth = r.halfWidth * 2 * this.cellSize;
      t.stroke();

      // Soft inner current ribbon
      t.strokeStyle = '#C7DCE4';
      t.lineWidth = r.halfWidth * 0.9 * this.cellSize;
      t.stroke();
    }
    t.restore();

    // 5. Delicate drafting gridlines (land & water softly visible for road planning)
    t.strokeStyle = 'rgba(27, 32, 40, 0.065)';
    t.lineWidth = 1;
    t.beginPath();
    for (let x = 0; x <= GRID_COLS; x++) {
      const px = x * this.cellSize + 0.5;
      t.moveTo(px, 0);
      t.lineTo(px, mapH);
    }
    for (let y = 0; y <= GRID_ROWS; y++) {
      const py = y * this.cellSize + 0.5;
      t.moveTo(0, py);
      t.lineTo(mapW, py);
    }
    t.stroke();

    // Crisp outer atlas frame
    t.strokeStyle = 'rgba(27, 32, 40, 0.18)';
    t.lineWidth = 1.25;
    t.strokeRect(0, 0, mapW, mapH);

    // Subtle compass tick marks around frame perimeter (every 5 cells)
    t.strokeStyle = 'rgba(27, 32, 40, 0.22)';
    t.lineWidth = 1;
    for (let x = 0; x <= GRID_COLS; x += 5) {
      const px = x * this.cellSize + 0.5;
      t.beginPath();
      t.moveTo(px, -5);
      t.lineTo(px, 0);
      t.moveTo(px, mapH);
      t.lineTo(px, mapH + 5);
      t.stroke();
    }
    for (let y = 0; y <= GRID_ROWS; y += 5) {
      const py = y * this.cellSize + 0.5;
      t.beginPath();
      t.moveTo(-5, py);
      t.lineTo(0, py);
      t.moveTo(mapW, py);
      t.lineTo(mapW + 5, py);
      t.stroke();
    }

    t.restore();
    this.terrainDirty = false;
  }

  private traceSmoothCurve(ctx: CanvasRenderingContext2D, pts: GridPoint[]) {
    if (pts.length === 0) return;
    ctx.moveTo(pts[0].x * this.cellSize, pts[0].y * this.cellSize);
    for (let i = 1; i < pts.length - 1; i++) {
      const xc = ((pts[i].x + pts[i + 1].x) * 0.5) * this.cellSize;
      const yc = ((pts[i].y + pts[i + 1].y) * 0.5) * this.cellSize;
      ctx.quadraticCurveTo(pts[i].x * this.cellSize, pts[i].y * this.cellSize, xc, yc);
    }
    const last = pts[pts.length - 1];
    ctx.lineTo(last.x * this.cellSize, last.y * this.cellSize);
  }

  private render() {
    if (this.terrainDirty) {
      this.rebuildTerrainCache();
    }

    const ctx = this.ctx;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(this.terrainCanvas, 0, 0);

    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.save();

    // Subtle atmospheric drift on Title Screen
    const driftX = this.phase === 'TITLE_MENU' ? Math.sin(this.animTime * 0.22) * 8 : 0;
    const driftY = this.phase === 'TITLE_MENU' ? Math.cos(this.animTime * 0.17) * 5 : 0;

    ctx.translate(this.offsetX + this.shakeX + driftX, this.offsetY + this.shakeY + driftY);

    // 1. Subtle animated river flow dashes
    this.renderRiverCurrents(ctx);

    // 2. Subtle first-move drafting hint on fresh game
    if (this.phase === 'PLAYING' && !this.hasDrawnAnyRoad) {
      this.renderStarterGuide(ctx);
    }

    // 3. Arterial roads & bridges
    this.renderRoads(ctx);

    // 4. Hover drafting cursor
    if (this.phase === 'PLAYING' && this.hoverCell) {
      this.renderHoverCursor(ctx, this.hoverCell);
    }

    // 5. Ripple feedback rings (underneath vehicles/nodes)
    this.renderRipples(ctx);

    // 6. Commuter vehicles (lane-separated!)
    this.renderVehicles(ctx);

    // 7. Origins & Destination Hubs
    this.renderNodes(ctx);

    // 8. Burst particles & floating +1 pops
    this.renderBurstsAndPops(ctx);

    ctx.restore();
  }

  private renderRiverCurrents(ctx: CanvasRenderingContext2D) {
    const mapW = GRID_COLS * this.cellSize;
    const mapH = GRID_ROWS * this.cellSize;
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, mapW, mapH);
    ctx.clip();

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.34)';
    ctx.lineWidth = Math.max(1.2, this.cellSize * 0.045);
    ctx.lineCap = 'round';
    ctx.setLineDash([this.cellSize * 0.7, this.cellSize * 1.4]);
    ctx.lineDashOffset = -this.animTime * this.cellSize * 0.45;

    for (const r of this.blueprint.rivers) {
      ctx.beginPath();
      this.traceSmoothCurve(ctx, r.points);
      ctx.stroke();
    }
    ctx.setLineDash([]);
    ctx.restore();
  }

  private renderStarterGuide(ctx: CanvasRenderingContext2D) {
    const hub = this.nodes.find((n) => n.kind === 'hub' && n.color === 'crimson');
    const origin = this.nodes.find((n) => n.kind === 'origin' && n.color === 'crimson');
    if (!hub || !origin) return;

    ctx.save();
    ctx.strokeStyle = 'rgba(201, 58, 50, 0.45)';
    ctx.lineWidth = Math.max(2, this.cellSize * 0.08);
    ctx.setLineDash([this.cellSize * 0.22, this.cellSize * 0.2]);
    ctx.lineDashOffset = -this.animTime * this.cellSize * 0.8;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo((origin.x + 0.5) * this.cellSize, (origin.y + 0.5) * this.cellSize);
    ctx.lineTo((hub.x + 0.5) * this.cellSize, (origin.y + 0.5) * this.cellSize);
    ctx.lineTo((hub.x + 0.5) * this.cellSize, (hub.y + 0.5) * this.cellSize);
    ctx.stroke();
    ctx.restore();
  }

  private renderRoads(ctx: CanvasRenderingContext2D) {
    const cs = this.cellSize;
    const roadW = Math.max(10, cs * 0.56);
    const curbW = roadW + Math.max(3, cs * 0.12);

    const drawSegments = (strokeStyle: string, width: number, bridgeOnly = false, expressOnly = false) => {
      ctx.strokeStyle = strokeStyle;
      ctx.lineWidth = width;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();

      for (let y = 0; y < GRID_ROWS; y++) {
        for (let x = 0; x < GRID_COLS; x++) {
          const cell = this.grid[y][x];
          if (!cell.hasRoad) continue;
          if (bridgeOnly && !cell.isBridge) continue;
          if (expressOnly && !cell.isExpress) continue;

          const cx = (x + 0.5) * cs;
          const cy = (y + 0.5) * cs;

          let connected = false;
          for (const [dx, dy] of [
            [1, 0],
            [0, 1],
          ]) {
            const nx = x + dx;
            const ny = y + dy;
            if (nx < GRID_COLS && ny < GRID_ROWS && this.grid[ny][nx].hasRoad) {
              if (expressOnly && !this.grid[ny][nx].isExpress && !cell.isExpress) continue;
              ctx.moveTo(cx, cy);
              ctx.lineTo((nx + 0.5) * cs, (ny + 0.5) * cs);
              connected = true;
            }
          }
          if (!connected && !cell.nodeId) {
            ctx.moveTo(cx, cy);
            ctx.lineTo(cx + 0.01, cy);
          }
        }
      }
      ctx.stroke();
    };

    // Curb / soft drafting shadow
    drawSegments('rgba(27, 32, 40, 0.16)', curbW + 2);
    // Crisp asphalt outline
    drawSegments('#2E3540', curbW);
    // Asphalt surface
    drawSegments('#464F5C', roadW);

    // Bridge side railings & warm timber/steel sheen
    drawSegments('#C9A86A', roadW * 1.18, true);
    drawSegments('#4D5663', roadW * 0.92, true);

    // Express artery golden centerline highlight
    ctx.save();
    ctx.setLineDash([cs * 0.18, cs * 0.16]);
    ctx.lineDashOffset = -this.animTime * cs * 0.9;
    drawSegments('#F0B85A', Math.max(2, cs * 0.095), false, true);
    ctx.restore();

    // Regular road faint centerline dashes
    ctx.save();
    ctx.setLineDash([cs * 0.14, cs * 0.18]);
    ctx.strokeStyle = 'rgba(242, 239, 233, 0.42)';
    ctx.lineWidth = Math.max(1.2, cs * 0.045);
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (let y = 0; y < GRID_ROWS; y++) {
      for (let x = 0; x < GRID_COLS; x++) {
        const cell = this.grid[y][x];
        if (!cell.hasRoad || cell.isExpress) continue;
        const cx = (x + 0.5) * cs;
        const cy = (y + 0.5) * cs;
        for (const [dx, dy] of [
          [1, 0],
          [0, 1],
        ]) {
          const nx = x + dx;
          const ny = y + dy;
          if (nx < GRID_COLS && ny < GRID_ROWS && this.grid[ny][nx].hasRoad && !this.grid[ny][nx].isExpress) {
            ctx.moveTo(cx, cy);
            ctx.lineTo((nx + 0.5) * cs, (ny + 0.5) * cs);
          }
        }
      }
    }
    ctx.stroke();
    ctx.restore();
  }

  private renderHoverCursor(ctx: CanvasRenderingContext2D, pt: GridPoint) {
    const cs = this.cellSize;
    const x = pt.x * cs;
    const y = pt.y * cs;
    const cell = this.grid[pt.y][pt.x];

    let color = 'rgba(27, 32, 40, 0.45)';
    if (this.tool === 'DRAW') {
      if (cell.terrain === 'water' && !cell.hasRoad) {
        color = this.bridgesLeft > 0 ? 'rgba(201, 168, 106, 0.85)' : 'rgba(201, 58, 50, 0.85)';
      } else {
        color = this.roadsLeft > 0 ? 'rgba(27, 32, 40, 0.65)' : 'rgba(201, 58, 50, 0.85)';
      }
    } else if (this.tool === 'ERASE') {
      color = 'rgba(201, 58, 50, 0.85)';
    } else if (this.tool === 'EXPRESS') {
      color = this.expressLeft > 0 ? 'rgba(207, 132, 22, 0.9)' : 'rgba(201, 58, 50, 0.85)';
    }

    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.fillStyle = color.replace(/[\d.]+\)$/, '0.14)');
    ctx.beginPath();
    ctx.roundRect(x + 2, y + 2, cs - 4, cs - 4, 4);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  private renderVehicles(ctx: CanvasRenderingContext2D) {
    const cs = this.cellSize;
    const laneOffset = cs * 0.135;

    for (const v of this.vehicles) {
      const theme = LINE_THEMES[v.color];
      const nx = -Math.sin(v.angle);
      const ny = Math.cos(v.angle);
      const px = v.x * cs + nx * laneOffset;
      const py = v.y * cs + ny * laneOffset;
      const bob = 1 + Math.sin(v.bobPhase) * 0.04;

      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(v.angle);
      ctx.scale(bob, bob);

      const len = cs * 0.34;
      const wid = cs * 0.21;

      // Ground shadow
      ctx.fillStyle = 'rgba(18, 22, 28, 0.28)';
      ctx.beginPath();
      ctx.roundRect(-len / 2 + 1, -wid / 2 + 1.5, len, wid, wid * 0.42);
      ctx.fill();

      // Chassis
      ctx.fillStyle = v.onExpress ? '#FAF6EE' : '#FFFFFF';
      ctx.strokeStyle = theme.darkHex;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect(-len / 2, -wid / 2, len, wid, wid * 0.42);
      ctx.fill();
      ctx.stroke();

      // Colored roof capsule
      ctx.fillStyle = theme.hex;
      ctx.beginPath();
      ctx.roundRect(-len * 0.28, -wid * 0.32, len * 0.52, wid * 0.64, wid * 0.25);
      ctx.fill();

      // Tiny windshield accent pointing forward
      ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
      ctx.fillRect(len * 0.18, -wid * 0.22, len * 0.1, wid * 0.44);

      ctx.restore();
    }
  }

  private renderNodes(ctx: CanvasRenderingContext2D) {
    const cs = this.cellSize;

    for (const node of this.nodes) {
      const theme = LINE_THEMES[node.color];
      const cx = (node.x + 0.5) * cs;
      const cy = (node.y + 0.5) * cs;
      const easeAppear = 1 - Math.pow(1 - node.appear, 3);
      const pulseScale = 1 + node.pulse * 0.14;
      const tremble =
        node.overload > 0.2
          ? Math.sin(this.animTime * (14 + node.overload * 18)) * (node.overload * 2.2)
          : 0;

      ctx.save();
      ctx.translate(cx + tremble, cy);
      ctx.scale(easeAppear * pulseScale, easeAppear * pulseScale);

      if (node.kind === 'hub') {
        const radius = cs * 0.44;

        // Overload danger ring
        if (node.overload > 0.01) {
          ctx.beginPath();
          ctx.arc(0, 0, radius + cs * 0.19, 0, Math.PI * 2);
          ctx.strokeStyle = 'rgba(201, 58, 50, 0.22)';
          ctx.lineWidth = Math.max(4, cs * 0.11);
          ctx.stroke();

          ctx.beginPath();
          ctx.arc(0, 0, radius + cs * 0.19, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * node.overload);
          ctx.strokeStyle = '#C93A32';
          ctx.lineWidth = Math.max(4, cs * 0.11);
          ctx.lineCap = 'round';
          ctx.stroke();
        }

        // Architectural hub shadow
        ctx.fillStyle = 'rgba(27, 32, 40, 0.2)';
        ctx.beginPath();
        ctx.arc(0, 2.5, radius, 0, Math.PI * 2);
        ctx.fill();

        // Crisp outer rim
        ctx.fillStyle = '#FFFFFF';
        ctx.strokeStyle = theme.hex;
        ctx.lineWidth = Math.max(2.6, cs * 0.08);
        ctx.beginPath();
        ctx.arc(0, 0, radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Inner geometric accessible symbol
        this.drawSymbol(ctx, theme.shape, 0, 0, radius * 0.56, theme.hex);

        // Waiting demand pips orbiting bottom/top neatly
        const maxVisiblePips = Math.min(node.demand, 8);
        for (let p = 0; p < maxVisiblePips; p++) {
          const angle = -Math.PI * 0.78 + (p / Math.max(1, 7)) * (Math.PI * 1.56) - Math.PI * 0.5;
          const dist = radius + cs * 0.13;
          const px = Math.cos(angle) * dist;
          const py = Math.sin(angle) * dist;
          ctx.fillStyle = node.demand > node.capacity ? '#C93A32' : theme.darkHex;
          ctx.strokeStyle = '#FFFFFF';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.arc(px, py, Math.max(3, cs * 0.085), 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }

        // Explicit numeric count when crowded (>= 4) for non-hue clarity
        if (node.demand >= 4) {
          ctx.font = `600 ${Math.max(10, Math.floor(cs * 0.28))}px "IBM Plex Mono", monospace`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillStyle = '#FFFFFF';
          ctx.fillText(String(node.demand), 0, 0.5);
        }
      } else {
        // Origin station (smaller crisp architectural rounded square)
        const size = cs * 0.68;
        ctx.fillStyle = 'rgba(27, 32, 40, 0.18)';
        ctx.beginPath();
        ctx.roundRect(-size / 2, -size / 2 + 2, size, size, size * 0.28);
        ctx.fill();

        ctx.fillStyle = theme.hex;
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(-size / 2, -size / 2, size, size, size * 0.28);
        ctx.fill();
        ctx.stroke();

        // White inner symbol
        this.drawSymbol(ctx, theme.shape, 0, 0, size * 0.28, '#FFFFFF');

        // Ready vehicle indicator dots underneath
        for (let r = 0; r < node.maxVehicles; r++) {
          const dotX = (r - 0.5) * (cs * 0.22);
          const dotY = size / 2 + cs * 0.1;
          ctx.fillStyle = r < node.readyVehicles ? theme.darkHex : 'rgba(27, 32, 40, 0.18)';
          ctx.beginPath();
          ctx.arc(dotX, dotY, Math.max(2, cs * 0.055), 0, Math.PI * 2);
          ctx.fill();
        }
      }

      ctx.restore();
    }
  }

  private drawSymbol(ctx: CanvasRenderingContext2D, shape: SymbolShape, x: number, y: number, r: number, color: string) {
    ctx.fillStyle = color;
    ctx.beginPath();
    if (shape === 'circle') {
      ctx.arc(x, y, r, 0, Math.PI * 2);
    } else if (shape === 'square') {
      ctx.roundRect(x - r * 0.85, y - r * 0.85, r * 1.7, r * 1.7, r * 0.22);
    } else if (shape === 'triangle') {
      ctx.moveTo(x, y - r * 1.05);
      ctx.lineTo(x + r * 0.98, y + r * 0.82);
      ctx.lineTo(x - r * 0.98, y + r * 0.82);
      ctx.closePath();
    } else {
      ctx.moveTo(x, y - r * 1.08);
      ctx.lineTo(x + r * 1.02, y);
      ctx.lineTo(x, y + r * 1.08);
      ctx.lineTo(x - r * 1.02, y);
      ctx.closePath();
    }
    ctx.fill();
  }

  private renderRipples(ctx: CanvasRenderingContext2D) {
    const cs = this.cellSize;
    for (const r of this.ripples) {
      ctx.save();
      ctx.globalAlpha = r.alpha;
      ctx.strokeStyle = r.color;
      ctx.lineWidth = r.lineWidth;
      ctx.beginPath();
      ctx.arc(r.x * cs, r.y * cs, r.radius * cs, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  private renderBurstsAndPops(ctx: CanvasRenderingContext2D) {
    const cs = this.cellSize;
    for (const p of this.bursts) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x * cs, p.y * cs, p.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `600 ${Math.max(11, Math.floor(cs * 0.3))}px "IBM Plex Mono", monospace`;
    for (const f of this.pops) {
      const a = Math.max(0, f.life / f.maxLife);
      ctx.save();
      ctx.globalAlpha = a;
      ctx.fillStyle = '#FFFFFF';
      ctx.lineWidth = 3;
      ctx.strokeStyle = 'rgba(242, 239, 233, 0.92)';
      ctx.strokeText(f.text, f.x * cs, f.y * cs);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x * cs, f.y * cs);
      ctx.restore();
    }
  }
}
