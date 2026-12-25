import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { asteriaAudio } from './audio';
import {
  BASE_CLASSES,
  BaseClassId,
  buildSkillsForClass,
  CLASS_STYLES,
  CLASS_WEAPONS,
  ClassId,
  DEFAULT_CLASS_OFFHAND,
  DEFAULT_GEAR,
  GearState,
  getBaseClassFor,
  getVisualThemeForBranch,
  RaceId,
  RACES,
  SHIELD_CLASSES,
  SkillDef,
  TWO_HANDED,
  WEAPON_ASPD,
} from './data';
import {
  aggregateStats,
  ArmorAccessorySlot,
  createStarterInventory,
  createStarterSupplies,
  ITEM_MAP,
  OwnedItem,
  RARITY_META,
  rollLootItem,
  rollSingleQuestItem,
  StatBlock,
  SUPPLY_MAP,
  SupplyId,
} from './items';
import {
  applyClassPose,
  createBeastModel,
  createRiggedRaceCharacter,
  disposeObject,
  dressCharacter,
  RiggedCharacter,
} from './models';
import {
  getSkillMeta,
  STARTER_QUESTS,
  xpNeededForLevel,
} from './progression';
import {
  buildBalancedSkills6,
  computeTalentBonuses,
  getTalentTreeForClass,
  RACE_TRAITS,
  RichSkillDef,
} from './talents';
import { RemotePlayer } from './multiplayer';
import {
  ANDROID_LOW_PRESET,
  AsteriaSaveBundle,
  AsteriaSettings,
  DEFAULT_ASTERIA_SETTINGS,
  HeroProfileSave,
  loadAsteriaBundle,
  SavedQuestProgress,
  writeAsteriaBundle,
} from './save';
import {
  WORLD_ZONES,
  ZONE_TIER_META,
  ZoneClusterDef,
  ZoneGateDef,
  ZoneId,
  ZoneNpcDef,
  ZoneSafetyTier,
} from './worldZones';

export interface EnemyHud {
  name: string;
  lv: number;
  hp: number;
  maxHp: number;
  isElite: boolean;
  isBoss: boolean;
}

export interface EnemyMapMarker {
  x: number;
  z: number;
  isBoss: boolean;
  isElite: boolean;
  alive: boolean;
}

export interface ZoneTransitionState {
  active: boolean;
  toZoneId: ZoneId;
  toZoneName: string;
  toTier: ZoneSafetyTier;
  toLevelRange: string;
  progress: number;
}

export interface HeroSummary {
  id: string;
  name: string;
  race: RaceId;
  baseClass: BaseClassId;
  cls: ClassId;
  specialized: boolean;
  level: number;
  zoneId: ZoneId;
  gold: number;
  defeatedCount: number;
  bagsCollected: number;
}

export interface LootBagHud {
  id: string;
  gold: number;
  itemName?: string;
  rarityColor: string;
}

export interface AsteriaSnapshot {
  mode: 'TITLE' | 'PLAYING';
  heroId: string;
  heroName: string;
  heroes: HeroSummary[];
  race: RaceId;
  baseClass: BaseClassId;
  cls: ClassId;
  specialized: boolean;
  pendingSpecialization: boolean;
  branch: number;
  gear: GearState;
  zoneId: ZoneId;
  zone: string;
  zoneTier: ZoneSafetyTier;
  zoneLevelRange: string;
  zoneHalfSize: number;
  heroX: number;
  heroZ: number;
  heroYaw: number;
  hp: number;
  maxHp: number;
  mana: number;
  maxMana: number;
  level: number;
  xp: number;
  xpNeeded: number;
  gold: number;
  skillPoints: number;
  stats: StatBlock;
  inventory: OwnedItem[];
  storage: OwnedItem[];
  equippedItems: Partial<Record<ArmorAccessorySlot, OwnedItem>>;
  supplies: Partial<Record<SupplyId, number>>;
  minDurabilityPct: number;
  reputation: Record<string, number>;
  questState: Record<string, SavedQuestProgress>;
  discoveredZones: ZoneId[];
  openedChests: string[];
  bossDefeatedNames: string[];
  gates: ZoneGateDef[];
  npcs: ZoneNpcDef[];
  nearbyNpc: ZoneNpcDef | null;
  nearbyGate: ZoneGateDef | null;
  nearbyChest: boolean;
  nearbyBag: LootBagHud | null;
  lootBagCount: number;
  bagsCollected: number;
  transition: ZoneTransitionState | null;
  castingLabel: string | null;
  castProgress: number;
  message: string;
  skills: RichSkillDef[];
  cooldowns: number[];
  racialCooldown: number;
  hearthCooldown: number;
  lockedBranch: number | null;
  talentRanks: Record<string, number>;
  inCombat: boolean;
  target: EnemyHud | null;
  enemies: EnemyMapMarker[];
  fps: number;
  muted: boolean;
  settings: AsteriaSettings;
  defeatedCount: number;
  lastSavedAt: number;
}

interface EnemyEntity {
  id: string;
  name: string;
  lv: number;
  cls: ClassId;
  hp: number;
  max: number;
  act: string;
  t: number;
  beast: boolean;
  isBoss: boolean;
  isElite: boolean;
  isWandering: boolean;
  homeX: number;
  homeZ: number;
  patrolRadius: number;
  patrolAngle: number;
  nextAttackAt: number;
  xp: number;
  goldMin: number;
  goldMax: number;
  dropChance: number;
  mesh: THREE.Object3D;
}

interface LootBagEntity {
  id: string;
  x: number;
  z: number;
  vx: number;
  vz: number;
  vy: number;
  y: number;
  gold: number;
  item: OwnedItem | null;
  rarityColor: string;
  createdAt: number;
  group: THREE.Group;
  ring: THREE.Mesh;
}

interface GateEntity {
  def: ZoneGateDef;
  ring: THREE.Mesh;
}

interface NpcEntity {
  def: ZoneNpcDef;
  mesh: RiggedCharacter;
  marker: THREE.Mesh;
}

interface DamagePop {
  sprite: THREE.Sprite;
  created: number;
}

interface ActiveFx {
  group: THREE.Group;
  created: number;
  duration: number;
  kind: 'ring' | 'pillar' | 'ice' | 'fire';
}

interface DotEffect {
  enemy: EnemyEntity;
  ticks: number;
  next: number;
  dmg: number;
}

interface ActiveCast {
  skillIndex: number;
  skill: RichSkillDef;
  startedAt: number;
  duration: number;
  usableInMovement: boolean;
  interruptible: boolean;
}

// Orientación isométrica FIJA — el terreno jamás gira.
const FIXED_ISO_YAW = Math.PI / 4;

const DUR_MAP: Record<string, number> = {
  attack: 0.65,
  slash: 0.55,
  whirl: 0.78,
  slam: 0.68,
  leap: 0.72,
  dash: 0.5,
  shoot: 0.55,
  cast_nova: 0.85,
  cast_beam: 0.74,
  heal_aura: 0.88,
  shield_wall: 0.58,
  roar: 0.7,
  special: 1.15,
  defend: 1.0,
  ultimate: 2.0,
  victory: 2.0,
  hit: 0.5,
  defeat: 2.5,
};

function detectSoftwareGl(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

function makeOct(r: number): [number, number][] {
  return Array.from({ length: 8 }, (_, i) => {
    const a = (i + 0.5) * (Math.PI / 4);
    return [Math.cos(a) * r, Math.sin(a) * r];
  });
}

function makeLabelSprite(text: string, borderCol: string, sub?: string): THREE.Sprite {
  const c = document.createElement('canvas');
  c.width = 340;
  c.height = sub ? 96 : 64;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = 'rgba(11, 20, 34, 0.9)';
  ctx.strokeStyle = borderCol;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(8, 8, c.width - 16, c.height - 16, 12);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#F7E9C8';
  ctx.font = 'bold 25px "DM Sans", sans-serif';
  ctx.fillText(text, c.width / 2, sub ? 44 : 42);
  if (sub) {
    ctx.fillStyle = borderCol;
    ctx.font = 'bold 19px "IBM Plex Mono", monospace';
    ctx.fillText(sub, c.width / 2, 74);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true });
  const sp = new THREE.Sprite(mat);
  sp.scale.set(4.3, sub ? 1.24 : 0.82, 1);
  return sp;
}

function makeDefaultHero(name: string, race: RaceId, baseClass: BaseClassId, id?: string): HeroProfileSave {
  const starter = createStarterInventory();
  const quests: Record<string, SavedQuestProgress> = {};
  STARTER_QUESTS.forEach((q) => {
    quests[q.id] = { accepted: false, progress: 0, claimed: false };
  });
  const capZone = RACES[race].capitalZoneId;
  return {
    id: id ?? `hero_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    name: name.trim() || 'Héroe de Asteria',
    race,
    baseClass,
    cls: BASE_CLASSES[baseClass].defaultClass,
    specialized: false,
    lockedBranch: null,
    talentRanks: {},
    branch: 0,
    gearStore: {},
    zoneId: capZone,
    heroX: 0,
    heroZ: 6,
    level: 1,
    xp: 0,
    gold: 120,
    skillPoints: 1,
    defeatedCount: 0,
    bagsCollected: 0,
    bossDefeatedNames: [],
    openedChests: [],
    discoveredZones: [capZone],
    reputation: { alianza_alba: 50, pacto_ceniza: 0, circulo_velo: 0, forja_juramento: 0 },
    questState: quests,
    inventory: starter.inventory,
    storage: [],
    equippedItems: starter.equipped,
    supplies: createStarterSupplies(),
    createdAt: Date.now(),
  };
}

// Bolsita de dinero 3D al estilo N64 / Zelda / Warcraft 3
function buildMoneyBagMesh(rarityColor: string): { group: THREE.Group; ring: THREE.Mesh } {
  const group = new THREE.Group();
  const sackMat = new THREE.MeshStandardMaterial({
    color: '#A67538',
    roughness: 0.82,
    metalness: 0.05,
    flatShading: true,
  });
  const cordMat = new THREE.MeshStandardMaterial({
    color: '#F5D062',
    roughness: 0.35,
    metalness: 0.72,
    flatShading: true,
  });

  // Cuerpo abombado de la bolsa
  const belly = new THREE.Mesh(new THREE.DodecahedronGeometry(0.36, 0), sackMat);
  belly.position.y = 0.32;
  belly.scale.set(1, 0.92, 1);
  belly.castShadow = true;

  // Nudo superior
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.17, 0.16, 6), sackMat);
  neck.position.y = 0.62;
  const cord = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.035, 5, 10), cordMat);
  cord.rotation.x = Math.PI / 2;
  cord.position.y = 0.6;
  const frill = new THREE.Mesh(new THREE.ConeGeometry(0.19, 0.2, 6), sackMat);
  frill.rotation.x = Math.PI;
  frill.position.y = 0.74;

  // Moneda dorada asomando
  const coin = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.03, 8), cordMat);
  coin.rotation.z = 0.4;
  coin.position.set(0.24, 0.22, 0.24);

  // Aro de rareza luminoso en el suelo
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.4, 0.56, 16),
    new THREE.MeshBasicMaterial({ color: rarityColor, transparent: true, opacity: 0.88, side: THREE.DoubleSide })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.05;

  group.add(belly, neck, cord, frill, coin, ring);
  return { group, ring };
}

export class AsteriaEngine {
  private container: HTMLElement;
  private onSnapshot: (snap: AsteriaSnapshot) => void;
  private isSoftwareGl: boolean;

  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private cam: THREE.OrthographicCamera;
  private sunLight: THREE.DirectionalLight;
  private mapCanvas: HTMLCanvasElement;
  private groundTex: THREE.CanvasTexture | null = null;
  private zoneGroup: THREE.Group | null = null;

  private hero!: RiggedCharacter;
  private heroPos = new THREE.Vector3(0, 0, 6);
  private heroYaw = FIXED_ISO_YAW;
  private titleHeroSpin = FIXED_ISO_YAW;
  private heroShadow!: THREE.Mesh;

  private mode: 'TITLE' | 'PLAYING' = 'TITLE';
  private heroes: HeroProfileSave[] = [];
  private activeHeroId = '';
  private heroName = 'Paladín';
  private race: RaceId = 'human';
  private baseClass: BaseClassId = 'guerrero';
  private cls: ClassId = 'Paladín';
  private specialized = false;
  private lockedBranch: number | null = null;
  private talentRanks: Record<string, number> = {};
  private branch = 0;
  private racialReadyAt = 0;
  private hearthReadyAt = 0;
  private gearStore: Record<string, GearState> = {};

  private zoneId: ZoneId = 'valdoria_pueblo';
  private discoveredZones: ZoneId[] = ['valdoria_pueblo'];
  private openedChests: string[] = [];
  private bossDefeatedNames: string[] = [];
  private reputation: Record<string, number> = {
    alianza_alba: 50,
    pacto_ceniza: 0,
    circulo_velo: 0,
    forja_juramento: 0,
  };
  private questState: Record<string, SavedQuestProgress> = {};

  private level = 1;
  private xp = 0;
  private gold = 120;
  private skillPoints = 1;
  private inventory: OwnedItem[] = [];
  private storage: OwnedItem[] = [];
  private equippedItems: Partial<Record<ArmorAccessorySlot, OwnedItem>> = {};
  private supplies: Partial<Record<SupplyId, number>> = createStarterSupplies();
  private stats!: StatBlock;
  private bagsCollected = 0;
  private lastSavedAt = Date.now();

  private hp = 350;
  private maxHp = 350;
  private mana = 240;
  private maxMana = 240;
  private defeatedCount = 0;

  private skills: RichSkillDef[] = [];
  private skillReadyAt: number[] = [];
  private dots: DotEffect[] = [];
  private activeFx: ActiveFx[] = [];
  private hazardRings: {
    x: number;
    z: number;
    radius: number;
    createdAt: number;
    triggerAt: number;
    dmg: number;
    mesh: THREE.Mesh;
  }[] = [];
  private nextBossHazardAt = 0;
  private pops: DamagePop[] = [];
  private activeCast: ActiveCast | null = null;

  private enemies: EnemyEntity[] = [];
  private lootBags: LootBagEntity[] = [];
  private gates: GateEntity[] = [];
  private npcs: NpcEntity[] = [];
  private chestMesh: THREE.Group | null = null;
  private solids: [number, number, number][] = [];
  private flames: THREE.Mesh[] = [];
  private nameplates: THREE.Sprite[] = [];
  private targetMark!: THREE.Mesh;
  private remoteMeshes = new Map<string, { mesh: RiggedCharacter; label: THREE.Sprite }>();
  private onBossDmgCb: ((dmg: number) => void) | null = null;

  private gateCooldownUntil = 0;
  private transition: {
    toZoneId: ZoneId;
    toGateId: string;
    startedAt: number;
    duration: number;
    swapped: boolean;
  } | null = null;

  private action = 'idle';
  private startedAt = 0;
  private combo = 2;
  private target: EnemyEntity | null = null;
  private nextHitAt = 0;
  private hasteUntil = 0;
  private shieldUntil = 0;
  private interruptImmuneUntil = 0;
  private furyDmgUntil = 0;
  private slowResistUntil = 0;
  private evadeUntil = 0;
  private stoneWallUntil = 0;
  private message = 'Bienvenido a Asteria · Cruza compuertas para explorar';

  private readonly camYaw = FIXED_ISO_YAW;
  private zoomGoal = 4.2;
  private zoom = 4.2;

  private moveVec = { x: 0, y: 0 };
  private keys: Record<string, boolean> = {};

  private settings: AsteriaSettings = DEFAULT_ASTERIA_SETTINGS();

  private now = 0;
  private lastMs = 0;
  private frameId = 0;
  private isTimerId = false;
  private disposed = false;
  private frameCount = 0;
  private lastFpsSample = 0;
  private lastFpsFrames = 0;
  private fps = 60;
  private snapAccum = 0;
  private saveAccum = 0;

  private cleanupFns: (() => void)[] = [];

  constructor(container: HTMLElement, onSnapshot: (snap: AsteriaSnapshot) => void) {
    this.container = container;
    this.onSnapshot = onSnapshot;
    this.isSoftwareGl = detectSoftwareGl();

    this.loadSavedBundle();
    this.recomputeStats(true);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl && !!this.settings.shadows;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(WORLD_ZONES[this.zoneId].bgColor);
    // Niebla atmosférica clásica Nintendo 64 / Zelda: Ocarina of Time
    this.scene.fog = new THREE.Fog(WORLD_ZONES[this.zoneId].bgColor, 26, this.settings.view);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 220);
    this.resizeCamera();

    const hemi = new THREE.HemisphereLight(0xeef6ff, 0x4b5c42, 1.55);
    this.scene.add(hemi);
    this.sunLight = new THREE.DirectionalLight(0xffe9bc, 1.9);
    this.sunLight.position.set(18, 30, 14);
    this.sunLight.castShadow = !this.isSoftwareGl && !!this.settings.shadows;
    this.sunLight.shadow.mapSize.set(1024, 1024);
    this.sunLight.shadow.camera.near = 2;
    this.sunLight.shadow.camera.far = 100;
    this.sunLight.shadow.camera.left = -36;
    this.sunLight.shadow.camera.right = 36;
    this.sunLight.shadow.camera.top = 36;
    this.sunLight.shadow.camera.bottom = -36;
    this.sunLight.shadow.bias = -0.0005;
    this.sunLight.shadow.normalBias = 0.02;
    this.scene.add(this.sunLight);

    const rim = new THREE.DirectionalLight(0x8bbbf2, 0.65);
    rim.position.set(-14, 10, -18);
    this.scene.add(rim);

    this.mapCanvas = document.createElement('canvas');
    this.mapCanvas.width = this.mapCanvas.height = 512;

    const shadowGeo = new THREE.CircleGeometry(0.68, 12);
    shadowGeo.rotateX(-Math.PI / 2);
    this.heroShadow = new THREE.Mesh(
      shadowGeo,
      new THREE.MeshBasicMaterial({ color: 0x0c0a08, transparent: true, opacity: 0.42, depthWrite: false })
    );
    this.scene.add(this.heroShadow);

    this.targetMark = new THREE.Mesh(
      new THREE.RingGeometry(0.75, 0.94, 16),
      new THREE.MeshBasicMaterial({ color: '#E63B30', transparent: true, opacity: 0.9, side: THREE.DoubleSide })
    );
    this.targetMark.rotation.x = -Math.PI / 2;
    this.targetMark.visible = false;
    this.scene.add(this.targetMark);

    this.reloadSkills();
    this.buildZoneScene(this.zoneId);
    this.spawnHero();
    this.applyGraphicsSettings();

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.cam);
    }

    this.bindEvents();
    this.emitSnapshot();
    this.lastMs = performance.now();
    this.scheduleNextFrame();
  }

  private loadSavedBundle() {
    const bundle = loadAsteriaBundle();
    if (bundle) {
      const defaultSettings = DEFAULT_ASTERIA_SETTINGS();
      this.settings = {
        ...defaultSettings,
        ...bundle.settings,
        hudLayout: {
          ...defaultSettings.hudLayout,
          ...bundle.settings?.hudLayout,
        },
      };
      this.heroes = bundle.heroes;
      const active = this.heroes.find((h) => h.id === bundle.activeHeroId) ?? this.heroes[0];
      this.applyHeroProfile(active);
    } else {
      const defHero = makeDefaultHero('Alba', 'human', 'guerrero', 'hero_default_1');
      defHero.cls = 'Paladín';
      this.heroes = [defHero];
      this.applyHeroProfile(defHero);
    }
    this.zoom = this.zoomGoal = this.settings.zoom || 4.2;
  }

  private applyHeroProfile(h: HeroProfileSave) {
    this.activeHeroId = h.id;
    this.heroName = h.name;
    this.race = h.race;
    this.baseClass = h.baseClass ?? getBaseClassFor(h.cls);
    this.cls = h.cls;
    this.specialized = !!h.specialized;
    this.lockedBranch = typeof h.lockedBranch === 'number' ? h.lockedBranch : null;
    this.talentRanks = h.talentRanks ? { ...h.talentRanks } : {};
    this.branch = h.branch ?? 0;
    this.gearStore = h.gearStore ?? {};
    this.zoneId = WORLD_ZONES[h.zoneId] ? h.zoneId : RACES[this.race].capitalZoneId;
    const lim = WORLD_ZONES[this.zoneId].halfSize - 3;
    this.heroPos.set(Math.max(-lim, Math.min(lim, h.heroX ?? 0)), 0, Math.max(-lim, Math.min(lim, h.heroZ ?? 6)));
    this.level = Math.max(1, Math.min(80, h.level ?? 1));
    this.xp = Math.max(0, h.xp ?? 0);
    this.gold = Math.max(0, h.gold ?? 120);
    this.skillPoints = Math.max(0, h.skillPoints ?? 1);
    this.defeatedCount = h.defeatedCount ?? 0;
    this.bagsCollected = h.bagsCollected ?? 0;
    this.bossDefeatedNames = Array.isArray(h.bossDefeatedNames) ? [...h.bossDefeatedNames] : [];
    this.openedChests = Array.isArray(h.openedChests) ? [...h.openedChests] : [];
    this.discoveredZones = Array.isArray(h.discoveredZones) && h.discoveredZones.length > 0 ? [...h.discoveredZones] : [this.zoneId];
    this.reputation = { alianza_alba: 50, pacto_ceniza: 0, circulo_velo: 0, forja_juramento: 0, ...(h.reputation ?? {}) };
    this.questState = {};
    STARTER_QUESTS.forEach((q) => {
      const saved = h.questState?.[q.id];
      this.questState[q.id] = saved
        ? {
            accepted: saved.accepted ?? (saved.progress > 0 || saved.claimed),
            progress: saved.progress ?? 0,
            claimed: !!saved.claimed,
          }
        : { accepted: false, progress: 0, claimed: false };
    });
    this.inventory = Array.isArray(h.inventory) ? [...h.inventory] : [];
    this.storage = Array.isArray(h.storage) ? [...h.storage] : [];
    this.equippedItems = h.equippedItems ? { ...h.equippedItems } : {};
    this.supplies = h.supplies ? { ...h.supplies } : createStarterSupplies();
  }

  private snapshotActiveHeroToList() {
    const idx = this.heroes.findIndex((h) => h.id === this.activeHeroId);
    const updated: HeroProfileSave = {
      id: this.activeHeroId,
      name: this.heroName,
      race: this.race,
      baseClass: this.baseClass,
      cls: this.cls,
      specialized: this.specialized,
      lockedBranch: this.lockedBranch,
      talentRanks: { ...this.talentRanks },
      branch: this.branch,
      gearStore: this.gearStore,
      zoneId: this.zoneId,
      heroX: this.heroPos.x,
      heroZ: this.heroPos.z,
      level: this.level,
      xp: this.xp,
      gold: this.gold,
      skillPoints: this.skillPoints,
      defeatedCount: this.defeatedCount,
      bagsCollected: this.bagsCollected,
      bossDefeatedNames: [...this.bossDefeatedNames],
      openedChests: [...this.openedChests],
      discoveredZones: [...this.discoveredZones],
      reputation: { ...this.reputation },
      questState: { ...this.questState },
      inventory: [...this.inventory],
      storage: [...this.storage],
      equippedItems: { ...this.equippedItems },
      supplies: { ...this.supplies },
      createdAt: idx >= 0 ? this.heroes[idx].createdAt : Date.now(),
    };
    if (idx >= 0) this.heroes[idx] = updated;
    else this.heroes.push(updated);
  }

  saveState(silent = false) {
    this.snapshotActiveHeroToList();
    const bundle: AsteriaSaveBundle = {
      version: 5,
      activeHeroId: this.activeHeroId,
      heroes: this.heroes,
      settings: this.settings,
    };
    const ok = writeAsteriaBundle(bundle);
    if (ok) this.lastSavedAt = Date.now();
    if (!silent) {
      this.message = ok ? 'Guardado automático y manual completado' : 'No se pudo guardar localmente';
      this.emitSnapshot();
    }
  }

  getActiveHeroProfile(): HeroProfileSave {
    this.snapshotActiveHeroToList();
    const found = this.heroes.find((h) => h.id === this.activeHeroId) ?? this.heroes[0];
    return JSON.parse(JSON.stringify(found)) as HeroProfileSave;
  }

  setWorldBossDamageCallback(cb: ((dmg: number) => void) | null) {
    this.onBossDmgCb = cb;
  }

  syncRemotePlayers(players: RemotePlayer[]) {
    const aliveIds = new Set<string>();
    for (const p of players) {
      if (p.zoneId !== this.zoneId) continue;
      aliveIds.add(p.clientId);
      let entry = this.remoteMeshes.get(p.clientId);
      if (!entry) {
        const race: RaceId = (['human', 'elf', 'orc', 'dwarf'].includes(p.race) ? p.race : 'human') as RaceId;
        const mesh = createRiggedRaceCharacter(race, '#5CAEFF');
        const label = makeLabelSprite(`${p.name} (Nv.${p.level})`, '#7DC4FF', p.cls);
        label.position.set(0, 2.55, 0);
        mesh.add(label);
        this.scene.add(mesh);
        entry = { mesh, label };
        this.remoteMeshes.set(p.clientId, entry);
      }
      entry.mesh.position.set(p.x, 0, p.z);
      entry.mesh.rotation.y = p.yaw;
      entry.label.visible = !!this.settings.showNameplates;
    }
    for (const [cid, entry] of this.remoteMeshes.entries()) {
      if (!aliveIds.has(cid)) {
        this.scene.remove(entry.mesh);
        disposeObject(entry.mesh);
        this.remoteMeshes.delete(cid);
      }
    }
  }

  // ---- Gestión de múltiples personajes en el Lobby estilo MLBB ----
  createHero(name: string, race: RaceId, baseClass: BaseClassId) {
    this.snapshotActiveHeroToList();
    const created = makeDefaultHero(name, race, baseClass);
    this.heroes.push(created);
    this.applyHeroProfile(created);
    this.recomputeStats(true);
    this.reloadSkills();
    this.buildZoneScene(this.zoneId);
    this.spawnHero();
    this.message = `${created.name} nació en ${RACES[race].capitalName}`;
    this.saveState(true);
    this.emitSnapshot();
  }

  switchHero(heroId: string) {
    if (heroId === this.activeHeroId) return;
    const found = this.heroes.find((h) => h.id === heroId);
    if (!found) return;
    this.snapshotActiveHeroToList();
    this.applyHeroProfile(found);
    this.recomputeStats(true);
    this.reloadSkills();
    this.buildZoneScene(this.zoneId);
    this.spawnHero();
    this.message = `Jugando como ${found.name} (${WORLD_ZONES[this.zoneId].shortName})`;
    this.saveState(true);
    this.emitSnapshot();
  }

  chooseSpecialization(cls: ClassId) {
    this.cls = cls;
    this.baseClass = getBaseClassFor(cls);
    this.specialized = true;
    this.branch = 0;
    this.reloadSkills();
    this.spawnHero();
    const theme = getVisualThemeForBranch(cls, 0);
    this.spawnFxAt(this.heroPos.x, this.heroPos.z, theme.glow, 'pillar');
    asteriaAudio.playTeleport();
    this.message = `¡Especialización elegida: ${cls}!`;
    this.saveState(true);
    this.emitSnapshot();
  }

  private recomputeStats(healFull = false) {
    const base = aggregateStats(this.level, this.equippedItems);
    const trait = RACE_TRAITS[this.race];
    const tal = computeTalentBonuses(this.cls, this.lockedBranch, this.talentRanks);

    base.fuerza = Math.round(base.fuerza * (1 + trait.strBonusPct / 100));
    base.inteligencia = Math.round(base.inteligencia * (1 + trait.intBonusPct / 100));
    base.agilidad = Math.round(base.agilidad * (1 + trait.agiBonusPct / 100));
    base.vitalidad = Math.round(base.vitalidad * (1 + trait.vitBonusPct / 100 + tal.hpPct / 100));
    base.defensa = Math.round(base.defensa * (1 + trait.defBonusPct / 100 + tal.defPct / 100));
    base.probCritico = Math.min(85, Math.round(base.probCritico + trait.critBonusPct + tal.crit));
    base.velocidadAtaque = Math.round(base.velocidadAtaque + tal.aspd);
    this.stats = base;

    const prevMaxHp = this.maxHp;
    this.maxHp = Math.round((180 + this.stats.vitalidad * 14) * (1 + tal.hpPct * 0.005));
    this.maxMana = 120 + this.stats.inteligencia * 9;
    if (healFull) {
      this.hp = this.maxHp;
      this.mana = this.maxMana;
    } else if (this.maxHp > prevMaxHp) {
      this.hp += this.maxHp - prevMaxHp;
    }
    this.hp = Math.min(this.hp, this.maxHp);
    this.mana = Math.min(this.mana, this.maxMana);
  }

  lockTalentBranch(branchIdx: 0 | 1 | 2) {
    if (!this.specialized) {
      this.message = 'Alcanza Nivel 30 y elige tu clase derivada primero';
      this.emitSnapshot();
      return;
    }
    if (this.lockedBranch !== null && this.lockedBranch !== branchIdx) {
      this.message = 'Ya tienes una rama bloqueada permanentemente';
      this.emitSnapshot();
      return;
    }
    this.lockedBranch = branchIdx;
    this.branch = branchIdx;
    const bDef = getTalentTreeForClass(this.cls)[branchIdx];
    this.message = `Rama elegida y bloqueada: ${bDef.name}`;
    this.spawnFxAt(this.heroPos.x, this.heroPos.z, bDef.accent, 'pillar');
    this.recomputeStats(false);
    this.saveState(true);
    this.emitSnapshot();
  }

  investTalentPoint(nodeId: string) {
    if (this.lockedBranch === null) {
      this.message = 'Primero elige y bloquea una de las 3 ramas';
      this.emitSnapshot();
      return;
    }
    if (this.skillPoints <= 0) {
      this.message = 'No tienes puntos de talento disponibles';
      this.emitSnapshot();
      return;
    }
    const branch = getTalentTreeForClass(this.cls)[this.lockedBranch];
    const node = branch?.nodes.find((n) => n.id === nodeId);
    if (!node) return;
    const cur = this.talentRanks[nodeId] ?? 0;
    if (cur >= node.maxRank) return;
    this.talentRanks[nodeId] = cur + 1;
    this.skillPoints--;
    this.recomputeStats(false);
    this.spawnFxAt(this.heroPos.x, this.heroPos.z, branch.accent, 'ring');
    this.message = `Talento mejorado: ${node.name} (${cur + 1}/${node.maxRank})`;
    this.saveState(true);
    this.emitSnapshot();
  }

  getGear(): GearState {
    const k = `${this.race}-${this.cls}`;
    if (!this.gearStore[k]) {
      const g = DEFAULT_GEAR();
      g.weapon = CLASS_WEAPONS[this.cls][0];
      g.offhand = DEFAULT_CLASS_OFFHAND[this.cls] ?? '';
      this.gearStore[k] = g;
    }
    const g = this.gearStore[k];
    if (g.weapon && !CLASS_WEAPONS[this.cls].includes(g.weapon as never)) {
      g.weapon = CLASS_WEAPONS[this.cls][0];
    }
    if (!SHIELD_CLASSES.includes(this.cls)) {
      g.offhand = '';
    }
    return g;
  }

  getMapCanvas(): HTMLCanvasElement {
    return this.mapCanvas;
  }

  private paintZoneCanvas(zone: ZoneClusterDef): THREE.CanvasTexture {
    const c = this.mapCanvas.getContext('2d')!;
    const S = 512;
    const hs = zone.halfSize;
    const P = (v: number) => ((v + hs) / (hs * 2)) * S;
    let seed = zone.id.length * 131 + hs * 7;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

    // Mosaico estilo N64 / OoT
    for (let x = 0; x < S; x += 8) {
      for (let y = 0; y < S; y += 8) {
        c.fillStyle = zone.groundColors[Math.floor(rnd() * 3)];
        c.fillRect(x, y, 8, 8);
      }
    }

    if (zone.biome === 'village') {
      c.fillStyle = zone.factionTheme === 'orc' ? '#70503E' : zone.factionTheme === 'elf' ? '#D6D4BE' : zone.factionTheme === 'dwarf' ? '#959CA6' : '#C9B38B';
      c.beginPath();
      c.arc(S / 2, S / 2, 108, 0, Math.PI * 2);
      c.fill();
      c.strokeStyle = 'rgba(40,28,16,0.3)';
      c.lineWidth = 4;
      c.stroke();
    } else if (zone.biome === 'fortress') {
      [
        [19, '#8D8A80'],
        [12, '#A7A295'],
      ].forEach(([r, col]) => {
        c.fillStyle = col as string;
        c.beginPath();
        makeOct(r as number).forEach(([x, z], i) => (i ? c.lineTo(P(x), P(z)) : c.moveTo(P(x), P(z))));
        c.closePath();
        c.fill();
      });
    } else if (zone.biome === 'dungeon') {
      c.strokeStyle = '#6FF0FF';
      c.lineWidth = 3;
      c.strokeRect(P(-16), P(-24), P(16) - P(-16), P(20) - P(-24));
    }

    // Caminos principales y senderos secundarios ramificados estilo WoW / Zelda OoT
    c.strokeStyle = zone.roadColor;
    c.lineWidth = 24;
    c.lineCap = 'round';
    zone.gates.forEach((g) => {
      c.beginPath();
      c.moveTo(S / 2, S / 2);
      c.quadraticCurveTo(
        (S / 2 + P(g.x)) / 2 + (rnd() - 0.5) * 38,
        (S / 2 + P(g.z)) / 2 + (rnd() - 0.5) * 38,
        P(g.x),
        P(g.z)
      );
      c.stroke();
    });
    if (zone.outpost) {
      c.beginPath();
      c.moveTo(S / 2, S / 2);
      c.lineTo(P(zone.outpost.x), P(zone.outpost.z));
      c.stroke();
    }
    // Senderos secundarios serpenteantes por todo el bioma
    c.strokeStyle = zone.roadColor;
    c.globalAlpha = 0.72;
    c.lineWidth = 11;
    for (let s = 0; s < 5; s++) {
      const a1 = (s / 5) * Math.PI * 2;
      const a2 = a1 + 1.15;
      c.beginPath();
      c.moveTo(S / 2 + Math.cos(a1) * 90, S / 2 + Math.sin(a1) * 90);
      c.quadraticCurveTo(
        S / 2 + Math.cos((a1 + a2) / 2) * 190,
        S / 2 + Math.sin((a1 + a2) / 2) * 190,
        S / 2 + Math.cos(a2) * 160,
        S / 2 + Math.sin(a2) * 160
      );
      c.stroke();
    }
    c.globalAlpha = 1;

    // Detalles de suelo tupidos: piedras, flores, grietas y parches orgánicos
    for (let i = 0; i < 190; i++) {
      const px = rnd() * S;
      const py = rnd() * S;
      const r = 1.8 + rnd() * 3.5;
      c.fillStyle =
        zone.biome === 'forest' || zone.biome === 'village'
          ? i % 5 === 0
            ? '#EBD875'
            : i % 3 === 0
            ? '#2A5922'
            : 'rgba(130,115,92,0.55)'
          : zone.biome === 'snow'
          ? 'rgba(255,255,255,0.55)'
          : zone.biome === 'ash'
          ? i % 6 === 0
            ? '#D9531E'
            : 'rgba(25,18,18,0.5)'
          : zone.biome === 'desert'
          ? 'rgba(186,138,72,0.45)'
          : 'rgba(120,215,255,0.35)';
      c.beginPath();
      c.arc(px, py, r, 0, Math.PI * 2);
      c.fill();
    }

    if (zone.biome === 'forest') {
      c.strokeStyle = '#3F7FC0';
      c.lineWidth = 22;
      c.beginPath();
      c.moveTo(P(-26), 0);
      c.quadraticCurveTo(P(-6), P(14), P(30), P(-22));
      c.stroke();
    } else if (zone.biome === 'ash') {
      c.strokeStyle = '#C8401C';
      c.lineWidth = 20;
      c.beginPath();
      c.moveTo(0, P(-12));
      c.quadraticCurveTo(P(-18), P(8), P(18), P(26));
      c.stroke();
      c.strokeStyle = '#FFB02E';
      c.lineWidth = 7;
      c.stroke();
    } else if (zone.biome === 'desert') {
      c.fillStyle = '#3FA7B5';
      c.beginPath();
      c.ellipse(P(14), P(-16), 44, 28, 0.25, 0, Math.PI * 2);
      c.fill();
    }

    const tierCol = ZONE_TIER_META[zone.tier].color;
    c.strokeStyle = tierCol;
    c.lineWidth = 10;
    c.strokeRect(5, 5, S - 10, S - 10);

    const tex = new THREE.CanvasTexture(this.mapCanvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.magFilter = this.settings.texFilter === 'linear' || this.settings.filter ? THREE.LinearFilter : THREE.NearestFilter;
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    tex.anisotropy = this.settings.anisotropic > 0 ? Math.min(maxAniso, this.settings.anisotropic) : 1;
    return tex;
  }

  private clearZoneGroup() {
    if (this.zoneGroup) {
      disposeObject(this.zoneGroup);
      this.zoneGroup = null;
    }
    this.lootBags.forEach((b) => disposeObject(b.group));
    this.lootBags = [];
    this.groundTex?.dispose();
    this.groundTex = null;
    this.enemies = [];
    this.gates = [];
    this.npcs = [];
    this.nameplates = [];
    this.chestMesh = null;
    this.solids = [];
    this.flames = [];
    this.dots = [];
    this.hazardRings.forEach((h) => disposeObject(h.mesh));
    this.hazardRings = [];
    this.nextBossHazardAt = 0;
    this.target = null;
    this.targetMark.visible = false;
  }

  private buildOutpostShelter(grp: THREE.Group, zone: ZoneClusterDef, mat: (c: string, r?: number, m?: number) => THREE.MeshStandardMaterial) {
    const out = zone.outpost;
    if (!out) return;
    const oGrp = new THREE.Group();
    oGrp.position.set(out.x, 0, out.z);

    if (out.kind === 'caravan') {
      // Carreta / Caravana con toldo rayado estilo OoT / Warcraft 3
      const bed = new THREE.Mesh(new THREE.BoxGeometry(4.4, 1.1, 2.5), mat('#6E4C2E'));
      bed.position.y = 0.85;
      bed.castShadow = !this.isSoftwareGl;
      const canopy = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 1.35, 4.4, 6, 1, false, 0, Math.PI), mat(out.roofColor));
      canopy.rotation.z = Math.PI / 2;
      canopy.rotation.y = Math.PI / 2;
      canopy.position.y = 1.45;
      const wheelMat = mat('#3A281A');
      for (const wx of [-1.4, 1.4]) {
        for (const wz of [-1.35, 1.35]) {
          const w = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.2, 8), wheelMat);
          w.rotation.x = Math.PI / 2;
          w.position.set(wx, 0.5, wz);
          oGrp.add(w);
        }
      }
      oGrp.add(bed, canopy);
      this.solids.push([out.x, out.z, 2.5]);
    } else {
      // Taberna / Bar / Posada estilo Nintendo 64 (Zelda OoT Kakariko Village!)
      const walls = new THREE.Mesh(new THREE.BoxGeometry(5.6, 3.0, 4.6), mat(out.wallColor));
      walls.position.y = 1.5;
      walls.castShadow = !this.isSoftwareGl;
      walls.receiveShadow = true;
      const roof = new THREE.Mesh(new THREE.ConeGeometry(4.4, 2.5, 4), mat(out.roofColor));
      roof.position.y = 4.15;
      roof.rotation.y = Math.PI / 4;
      roof.castShadow = !this.isSoftwareGl;
      const door = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.7, 0.2), mat('#4A2E1A'));
      door.position.set(0, 0.85, 2.32);
      // Letrero de taberna con linterna cálida
      const lamp = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), new THREE.MeshBasicMaterial({ color: '#FFCF5A' }));
      lamp.position.set(1.5, 2.1, 2.55);
      oGrp.add(walls, roof, door, lamp);
      this.solids.push([out.x, out.z, 3.2]);
    }

    // Fogata acogedora frente al bar/caravana
    const fire = new THREE.Mesh(new THREE.ConeGeometry(0.35, 0.9, 5), new THREE.MeshBasicMaterial({ color: '#FFA628' }));
    fire.position.set(2.4, 0.45, 2.4);
    oGrp.add(fire);
    this.flames.push(fire);

    const sign = makeLabelSprite(out.name, '#FFD95E', out.kind === 'caravan' ? 'Caravana' : 'Taberna / Bar');
    sign.position.set(0, out.kind === 'caravan' ? 3.9 : 6.1, 0);
    sign.visible = !!this.settings.showNameplates;
    oGrp.add(sign);
    this.nameplates.push(sign);

    grp.add(oGrp);
  }

  private buildZoneScene(zoneId: ZoneId) {
    this.clearZoneGroup();
    const zone = WORLD_ZONES[zoneId];
    this.zoneId = zoneId;

    if (!this.discoveredZones.includes(zoneId)) {
      this.discoveredZones.push(zoneId);
    }
    this.advanceQuestProgress('visit', zoneId);

    this.scene.background = new THREE.Color(zone.bgColor);
    if (this.scene.fog instanceof THREE.Fog) {
      this.scene.fog.color.set(zone.bgColor);
      this.scene.fog.near = Math.max(20, zone.halfSize * 0.65);
      this.scene.fog.far = Math.max(46, this.settings.view);
    }

    const grp = new THREE.Group();
    this.zoneGroup = grp;
    this.scene.add(grp);

    this.groundTex = this.paintZoneCanvas(zone);
    const size = zone.halfSize * 2;
    const flat = !!this.settings.n64Shading;

    const mat = (col: string, rough = 0.86, metal = 0.04) =>
      new THREE.MeshStandardMaterial({ color: col, roughness: rough, metalness: metal, flatShading: flat });

    const skirt = new THREE.Mesh(
      new THREE.PlaneGeometry(260, 260),
      mat(zone.groundColors[2], 0.96, 0)
    );
    skirt.rotation.x = -Math.PI / 2;
    skirt.position.y = -0.18;
    grp.add(skirt);

    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(size, size),
      new THREE.MeshStandardMaterial({ map: this.groundTex, roughness: 0.94, metalness: 0.01 })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    grp.add(ground);

    let seed = zone.id.charCodeAt(0) * 97 + zone.halfSize * 13;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

    const hs = zone.halfSize;
    const nearImportant = (x: number, z: number) => {
      if (zone.id === 'mazmorra_prueba' && (Math.abs(z - 11) < 2.6 || Math.abs(z + 7) < 2.6)) return true;
      if (zone.id === 'mazmorra_prueba' && Math.abs(x) < 4.5) return true;
      if (Math.hypot(x, z) < (zone.biome === 'village' ? 14 : 9)) return true;
      if (zone.outpost && Math.hypot(x - zone.outpost.x, z - zone.outpost.z) < 7.5) return true;
      for (const g of zone.gates) {
        if (Math.hypot(x - g.x, z - g.z) < 7.5) return true;
        const len2 = g.x * g.x + g.z * g.z;
        const t = Math.max(0, Math.min(1, (x * g.x + z * g.z) / len2));
        if (Math.hypot(x - g.x * t, z - g.z * t) < 4.5) return true;
      }
      return false;
    };

    // Biomas más tupidos (reducidos automáticamente en Modo Android Bajo Consumo)
    const lowMode = this.settings.disableSlowerFx === 1;
    const propCount = lowMode
      ? zone.biome === 'village'
        ? 46
        : zone.biome === 'dungeon'
        ? 42
        : 80
      : zone.biome === 'village'
      ? 88
      : zone.biome === 'dungeon'
      ? 76
      : 155;
    for (let i = 0; i < propCount; i++) {
      const x = (rnd() * 2 - 1) * (hs - 2);
      const z = (rnd() * 2 - 1) * (hs - 2);
      if (nearImportant(x, z)) continue;
      if (zone.npcs.some((n) => Math.hypot(x - n.x, z - n.z) < 3.4)) continue;
      if (zone.spawns.some((s) => Math.hypot(x - s.x, z - s.z) < 2.9)) continue;
      const k = 0.72 + rnd() * 0.75;
      const roll = rnd();
      if (roll < 0.24) {
        const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.68 * k, 0), mat(zone.rockColor, 0.9));
        rock.position.set(x, 0.34 * k, z);
        rock.castShadow = !this.isSoftwareGl && !!this.settings.shadows;
        rock.receiveShadow = true;
        grp.add(rock);
        this.solids.push([x, z, 0.62 * k]);
      } else if (roll < 0.38) {
        // Obstáculos ambientales: barriles, cajas, postes de farol o ruinas
        if (zone.biome === 'village' || zone.biome === 'forest') {
          const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 2.2, 5), mat('#4E3824'));
          post.position.set(x, 1.1, z);
          const lantern = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), new THREE.MeshBasicMaterial({ color: '#FFD86E' }));
          lantern.position.set(x, 2.35, z);
          grp.add(post, lantern);
          this.solids.push([x, z, 0.3]);
        } else {
          const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.7 * k, 1.9 * k, 0.7 * k), mat(zone.rockColor, 0.85));
          pillar.position.set(x, 0.95 * k, z);
          grp.add(pillar);
          this.solids.push([x, z, 0.55 * k]);
        }
      } else if (roll < 0.54 && (zone.biome === 'forest' || zone.biome === 'village')) {
        // Arbustos bajos y flores para tupir los claros
        const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(0.56 * k, 0), mat(zone.treeColor, 0.92));
        bush.position.set(x, 0.32 * k, z);
        grp.add(bush);
        this.solids.push([x, z, 0.45 * k]);
      } else if (zone.biome === 'dungeon') {
        const crys = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.58 * k, 0),
          new THREE.MeshBasicMaterial({ color: rnd() > 0.4 ? '#5CE4FF' : '#9B7CFF' })
        );
        crys.scale.y = 2.1;
        crys.position.set(x, 0.95 * k, z);
        grp.add(crys);
        this.solids.push([x, z, 0.55 * k]);
      } else if (zone.biome === 'desert') {
        const cactus = new THREE.Mesh(new THREE.CylinderGeometry(0.24 * k, 0.28 * k, 1.85 * k, 6), mat(zone.treeColor));
        cactus.position.set(x, 0.92 * k, z);
        cactus.castShadow = !this.isSoftwareGl && !!this.settings.shadows;
        grp.add(cactus);
        this.solids.push([x, z, 0.45 * k]);
      } else {
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18 * k, 0.28 * k, 1.4 * k, 5), mat('#5E4229'));
        trunk.position.set(x, 0.7 * k, z);
        const foliage = new THREE.Mesh(new THREE.ConeGeometry(1.32 * k, 2.75 * k, 6), mat(zone.treeColor));
        foliage.position.set(x, 2.3 * k, z);
        foliage.castShadow = !this.isSoftwareGl && !!this.settings.shadows;
        grp.add(trunk, foliage);
        if (zone.biome === 'snow' || zone.factionTheme === 'dwarf') {
          const cap = new THREE.Mesh(new THREE.ConeGeometry(0.88 * k, 1.65 * k, 6), mat('#EEF6FB'));
          cap.position.set(x, 3.05 * k, z);
          grp.add(cap);
        }
        this.solids.push([x, z, 0.55 * k]);
      }
    }

    // Arquitectura temática por FACCIÓN en cada una de las 4 capitales
    if (zone.biome === 'village') {
      const ft = zone.factionTheme ?? 'human';
      if (ft === 'elf') {
        // Santuario de Sylvaris: torres altas marfil y esmeralda + faroles de luz natural
        [
          [-15, -13],
          [15, -13],
          [-18, 12],
          [17, 13],
        ].forEach(([bx, bz]) => {
          const spire = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.8, 5.2, 6), mat('#EBE7DA'));
          spire.position.set(bx, 2.6, bz);
          const dome = new THREE.Mesh(new THREE.ConeGeometry(1.8, 3.2, 6), mat('#1F7A68'));
          dome.position.set(bx, 6.2, bz);
          const lantern = new THREE.Mesh(new THREE.OctahedronGeometry(0.4, 0), new THREE.MeshBasicMaterial({ color: '#6EFFB8' }));
          lantern.position.set(bx, 7.9, bz);
          grp.add(spire, dome, lantern);
          this.solids.push([bx, bz, 2.2]);
        });
      } else if (ft === 'orc') {
        // Bastión de Kargath: tiendas de guerra carmesí + empalizadas + calderos
        [
          [-15, -13],
          [15, -13],
          [-18, 12],
          [17, 13],
        ].forEach(([bx, bz]) => {
          const tent = new THREE.Mesh(new THREE.ConeGeometry(3.2, 4.2, 5), mat('#78241E'));
          tent.position.set(bx, 2.1, bz);
          const spike = new THREE.Mesh(new THREE.ConeGeometry(0.28, 2.8, 5), mat('#3E281B'));
          spike.position.set(bx + 2.8, 1.4, bz + 1.8);
          grp.add(tent, spike);
          this.solids.push([bx, bz, 2.8]);
        });
        [[-5, -1], [5, -1]].forEach(([fx, fz]) => {
          const fire = new THREE.Mesh(new THREE.ConeGeometry(0.45, 1.2, 5), new THREE.MeshBasicMaterial({ color: '#FF6A1F' }));
          fire.position.set(fx, 0.9, fz);
          grp.add(fire);
          this.flames.push(fire);
        });
      } else if (ft === 'dwarf') {
        // Ciudadela de Khaz-Dum: muros y torres cuadradas de granito con techos de bronce/pizarra
        [
          [-15, -13],
          [15, -13],
          [-18, 12],
          [17, 13],
        ].forEach(([bx, bz]) => {
          const hall = new THREE.Mesh(new THREE.BoxGeometry(5.2, 3.6, 4.4), mat('#7C838C'));
          hall.position.set(bx, 1.8, bz);
          const roof = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.8, 5.0), mat('#B58942'));
          roof.position.set(bx, 4.0, bz);
          grp.add(hall, roof);
          this.solids.push([bx, bz, 3.2]);
        });
      } else {
        // Pueblo de Valdoria (Humano): casitas medievales estilo Kakariko Village OoT
        [
          [-15, -13],
          [15, -13],
          [-18, 12],
          [17, 13],
        ].forEach(([bx, bz]) => {
          const wall = new THREE.Mesh(new THREE.BoxGeometry(5, 2.8, 4.2), mat('#C8B89A'));
          wall.position.set(bx, 1.4, bz);
          const roof = new THREE.Mesh(new THREE.ConeGeometry(3.9, 2.4, 4), mat('#7A3A28'));
          roof.position.set(bx, 3.8, bz);
          roof.rotation.y = Math.PI / 4;
          grp.add(wall, roof);
          this.solids.push([bx, bz, 3.2]);
        });
        // Fuente de piedra central estilo Hyrule
        const rim = new THREE.Mesh(new THREE.TorusGeometry(1.7, 0.35, 6, 8), mat('#9A968A'));
        rim.rotation.x = Math.PI / 2;
        rim.position.y = 0.32;
        const water = new THREE.Mesh(new THREE.CircleGeometry(1.5, 8), new THREE.MeshBasicMaterial({ color: '#45A9E6' }));
        water.rotation.x = -Math.PI / 2;
        water.position.y = 0.38;
        grp.add(rim, water);
      }
    } else if (zone.biome === 'fortress') {
      [19, 12].forEach((r) => {
        makeOct(r).forEach(([x, z], i, arr) => {
          const [u, w] = arr[(i + 1) % 8];
          const pillar = new THREE.Mesh(new THREE.BoxGeometry(2.3, 3.6, 2.3), mat('#7B7680'));
          pillar.position.set(x, 1.8, z);
          const cap = new THREE.Mesh(new THREE.ConeGeometry(1.7, 1.8, 6), mat('#5E2D36'));
          cap.position.set(x, 4.4, z);
          grp.add(pillar, cap);
          this.solids.push([x, z, 1.4]);
          for (let k = 1; k < 5; k++) {
            const t = k / 5;
            if (Math.abs(t - 0.5) < 0.25) continue;
            const wx = x + (u - x) * t;
            const wz = z + (w - z) * t;
            const wall = new THREE.Mesh(new THREE.BoxGeometry(1.6, 2.1, 1.6), mat('#8E8A80'));
            wall.position.set(wx, 1.05, wz);
            grp.add(wall);
            this.solids.push([wx, wz, 0.9]);
          }
        });
      });
    }

    // 3 habitaciones diferenciadas en la Mazmorra de Prueba (arcos centrales abiertos)
    if (zone.id === 'mazmorra_prueba') {
      const wallCol = '#475569';
      const trimCol = '#64748B';
      const roomDividers: { z: number; label: string }[] = [
        { z: 11, label: 'Sala 2 · Cámara del Élite' },
        { z: -7, label: 'Sala 3 · Sanctum del Jefe' },
      ];
      roomDividers.forEach((rd) => {
        for (const side of [-1, 1]) {
          // Segmentos izquierdo/derecho dejando arco central de 7m (x: -3.5..3.5)
          const seg = new THREE.Mesh(new THREE.BoxGeometry(25, 3.2, 1.4), mat(wallCol, 0.88));
          seg.position.set(side * 16.5, 1.6, rd.z);
          seg.castShadow = !this.isSoftwareGl && !!this.settings.shadows;
          seg.receiveShadow = true;
          grp.add(seg);

          // Pilar del arco central
          const pillar = new THREE.Mesh(new THREE.BoxGeometry(1.5, 4.2, 1.9), mat(trimCol, 0.8));
          pillar.position.set(side * 4.0, 2.1, rd.z);
          const torch = new THREE.Mesh(
            new THREE.OctahedronGeometry(0.28, 0),
            new THREE.MeshBasicMaterial({ color: rd.z < 0 ? '#FF8A5B' : '#5CE4FF' })
          );
          torch.position.set(side * 4.0, 4.55, rd.z);
          grp.add(pillar, torch);

          // Colisiones a lo largo del muro (dejando paso libre en el centro)
          for (let wx = 4.2; wx <= 28.2; wx += 2.2) {
            this.solids.push([side * wx, rd.z, 1.15]);
          }
        }
        const archTag = makeLabelSprite(rd.label, rd.z < 0 ? '#FCA5A5' : '#6FF0FF', 'Cruza el arco');
        archTag.position.set(0, 4.6, rd.z);
        archTag.visible = !!this.settings.showNameplates;
        this.nameplates.push(archTag);
        grp.add(archTag);
      });
    }

    // Construye el pueblito / taberna / bar / caravana en CADA mapa
    this.buildOutpostShelter(grp, zone, mat);

    // Compuertas físicas estilo Albion Online
    zone.gates.forEach((g) => {
      const destZone = WORLD_ZONES[g.toZoneId];
      const tierCol = ZONE_TIER_META[destZone.tier].color;
      const gateGrp = new THREE.Group();
      gateGrp.position.set(g.x, 0, g.z);
      gateGrp.rotation.y = Math.atan2(-g.x, -g.z);

      const archCol = g.kind === 'dungeon' ? '#4C5C78' : '#7D7466';
      const leftPillar = new THREE.Mesh(new THREE.BoxGeometry(0.9, 4.2, 0.9), mat(archCol));
      leftPillar.position.set(-2.3, 2.1, 0);
      const rightPillar = leftPillar.clone();
      rightPillar.position.set(2.3, 2.1, 0);
      const lintel = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.7, 1.1), mat(archCol));
      lintel.position.set(0, 4.3, 0);

      const portalRing = new THREE.Mesh(
        new THREE.TorusGeometry(1.8, 0.16, 7, 16),
        new THREE.MeshBasicMaterial({ color: tierCol })
      );
      portalRing.position.set(0, 2.15, 0);

      const floorPad = new THREE.Mesh(
        new THREE.CircleGeometry(2.8, 12),
        new THREE.MeshBasicMaterial({ color: tierCol, transparent: true, opacity: 0.25, side: THREE.DoubleSide })
      );
      floorPad.rotation.x = -Math.PI / 2;
      floorPad.position.y = 0.06;

      const label = makeLabelSprite(g.label, tierCol, destZone.levelRange);
      label.position.set(0, 5.7, 0);
      label.visible = !!this.settings.showNameplates;
      this.nameplates.push(label);

      gateGrp.add(leftPillar, rightPillar, lintel, portalRing, floorPad, label);
      grp.add(gateGrp);
      this.gates.push({ def: g, ring: portalRing });
    });

    // NPCs (incluye el NPC de misiones del bar/caravana de cada zona)
    zone.npcs.forEach((npc) => {
      const rig = createRiggedRaceCharacter(npc.race, npc.cloth);
      dressCharacter(rig, npc.race, npc.cls, 0, DEFAULT_GEAR());
      rig.position.set(npc.x, 0, npc.z);
      rig.rotation.y = Math.atan2(-npc.x, -npc.z);
      const marker = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.28, 0),
        new THREE.MeshBasicMaterial({ color: '#FFD95E' })
      );
      marker.position.set(npc.x, 2.7, npc.z);
      const tag = makeLabelSprite(npc.name, '#C9A65E', npc.title);
      tag.position.set(npc.x, 3.55, npc.z);
      tag.visible = !!this.settings.showNameplates;
      this.nameplates.push(tag);
      grp.add(rig, marker, tag);
      this.npcs.push({ def: npc, mesh: rig, marker });
    });

    if (zone.chest && !this.openedChests.includes(zone.chest.id)) {
      const chestGrp = new THREE.Group();
      chestGrp.position.set(zone.chest.x, 0, zone.chest.z);
      const box = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.9, 1.0), mat('#7A4B24', 0.65));
      box.position.y = 0.45;
      const trim = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.16, 1.06), mat('#E8C77B', 0.3, 0.8));
      trim.position.y = 0.72;
      const tag = makeLabelSprite(zone.chest.label, '#FFD95E', 'Acércate para abrir');
      tag.position.y = 2.1;
      tag.visible = !!this.settings.showNameplates;
      this.nameplates.push(tag);
      chestGrp.add(box, trim, tag);
      grp.add(chestGrp);
      this.chestMesh = chestGrp;
    }

    // Mobs con tabla de drops y bolsitas de dinero
    zone.spawns.forEach((sp) => {
      let mesh: THREE.Object3D;
      const beast = !!sp.beastKind;
      if (sp.beastKind === 'wolf') {
        mesh = createBeastModel('#DFEAF4', '#9FC0DD', false);
      } else if (sp.beastKind === 'dragon') {
        mesh = createBeastModel('#A3301F', '#E08A2E', true);
      } else {
        mesh = createRiggedRaceCharacter(sp.race, sp.tint);
      }
      mesh.position.set(sp.x, 0, sp.z);
      mesh.scale.setScalar(sp.scale ?? 1);
      grp.add(mesh);

      this.enemies.push({
        id: sp.id,
        name: sp.name,
        lv: sp.lv,
        cls: sp.cls,
        hp: sp.hp,
        max: sp.hp,
        act: 'idle',
        t: 0,
        beast,
        isBoss: !!sp.isBoss,
        isElite: !!sp.isElite,
        isWandering: !!sp.isWandering,
        homeX: sp.x,
        homeZ: sp.z,
        patrolRadius: sp.patrolRadius ?? 5,
        patrolAngle: Math.random() * Math.PI * 2,
        nextAttackAt: 0,
        xp: sp.xp,
        goldMin: sp.goldMin,
        goldMax: sp.goldMax,
        dropChance: sp.dropChance,
        mesh,
      });
    });
  }

  private spawnHero() {
    if (this.hero) disposeObject(this.hero);
    const theme = getVisualThemeForBranch(this.cls, this.branch);
    this.hero = createRiggedRaceCharacter(this.race, theme.cloth);
    this.hero.position.copy(this.heroPos);
    this.hero.rotation.y = this.mode === 'TITLE' ? this.titleHeroSpin : this.heroYaw;
    this.scene.add(this.hero);
    dressCharacter(this.hero, this.race, this.cls, this.branch, this.getGear());
  }

  private reloadSkills() {
    const derived = buildSkillsForClass(this.cls, this.branch, this.race);
    this.skills = buildBalancedSkills6(this.baseClass, this.specialized, derived);
    this.skillReadyAt = this.skills.map(() => 0);
    this.dots = [];
    this.activeCast = null;
  }

  // ---- Bolsitas de dinero (Drops físicos 3D!) ----
  private spawnLootBag(x: number, z: number, gold: number, item: OwnedItem | null) {
    const def = item ? ITEM_MAP[item.itemId] : null;
    const rarityColor = def ? RARITY_META[def.rarity].color : '#FFD95E';
    const { group, ring } = buildMoneyBagMesh(rarityColor);
    const ang = Math.random() * Math.PI * 2;
    group.position.set(x, 0.5, z);
    this.scene.add(group);
    this.lootBags.push({
      id: `bag_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      x,
      z,
      vx: Math.cos(ang) * 2.2,
      vz: Math.sin(ang) * 2.2,
      vy: 4.5,
      y: 0.5,
      gold,
      item,
      rarityColor,
      createdAt: this.now,
      group,
      ring,
    });
  }

  collectLootBag(bagId?: string) {
    const idx = bagId
      ? this.lootBags.findIndex((b) => b.id === bagId)
      : this.lootBags.findIndex((b) => Math.hypot(b.x - this.heroPos.x, b.z - this.heroPos.z) < 2.8);
    if (idx < 0) return;
    const bag = this.lootBags[idx];
    this.lootBags.splice(idx, 1);
    disposeObject(bag.group);

    this.gold += bag.gold;
    this.bagsCollected++;
    asteriaAudio.playCoin();

    if (bag.item) {
      this.inventory.push(bag.item);
      const def = ITEM_MAP[bag.item.itemId];
      const rar = def ? RARITY_META[def.rarity] : null;
      this.message = `Recogiste bolsita: +${bag.gold} oro y ${def?.name ?? 'objeto'} (${rar?.label ?? ''})`;
      this.spawnDamagePop(this.heroPos, `+${bag.gold}o`, rar?.color ?? '#FFD95E');
    } else {
      this.message = `Recogiste bolsita: +${bag.gold} oro`;
      this.spawnDamagePop(this.heroPos, `+${bag.gold}o`, '#FFD95E');
    }
    this.saveState(true);
    this.emitSnapshot();
  }

  // ---- API pública para React HUD ----
  setMode(mode: 'TITLE' | 'PLAYING') {
    this.mode = mode;
    if (mode === 'PLAYING') {
      asteriaAudio.unlock();
      this.zoomGoal = this.settings.zoom || 4.2;
      this.message = `${WORLD_ZONES[this.zoneId].name} · Explora y recoge bolsitas de botín`;
    }
    this.emitSnapshot();
  }

  applyShowcasePreset(race: RaceId, cls: ClassId, branch: number) {
    this.race = race;
    this.cls = cls;
    this.baseClass = getBaseClassFor(cls);
    this.branch = branch;
    this.target = null;
    this.reloadSkills();
    this.spawnHero();
    this.spawnFxAt(this.heroPos.x, this.heroPos.z, getVisualThemeForBranch(cls, branch).glow, 'pillar');
    asteriaAudio.playSkill('b', getVisualThemeForBranch(cls, branch).aura);
    this.emitSnapshot();
  }

  setRace(race: RaceId) {
    this.race = race;
    this.reloadSkills();
    this.spawnHero();
    this.saveState(true);
    this.emitSnapshot();
  }

  setClass(cls: ClassId) {
    this.cls = cls;
    this.baseClass = getBaseClassFor(cls);
    this.branch = 0;
    this.target = null;
    this.reloadSkills();
    this.spawnHero();
    this.spawnFxAt(this.heroPos.x, this.heroPos.z, getVisualThemeForBranch(cls, 0).glow, 'ring');
    this.saveState(true);
    this.emitSnapshot();
  }

  setBranch(branchIdx: number) {
    this.branch = branchIdx;
    this.reloadSkills();
    this.spawnHero();
    const theme = getVisualThemeForBranch(this.cls, branchIdx);
    this.spawnFxAt(this.heroPos.x, this.heroPos.z, theme.glow, 'ring');
    asteriaAudio.playSkill('b', theme.aura);
    this.saveState(true);
    this.emitSnapshot();
  }

  respecBranches() {
    this.branch = 0;
    this.reloadSkills();
    this.spawnHero();
    this.message = 'Rama reiniciada por el Instructor de combate';
    this.saveState(true);
    this.emitSnapshot();
  }

  setGearSlot(slot: keyof GearState, value: string) {
    const g = this.getGear();
    g[slot] = value;
    dressCharacter(this.hero, this.race, this.cls, this.branch, g);
    this.message = 'Apariencia actualizada';
    this.emitSnapshot();
  }

  equipItem(uid: string) {
    const idx = this.inventory.findIndex((it) => it.uid === uid);
    if (idx < 0) return;
    const item = this.inventory[idx];
    const def = ITEM_MAP[item.itemId];
    if (!def) return;
    if (this.level < def.levelReq) {
      this.message = `Requiere nivel ${def.levelReq} para equipar ${def.name}`;
      this.emitSnapshot();
      return;
    }
    const prev = this.equippedItems[def.slot];
    this.equippedItems[def.slot] = item;
    this.inventory.splice(idx, 1);
    if (prev) this.inventory.push(prev);
    this.recomputeStats(false);
    this.message = `Equipado: ${def.name}`;
    this.saveState(true);
    this.emitSnapshot();
  }

  unequipItem(slot: ArmorAccessorySlot) {
    const item = this.equippedItems[slot];
    if (!item) return;
    delete this.equippedItems[slot];
    this.inventory.push(item);
    this.recomputeStats(false);
    this.message = 'Objeto guardado en inventario';
    this.saveState(true);
    this.emitSnapshot();
  }

  buyItem(itemId: string) {
    const def = ITEM_MAP[itemId];
    if (!def) return;
    if (this.gold < def.value) {
      this.message = `Necesitas ${def.value} oro`;
      this.emitSnapshot();
      return;
    }
    this.gold -= def.value;
    this.inventory.push({
      uid: `buy_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      itemId: def.id,
      durability: def.maxDurability,
      maxDurability: def.maxDurability,
    });
    this.message = `Comprado: ${def.name}`;
    this.saveState(true);
    this.emitSnapshot();
  }

  sellItem(uid: string) {
    const idx = this.inventory.findIndex((it) => it.uid === uid);
    if (idx < 0) return;
    const def = ITEM_MAP[this.inventory[idx].itemId];
    const payout = def ? Math.max(4, Math.round(def.value * 0.45)) : 5;
    this.inventory.splice(idx, 1);
    this.gold += payout;
    this.message = `Vendido por ${payout} oro`;
    this.saveState(true);
    this.emitSnapshot();
  }

  depositToStorage(uid: string) {
    const idx = this.inventory.findIndex((it) => it.uid === uid);
    if (idx < 0) return;
    const [it] = this.inventory.splice(idx, 1);
    this.storage.push(it);
    this.message = 'Guardado en el almacén';
    this.saveState(true);
    this.emitSnapshot();
  }

  withdrawFromStorage(uid: string) {
    const idx = this.storage.findIndex((it) => it.uid === uid);
    if (idx < 0) return;
    const [it] = this.storage.splice(idx, 1);
    this.inventory.push(it);
    this.message = 'Retirado del almacén';
    this.saveState(true);
    this.emitSnapshot();
  }

  repairAllItems() {
    let missing = 0;
    for (const it of Object.values(this.equippedItems)) {
      if (it) missing += it.maxDurability - it.durability;
    }
    if (missing <= 0) {
      this.message = 'Tu equipo está en perfecto estado';
      this.emitSnapshot();
      return;
    }
    const cost = Math.max(5, Math.round(missing * 0.35));
    if (this.gold < cost) {
      this.message = `Necesitas ${cost} oro para reparar`;
      this.emitSnapshot();
      return;
    }
    this.gold -= cost;
    for (const it of Object.values(this.equippedItems)) {
      if (it) it.durability = it.maxDurability;
    }
    this.recomputeStats(false);
    this.message = `Equipo reparado (-${cost} oro)`;
    this.saveState(true);
    this.emitSnapshot();
  }

  buySupply(id: SupplyId) {
    const def = SUPPLY_MAP[id];
    if (!def) return;
    if (this.gold < def.price) {
      this.message = `Necesitas ${def.price} oro`;
      this.emitSnapshot();
      return;
    }
    this.gold -= def.price;
    this.supplies[id] = (this.supplies[id] ?? 0) + 1;
    asteriaAudio.playCoin();
    this.message = `Comprado insumo: ${def.name}`;
    this.saveState(true);
    this.emitSnapshot();
  }

  useSupply(id: SupplyId) {
    const qty = this.supplies[id] ?? 0;
    const def = SUPPLY_MAP[id];
    if (qty <= 0 || !def) {
      this.message = `No te quedan ${def?.name ?? 'insumos'}`;
      this.emitSnapshot();
      return;
    }
    this.supplies[id] = qty - 1;
    if (id === 'pocion_vida') {
      const heal = 150;
      this.hp = Math.min(this.maxHp, this.hp + heal);
      this.spawnDamagePop(this.heroPos, `+${heal}`, '#6DFF8A');
      this.spawnFxAt(this.heroPos.x, this.heroPos.z, '#6DFF8A', 'pillar');
    } else if (id === 'pocion_mana') {
      const gain = 120;
      this.mana = Math.min(this.maxMana, this.mana + gain);
      this.spawnDamagePop(this.heroPos, `+${gain} MP`, '#60A5FA');
      this.spawnFxAt(this.heroPos.x, this.heroPos.z, '#60A5FA', 'ring');
    } else if (id === 'elixir_fuerza') {
      this.hasteUntil = this.now + 15;
      this.spawnFxAt(this.heroPos.x, this.heroPos.z, '#F59E0B', 'fire');
    } else if (id === 'tonico_escudo') {
      this.shieldUntil = this.now + 15;
      this.spawnFxAt(this.heroPos.x, this.heroPos.z, '#CBD5E1', 'ring');
    } else if (id === 'kit_reparacion') {
      for (const it of Object.values(this.equippedItems)) {
        if (it) it.durability = Math.min(it.maxDurability, it.durability + Math.round(it.maxDurability * 0.35));
      }
      this.recomputeStats(false);
      this.spawnFxAt(this.heroPos.x, this.heroPos.z, '#10B981', 'ring');
    }
    asteriaAudio.playSkill('h', 'holy');
    this.message = `Usaste ${def.name} (${this.supplies[id]} restante${this.supplies[id] === 1 ? '' : 's'})`;
    this.saveState(true);
    this.emitSnapshot();
  }

  acceptQuest(questId: string) {
    const st = this.questState[questId] ?? { accepted: false, progress: 0, claimed: false };
    if (st.accepted) return;
    st.accepted = true;
    this.questState[questId] = st;
    const q = STARTER_QUESTS.find((x) => x.id === questId);
    this.message = `Misión aceptada: ${q?.title ?? questId}`;
    asteriaAudio.playCoin();
    this.saveState(true);
    this.emitSnapshot();
  }

  hearthstoneHome() {
    if (this.mode !== 'PLAYING' || this.transition) return;
    if (this.now < this.hearthReadyAt) {
      this.message = `Regreso a casa en enfriamiento (${Math.ceil(this.hearthReadyAt - this.now)} s)`;
      this.emitSnapshot();
      return;
    }
    this.hearthReadyAt = this.now + 45;
    const cap = RACES[this.race].capitalZoneId;
    this.spawnFxAt(this.heroPos.x, this.heroPos.z, '#60A5FA', 'pillar');
    this.action = 'heal_aura';
    this.startedAt = this.now;
    this.message = `Regresando a ${RACES[this.race].capitalName}...`;
    this.travelToZone(cap);
  }

  clearTarget() {
    this.target = null;
    this.targetMark.visible = false;
    this.emitSnapshot();
  }

  castRacialSkill() {
    if (this.mode !== 'PLAYING' || this.transition || this.now < this.racialReadyAt) return;
    const trait = RACE_TRAITS[this.race].activeSkill;
    this.racialReadyAt = this.now + trait.cooldown;
    this.startedAt = this.now;

    if (trait.kind === 'determination') {
      // Determinación (Humano): mayor resistencia y breve protección contra interrupciones (5 s)
      this.shieldUntil = Math.max(this.shieldUntil, this.now + 5);
      this.interruptImmuneUntil = this.now + 5;
      this.action = 'heal_aura';
      this.spawnDamagePop(this.heroPos, '¡Determinación!', '#FDE047');
      this.spawnFxAt(this.heroPos.x, this.heroPos.z, '#FDE047', 'pillar');
    } else if (trait.kind === 'veil_step') {
      // Paso del velo (Elfo): desplazamiento corto (5.5 m) con breve evasión para evitar ataques
      const lim = WORLD_ZONES[this.zoneId].halfSize - 2.5;
      this.heroPos.x = Math.max(-lim, Math.min(lim, this.heroPos.x + Math.sin(this.heroYaw) * 5.5));
      this.heroPos.z = Math.max(-lim, Math.min(lim, this.heroPos.z + Math.cos(this.heroYaw) * 5.5));
      this.evadeUntil = this.now + 0.9;
      this.action = 'dash';
      this.spawnDamagePop(this.heroPos, 'Paso del velo', '#34D399');
      this.spawnFxAt(this.heroPos.x, this.heroPos.z, '#34D399', 'ring');
    } else if (trait.kind === 'ancestral_fury') {
      // Furia ancestral (Orco): +18% daño y reducción de ralentizaciones durante 7 s
      this.furyDmgUntil = this.now + 7;
      this.slowResistUntil = this.now + 7;
      this.action = 'roar';
      this.spawnDamagePop(this.heroPos, '+18% Daño', '#F87171');
      this.spawnFxAt(this.heroPos.x, this.heroPos.z, '#EF4444', 'fire');
    } else {
      // Bastión de piedra (Enano): reduce temporalmente un 35% el daño recibido durante 6 s
      this.stoneWallUntil = this.now + 6;
      this.shieldUntil = Math.max(this.shieldUntil, this.now + 6);
      this.action = 'shield_wall';
      this.spawnDamagePop(this.heroPos, '-35% Daño', '#CBD5E1');
      this.spawnFxAt(this.heroPos.x, this.heroPos.z, '#94A3B8', 'ring');
    }
    asteriaAudio.playSkill('b', 'holy');
    this.message = `Racial: ${trait.name}`;
    this.emitSnapshot();
  }

  claimQuest(questId: string) {
    const q = STARTER_QUESTS.find((x) => x.id === questId);
    const st = this.questState[questId];
    if (!q || !st || !st.accepted || st.claimed || st.progress < q.target) return;
    st.claimed = true;
    this.gold += q.goldReward;
    this.reputation[q.factionId] = (this.reputation[q.factionId] ?? 0) + q.repReward;

    // 1 ítem de equipamiento garantizado por misión
    const questItem = rollSingleQuestItem(q.rewardItemLevel, !!q.rewardItemIsBoss);
    this.inventory.push(questItem);
    const itemDef = ITEM_MAP[questItem.itemId];

    // Insumos de recompensa
    const supplyLabels: string[] = [];
    for (const sr of q.suppliesReward) {
      this.supplies[sr.id] = (this.supplies[sr.id] ?? 0) + sr.qty;
      const sDef = SUPPLY_MAP[sr.id];
      if (sDef) supplyLabels.push(`${sr.qty}x ${sDef.shortName}`);
    }

    this.grantXp(q.xpReward);
    this.message = `¡Misión lista! +${q.goldReward}o · ${itemDef?.name ?? '1 ítem'} · ${supplyLabels.join(', ')}`;
    this.spawnFxAt(this.heroPos.x, this.heroPos.z, '#FFD95E', 'pillar');
    asteriaAudio.playCoin();
    this.saveState(true);
    this.emitSnapshot();
  }

  openDungeonChest() {
    const zone = WORLD_ZONES[this.zoneId];
    if (!zone.chest || this.openedChests.includes(zone.chest.id)) return;
    this.openedChests.push(zone.chest.id);
    if (this.chestMesh) {
      disposeObject(this.chestMesh);
      this.chestMesh = null;
    }
    const drop = rollLootItem(zone.chest.minLevel, true);
    this.spawnLootBag(zone.chest.x, zone.chest.z + 1.2, 120, drop);
    this.grantXp(240);
    this.advanceQuestProgress('chest', zone.id);
    this.spawnFxAt(zone.chest.x, zone.chest.z, '#FFD95E', 'pillar');
    asteriaAudio.playTeleport();
    this.message = '¡Cofre abierto! Equipo, oro y guardado automático confirmados';
    this.saveState(true);
    this.emitSnapshot();
  }

  setMoveVector(x: number, y: number) {
    this.moveVec.x = x;
    this.moveVec.y = y;
  }

  setZoom(val: number) {
    this.zoomGoal = Math.max(2.0, Math.min(6.2, val));
    this.settings.zoom = this.zoomGoal;
    this.emitSnapshot();
  }

  rotateHeroPreview(deltaX: number) {
    if (this.mode === 'TITLE') {
      this.titleHeroSpin += deltaX * 0.01;
    }
  }

  updateSettings(partial: Partial<AsteriaSettings>) {
    const prevFlat = this.settings.n64Shading;
    const prevLow = this.settings.disableSlowerFx;
    Object.assign(this.settings, partial);
    if (partial.zoom !== undefined) this.zoomGoal = partial.zoom;
    this.applyGraphicsSettings();
    if (
      (partial.n64Shading !== undefined && partial.n64Shading !== prevFlat) ||
      (partial.disableSlowerFx !== undefined && partial.disableSlowerFx !== prevLow)
    ) {
      this.buildZoneScene(this.zoneId);
    }
    this.saveState(true);
    this.emitSnapshot();
  }

  resetSettings() {
    this.settings = DEFAULT_ASTERIA_SETTINGS();
    this.zoomGoal = this.settings.zoom;
    this.applyGraphicsSettings();
    this.buildZoneScene(this.zoneId);
    this.saveState(true);
    this.emitSnapshot();
  }

  applyAndroidLowPreset() {
    this.settings = { ...this.settings, ...ANDROID_LOW_PRESET };
    this.applyGraphicsSettings();
    this.buildZoneScene(this.zoneId);
    this.saveState(true);
    this.message = 'Modo Android Bajo Consumo activado (30 FPS · Low-Poly)';
    this.emitSnapshot();
  }

  toggleMute() {
    asteriaAudio.setMuted(!asteriaAudio.isMuted());
    this.emitSnapshot();
  }

  travelToZone(targetZoneId: ZoneId, targetGateId?: string) {
    if (this.transition || !WORLD_ZONES[targetZoneId] || targetZoneId === this.zoneId) return;
    const dest = WORLD_ZONES[targetZoneId];
    const gate = dest.gates.find((g) => g.id === targetGateId) ?? dest.gates[0];
    this.transition = {
      toZoneId: targetZoneId,
      toGateId: gate?.id ?? '',
      startedAt: this.now,
      duration: 0.72,
      swapped: false,
    };
    this.moveVec = { x: 0, y: 0 };
    this.activeCast = null;
    asteriaAudio.playTeleport();
    this.emitSnapshot();
  }

  triggerGate(gate: ZoneGateDef) {
    this.travelToZone(gate.toZoneId, gate.toGateId);
  }

  interactNearby() {
    const bag = this.getNearbyBag();
    if (bag) {
      this.collectLootBag(bag.id);
      return null;
    }
    const npc = this.getNearbyNpc();
    if (npc) return npc;
    if (this.isNearChest()) {
      this.openDungeonChest();
      return null;
    }
    const gate = this.getNearbyGate();
    if (gate) this.triggerGate(gate);
    return null;
  }

  testAction(anim: string) {
    this.action = anim;
    this.startedAt = this.now;
    const theme = getVisualThemeForBranch(this.cls, this.branch);
    this.spawnFxAt(
      this.heroPos.x,
      this.heroPos.z,
      theme.glow,
      theme.aura === 'ice' ? 'ice' : theme.aura === 'fire' ? 'fire' : 'ring'
    );
    asteriaAudio.playSkill('d', theme.aura);
  }

  engageBasicAttack() {
    if (this.mode !== 'PLAYING' || this.transition) return;
    if (this.target) return;
    const near = this.enemies
      .filter((e) => e.hp > 0 && this.distToEnemy(e) < 14)
      .sort((a, b) => this.distToEnemy(a) - this.distToEnemy(b))[0];
    if (!near) {
      this.message = 'No hay mobs cerca en esta zona';
      this.emitSnapshot();
      return;
    }
    this.target = near;
    this.message = `En combate: ${near.name} (Nv. ${near.lv})`;
    this.emitSnapshot();
  }

  castSkill(index: number) {
    const sk = this.skills[index];
    if (!sk || this.transition || this.now < (this.skillReadyAt[index] ?? 0)) return;
    const meta = getSkillMeta(sk, index);
    if (this.mana < sk.manaCost) {
      this.message = 'Maná insuficiente';
      this.emitSnapshot();
      return;
    }
    if (meta.castTime > 0) {
      this.activeCast = {
        skillIndex: index,
        skill: sk,
        startedAt: this.now,
        duration: meta.castTime,
        usableInMovement: meta.usableInMovement,
        interruptible: meta.interruptible,
      };
      this.message = `Canalizando ${sk.name}...`;
      this.emitSnapshot();
      return;
    }
    this.executeSkill(index, sk);
  }

  private executeSkill(index: number, sk: RichSkillDef) {
    const tal = computeTalentBonuses(this.cls, this.lockedBranch, this.talentRanks);
    const cdr = 1 - Math.min(0.45, tal.cdrPct / 100);
    this.skillReadyAt[index] = this.now + sk.cooldown * cdr;
    this.mana = Math.max(0, this.mana - sk.manaCost);

    const theme = getVisualThemeForBranch(this.cls, this.branch);
    asteriaAudio.playSkill(sk.type, theme.aura);

    const basePow = 28 + this.level * 3 + this.stats.fuerza * 0.52 + this.stats.poderMagico * 0.48 + this.stats.agilidad * 0.25;
    const power = ['d', 'c', 'o', 'm'].includes(sk.type) ? Math.round(basePow * sk.powerMult * (1 + tal.dmgPct / 100)) : 0;
    const hitRange = Math.max(this.reachFor(this.target ?? this.enemies[0] ?? ({ mesh: { scale: { x: 1 } } } as EnemyEntity)), sk.range || 4.5);
    const hit = power
      ? this.enemies.filter((e) => e.hp > 0 && (e === this.target || this.distToEnemy(e) <= hitRange + 1.4))
      : [];

    this.action = sk.anim;
    this.startedAt = this.now;
    this.message = sk.name;

    if (power > 0) {
      const furyMult = this.now < this.furyDmgUntil ? 1.18 : 1;
      hit.forEach((e) => {
        this.heroYaw = Math.atan2(e.mesh.position.x - this.heroPos.x, e.mesh.position.z - this.heroPos.z);
        const isCrit = Math.random() * 100 < this.stats.probCritico;
        const dmg = Math.round(power * furyMult * (isCrit ? this.stats.danoCritico / 100 : 1));
        this.applyDamage(e, dmg, isCrit ? '#FFD95E' : theme.glow, isCrit);
      });
    }
    if (sk.type === 'o') {
      hit.forEach((e) => this.dots.push({ enemy: e, ticks: 4, next: this.now + 1, dmg: Math.max(12, Math.round(power / 3.5)) }));
    }
    if (sk.type === 'c') {
      hit.forEach((e) => {
        if (e.hp > 0) e.t = this.now + 2;
      });
    }
    if (sk.type === 'b') this.hasteUntil = this.now + 7;
    if (sk.type === 's') this.shieldUntil = this.now + 7;
    if (sk.type === 'h') {
      const heal = Math.round((115 + this.stats.poderMagico * 3.2) * (1 + tal.healPct / 100));
      this.hp = Math.min(this.maxHp, this.hp + heal);
      this.spawnDamagePop(this.heroPos, `+${heal}`, '#6DFF8A');
    }
    if (sk.type === 'm') {
      const lim = WORLD_ZONES[this.zoneId].halfSize - 2.5;
      this.heroPos.x = Math.max(-lim, Math.min(lim, this.heroPos.x + Math.sin(this.heroYaw) * 4.5));
      this.heroPos.z = Math.max(-lim, Math.min(lim, this.heroPos.z + Math.cos(this.heroYaw) * 4.5));
    }

    const fxKind =
      sk.icon === 'ice'
        ? 'ice'
        : sk.icon === 'fire' || sk.icon === 'meteor' || sk.icon === 'roar'
        ? 'fire'
        : sk.type === 'h' || sk.icon === 'holy' || sk.icon === 'nova'
        ? 'pillar'
        : 'ring';
    this.spawnFxAt(this.heroPos.x, this.heroPos.z, sk.type === 'h' ? '#6DFF8A' : theme.glow, fxKind);
    this.emitSnapshot();
  }

  private grantXp(amount: number) {
    if (this.level >= 80) return;
    const xpMult = 1 + RACE_TRAITS[this.race].xpBonusPct / 100;
    this.xp += Math.round(amount * xpMult);
    while (this.level < 80 && this.xp >= xpNeededForLevel(this.level)) {
      this.xp -= xpNeededForLevel(this.level);
      this.level++;
      this.skillPoints++;
      this.recomputeStats(true);
      this.spawnFxAt(this.heroPos.x, this.heroPos.z, '#FFD95E', 'pillar');
      asteriaAudio.playTeleport();
      this.message =
        this.level === 30
          ? '¡Nivel 30! Elige tu clase derivada y desbloquea tu árbol de talentos'
          : `¡Subiste a nivel ${this.level}!`;
    }
  }

  private advanceQuestProgress(kind: 'kill' | 'visit' | 'boss' | 'chest', zoneId: ZoneId, enemyName?: string) {
    for (const q of STARTER_QUESTS) {
      const st = this.questState[q.id];
      if (!st || !st.accepted || st.claimed || st.progress >= q.target) continue;
      if (q.kind === 'kill' && kind === 'kill' && q.zoneId === zoneId) {
        if (!q.targetEnemyMatch || (enemyName && enemyName.toLowerCase().includes(q.targetEnemyMatch.toLowerCase()))) {
          st.progress = Math.min(q.target, st.progress + 1);
        }
      } else if (
        q.kind === 'visit' &&
        kind === 'visit' &&
        (q.targetName ? q.targetName === zoneId : q.zoneId === zoneId)
      ) {
        st.progress = 1;
      } else if (q.kind === 'boss' && kind === 'boss' && q.targetName === enemyName) {
        st.progress = 1;
      } else if (q.kind === 'chest' && kind === 'chest' && q.zoneId === zoneId) {
        st.progress = 1;
      }
    }
  }

  private applyDamage(e: EnemyEntity, dmg: number, colorHex: string, isCrit = false) {
    e.hp = Math.max(0, e.hp - dmg);
    e.act = e.hp > 0 ? 'hit' : 'defeat';
    e.t = this.now;
    if (e.isBoss && this.zoneId === 'herida_astral' && this.onBossDmgCb) {
      this.onBossDmgCb(dmg);
    }
    this.spawnDamagePop(e.mesh.position, isCrit ? `${dmg}!` : String(dmg), colorHex);
    this.spawnFxAt(e.mesh.position.x, e.mesh.position.z, colorHex, 'ring');
    if (e.hp <= 0) {
      this.defeatedCount++;
      this.grantXp(e.xp);
      this.advanceQuestProgress('kill', this.zoneId, e.name);
      if (e.isBoss) {
        if (!this.bossDefeatedNames.includes(e.name)) this.bossDefeatedNames.push(e.name);
        this.advanceQuestProgress('boss', this.zoneId, e.name);
      }
      // Siempre suelta bolsita de dinero física 3D con probabilidad de ítem según tabla del mob!
      const goldRoll = Math.round(e.goldMin + Math.random() * Math.max(1, e.goldMax - e.goldMin));
      const droppedItem = e.isBoss || Math.random() < e.dropChance ? rollLootItem(e.lv, e.isBoss) : null;
      this.spawnLootBag(e.mesh.position.x, e.mesh.position.z, goldRoll, droppedItem);
      this.message = `${e.name} derrotado · ¡Cayó una bolsita de dinero!`;
      asteriaAudio.playDefeat();
      this.saveState(true);
    } else {
      this.message = `${e.name} · ${e.hp}/${e.max}`;
    }
  }

  private handlePlayerDefeat() {
    for (const it of Object.values(this.equippedItems)) {
      if (it) it.durability = Math.max(0, it.durability - Math.round(it.maxDurability * 0.12));
    }
    this.recomputeStats(true);
    this.target = null;
    const cap = RACES[this.race].capitalZoneId;
    this.message = `Has caído · Renaces en ${RACES[this.race].capitalName}`;
    this.travelToZone(cap);
    this.saveState(true);
  }

  private spawnFxAt(x: number, z: number, colorHex: string, kind: ActiveFx['kind']) {
    const g = new THREE.Group();
    g.position.set(x, 0.1, z);
    const col = new THREE.Color(colorHex);

    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.8, 1.15, 16),
      new THREE.MeshBasicMaterial({
        color: col,
        transparent: true,
        opacity: 0.9,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    ring.rotation.x = -Math.PI / 2;
    g.add(ring);

    if (kind === 'pillar') {
      const beam = new THREE.Mesh(
        new THREE.CylinderGeometry(0.7, 1.1, 6, 10, 1, true),
        new THREE.MeshBasicMaterial({
          color: col,
          transparent: true,
          opacity: 0.45,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      beam.position.y = 3;
      g.add(beam);
    } else if (kind === 'ice') {
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const shard = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.32, 0),
          new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending })
        );
        shard.scale.set(0.55, 2.2, 0.55);
        shard.position.set(Math.cos(a) * 1.4, 0.7, Math.sin(a) * 1.4);
        g.add(shard);
      }
    } else if (kind === 'fire') {
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const flame = new THREE.Mesh(
          new THREE.ConeGeometry(0.34, 1.35, 5),
          new THREE.MeshBasicMaterial({
            color: i % 2 === 0 ? '#FF5C1A' : '#FFD154',
            transparent: true,
            opacity: 0.85,
            blending: THREE.AdditiveBlending,
          })
        );
        flame.position.set(Math.cos(a) * 1.25, 0.65, Math.sin(a) * 1.25);
        g.add(flame);
      }
    }

    this.scene.add(g);
    this.activeFx.push({ group: g, created: this.now, duration: 0.65, kind });
  }

  private spawnDamagePop(pos: THREE.Vector3, text: string, colorHex: string) {
    if (!this.settings.showDamageNums) return;
    const k = document.createElement('canvas');
    k.width = 160;
    k.height = 72;
    const q = k.getContext('2d')!;
    q.font = 'bold 46px "DM Sans", sans-serif';
    q.textAlign = 'center';
    q.lineWidth = 7;
    q.strokeStyle = '#120E0B';
    q.strokeText(text, 80, 50);
    q.fillStyle = colorHex === '#2B2836' ? '#E2C4FF' : colorHex;
    q.fillText(text, 80, 50);

    const tex = new THREE.CanvasTexture(k);
    tex.colorSpace = THREE.SRGBColorSpace;
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true }));
    sprite.scale.set(2.2, 1.0, 1);
    sprite.position.set(pos.x, pos.y + 2.8, pos.z);
    this.scene.add(sprite);
    this.pops.push({ sprite, created: this.now });
  }

  private applyGraphicsSettings() {
    const lowMode = this.settings.disableSlowerFx === 1 || this.settings.renderRes === 1;
    const pspScale = this.settings.renderRes ? 0.55 + this.settings.renderRes * 0.25 : this.settings.res * 0.85;
    const maxPr = lowMode ? 1.0 : Math.min(window.devicePixelRatio, 2.0);
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.max(0.65, Math.min(maxPr, maxPr * pspScale)),
    );
    const shadowsOn = !this.isSoftwareGl && !!this.settings.shadows && !this.settings.disableSlowerFx;
    this.renderer.shadowMap.enabled = shadowsOn;
    this.renderer.shadowMap.autoUpdate = shadowsOn;
    this.sunLight.castShadow = shadowsOn;
    this.resizeCamera();
    if (this.scene.fog instanceof THREE.Fog) {
      this.scene.fog.near = this.settings.view * 0.36;
      this.scene.fog.far = this.settings.view;
    }
    if (this.groundTex) {
      this.groundTex.magFilter =
        this.settings.texFilter === 'linear' || this.settings.filter
          ? THREE.LinearFilter
          : THREE.NearestFilter;
      const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
      this.groundTex.anisotropy = this.settings.anisotropic > 0 ? Math.min(maxAniso, this.settings.anisotropic) : 1;
      this.groundTex.needsUpdate = true;
    }
    // Shader de post-procesado estilo PPSSPP APK
    const canvas = this.renderer.domElement;
    canvas.style.filter =
      this.settings.postShader === 'bloom'
        ? 'brightness(1.08) contrast(1.08) saturate(1.18)'
        : this.settings.postShader === 'contrast'
        ? 'contrast(1.22) saturate(1.12)'
        : this.settings.postShader === 'crt'
        ? 'contrast(1.1) saturate(0.95)'
        : this.settings.postShader === 'vignette'
        ? 'brightness(0.95) contrast(1.06)'
        : this.settings.postShader === 'fxaa'
        ? 'saturate(1.04)'
        : 'none';
    this.nameplates.forEach((sp) => {
      sp.visible = !!this.settings.showNameplates;
    });
    this.scene.traverse((m) => {
      if (m instanceof THREE.Mesh && m.userData.isOutline) {
        m.visible = !!this.settings.line;
      }
    });
  }

  private resizeCamera() {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    const a = w / h;
    const v = Math.max(this.zoom, (this.zoom * 0.8) / a);
    this.renderer.setSize(w, h);
    this.cam.left = -v * a;
    this.cam.right = v * a;
    this.cam.top = v;
    this.cam.bottom = -v;
    this.cam.updateProjectionMatrix();
  }

  private distToEnemy(e: EnemyEntity): number {
    return Math.hypot(e.mesh.position.x - this.heroPos.x, e.mesh.position.z - this.heroPos.z);
  }

  private getNearbyNpc(): ZoneNpcDef | null {
    return this.npcs.find((n) => Math.hypot(n.def.x - this.heroPos.x, n.def.z - this.heroPos.z) < 4.2)?.def ?? null;
  }

  private getNearbyGate(): ZoneGateDef | null {
    return this.gates.find((g) => Math.hypot(g.def.x - this.heroPos.x, g.def.z - this.heroPos.z) < 5.0)?.def ?? null;
  }

  private getNearbyBag(): LootBagHud | null {
    const b = this.lootBags.find((bg) => Math.hypot(bg.x - this.heroPos.x, bg.z - this.heroPos.z) < 3.4);
    if (!b) return null;
    const def = b.item ? ITEM_MAP[b.item.itemId] : null;
    return { id: b.id, gold: b.gold, itemName: def?.name, rarityColor: b.rarityColor };
  }

  private isNearChest(): boolean {
    const ch = WORLD_ZONES[this.zoneId].chest;
    if (!ch || this.openedChests.includes(ch.id)) return false;
    return Math.hypot(ch.x - this.heroPos.x, ch.z - this.heroPos.z) < 3.6;
  }

  private reachFor(e: EnemyEntity): number {
    const w = this.getGear().weapon;
    const ranged = ['bow', 'crossbow', 'staff', 'wand_book', 'orb'].includes(w);
    return (ranged ? 7.4 : 2.8) + e.mesh.scale.x;
  }

  private attackSpeed(): number {
    const w = this.getGear().weapon;
    const gearBoost = 1 + (this.stats.velocidadAtaque - 100) * 0.01;
    return (WEAPON_ASPD[w] || 1.2) * gearBoost * (0.72 + 0.28 * CLASS_STYLES[this.cls].tempo) * (this.now < this.hasteUntil ? 1.45 : 1);
  }

  private bindEvents() {
    const onResize = () => this.resizeCamera();
    const onKeyDown = (e: KeyboardEvent) => {
      this.keys[e.key.toLowerCase()] = true;
    };
    const onKeyUp = (e: KeyboardEvent) => {
      this.keys[e.key.toLowerCase()] = false;
    };
    const onBlur = () => {
      this.keys = {};
      this.moveVec = { x: 0, y: 0 };
    };
    window.addEventListener('resize', onResize);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    this.cleanupFns.push(() => {
      window.removeEventListener('resize', onResize);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    });
  }

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
      if (state === gl.UNSIGNALED) {
        this.isTimerId = true;
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.isTimerId = true;
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.isTimerId = true;
    this.frameId = window.setTimeout(poll, 5);
  }

  private scheduleNextFrame() {
    if (this.disposed) return;
    if (this.isSoftwareGl) {
      this.afterDraw(() => this.tick());
    } else if (this.settings.fps === 30) {
      this.isTimerId = true;
      this.frameId = window.setTimeout(() => this.tick(), 33);
    } else {
      this.isTimerId = false;
      this.frameId = requestAnimationFrame(() => this.tick());
    }
  }

  private tick() {
    if (this.disposed) return;
    const ms = performance.now();
    const dt = Math.min(Math.max((ms - this.lastMs) / 1000, 0), 0.05);
    this.lastMs = ms;
    this.now += dt;

    const manaRegenMult = 1 + RACE_TRAITS[this.race].manaRegenPct / 100;
    this.mana = Math.min(this.maxMana, this.mana + dt * (12 + this.stats.regeneracion * 0.6) * manaRegenMult);
    if (!this.target && this.hp > 0 && this.hp < this.maxHp) {
      this.hp = Math.min(this.maxHp, this.hp + dt * (4 + this.stats.regeneracion * 0.8));
    }

    // Albion-style Zone Transition lifecycle
    if (this.transition) {
      const p = (this.now - this.transition.startedAt) / this.transition.duration;
      if (p >= 0.5 && !this.transition.swapped) {
        this.transition.swapped = true;
        const dest = WORLD_ZONES[this.transition.toZoneId];
        const gate = dest.gates.find((g) => g.id === this.transition!.toGateId) ?? dest.gates[0];
        this.buildZoneScene(dest.id);
        this.heroPos.set(
          gate ? gate.x + gate.spawnOffsetX : 0,
          0,
          gate ? gate.z + gate.spawnOffsetZ : 6
        );
        this.gateCooldownUntil = this.now + 2.0;
        this.message = `${dest.name} (${dest.levelRange})`;
        this.saveState(true);
      }
      if (p >= 1) {
        this.transition = null;
        this.spawnFxAt(this.heroPos.x, this.heroPos.z, '#FFD973', 'ring');
      }
    }

    if (this.activeCast && this.now - this.activeCast.startedAt >= this.activeCast.duration) {
      const c = this.activeCast;
      this.activeCast = null;
      this.executeSkill(c.skillIndex, c.skill);
    }

    for (let i = this.dots.length - 1; i >= 0; i--) {
      const d = this.dots[i];
      if (this.now >= d.next) {
        d.next += 1;
        if (d.enemy.hp > 0) this.applyDamage(d.enemy, d.dmg, '#FF8C42');
        d.ticks--;
        if (d.ticks <= 0 || d.enemy.hp <= 0) this.dots.splice(i, 1);
      }
    }

    if (this.mode === 'TITLE') {
      this.zoomGoal = 2.75;
      this.action = 'idle';
      this.hero.rotation.y = this.titleHeroSpin;
    } else if (!this.transition) {
      const ySign = this.settings.invertMoveY ? -1 : 1;
      let x = (this.moveVec.x + (this.keys.d || this.keys.arrowright ? 1 : 0) - (this.keys.a || this.keys.arrowleft ? 1 : 0));
      let y = (this.moveVec.y * ySign + (this.keys.s || this.keys.arrowdown ? 1 : 0) - (this.keys.w || this.keys.arrowup ? 1 : 0));
      const manual = Math.hypot(x, y) > 0.15;

      if (manual && this.activeCast && !this.activeCast.usableInMovement && this.now >= this.interruptImmuneUntil) {
        this.activeCast = null;
        this.message = 'Canalización interrumpida al moverte';
      }

      if (!manual && this.target && this.target.hp > 0 && this.distToEnemy(this.target) > this.reachFor(this.target) - 0.2) {
        const l = this.distToEnemy(this.target);
        const dx = (this.target.mesh.position.x - this.heroPos.x) / l;
        const dz = (this.target.mesh.position.z - this.heroPos.z) / l;
        x = dx * Math.cos(this.camYaw) - dz * Math.sin(this.camYaw);
        y = dx * Math.sin(this.camYaw) + dz * Math.cos(this.camYaw);
      }

      const m = Math.min(1, Math.hypot(x, y));
      const lim = WORLD_ZONES[this.zoneId].halfSize - 2.0;
      const speedMult = (this.settings.moveSensitivity || 1) * (this.now < this.slowResistUntil ? 1.12 : 1);
      if (m > 0.15) {
        const cy = Math.cos(this.camYaw);
        const sy = Math.sin(this.camYaw);
        const dx = x * cy + y * sy;
        const dz = y * cy - x * sy;
        const ang = Math.atan2(dx, dz);
        const run = m > 0.7;
        const turn = Math.atan2(Math.sin(ang - this.heroYaw), Math.cos(ang - this.heroYaw));
        this.heroYaw += turn * Math.min(1, dt * 12);
        this.heroPos.x += Math.sin(ang) * (run ? 5.9 : 2.8) * speedMult * dt;
        this.heroPos.z += Math.cos(ang) * (run ? 5.9 : 2.8) * speedMult * dt;

        for (const [sx, sz, sr] of this.solids) {
          const ux = this.heroPos.x - sx;
          const uz = this.heroPos.z - sz;
          const d = Math.hypot(ux, uz);
          const min = sr + 0.42;
          if (d < min && d > 0) {
            this.heroPos.x = sx + (ux / d) * min;
            this.heroPos.z = sz + (uz / d) * min;
          }
        }
        this.heroPos.x = Math.max(-lim, Math.min(lim, this.heroPos.x));
        this.heroPos.z = Math.max(-lim, Math.min(lim, this.heroPos.z));
        this.action = run ? 'run' : 'walk';
      } else if (this.action === 'walk' || this.action === 'run' || (DUR_MAP[this.action] && this.now - this.startedAt > DUR_MAP[this.action])) {
        this.action = 'idle';
        this.startedAt = this.now;
      }

      // Auto-target cercano si está activado en Controles MLBB
      if (this.settings.autoAttack && !this.target && !manual) {
        const autoNear = this.enemies.find((e) => e.hp > 0 && this.distToEnemy(e) < 6.5);
        if (autoNear) this.target = autoNear;
      }

      if (this.now >= this.gateCooldownUntil) {
        const enteredGate = this.gates.find((g) => Math.hypot(g.def.x - this.heroPos.x, g.def.z - this.heroPos.z) < 2.6);
        if (enteredGate) this.triggerGate(enteredGate.def);
      }

      // El objetivo permanece SELECCIONADO aunque se mueva el joystick o salga de rango de combate
      if (this.target && this.target.hp <= 0) {
        this.target = null;
      }
      this.targetMark.visible = !!this.target;
      if (this.target) {
        const tp = this.target.mesh.position;
        this.targetMark.position.set(tp.x, 0.14, tp.z);
        this.targetMark.scale.setScalar(this.target.mesh.scale.x);
        const busy = ['special', 'ultimate', 'defend', 'victory'].includes(this.action) && this.now - this.startedAt < (DUR_MAP[this.action] ?? 0.6);
        if (!manual && !busy && this.distToEnemy(this.target) <= this.reachFor(this.target) && this.now >= this.nextHitAt) {
          this.heroYaw = Math.atan2(tp.x - this.heroPos.x, tp.z - this.heroPos.z);
          this.action = 'attack';
          this.combo = (this.combo + 1) % 3;
          this.startedAt = this.now;
          this.nextHitAt = this.now + 1 / this.attackSpeed();
          const theme = getVisualThemeForBranch(this.cls, this.branch);
          asteriaAudio.playAttack(theme.aura);
          const base = (this.combo === 2 ? 36 : 22) + this.stats.fuerza * 0.45 + this.stats.poderMagico * 0.35;
          const furyMult = this.now < this.furyDmgUntil ? 1.18 : 1;
          const isCrit = Math.random() * 100 < this.stats.probCritico;
          const dmg = Math.round(base * furyMult * (isCrit ? this.stats.danoCritico / 100 : 1));
          this.applyDamage(this.target, dmg, isCrit ? '#FFD95E' : theme.glow, isCrit);
        }

        if (this.target && this.target.hp > 0 && this.now >= this.target.nextAttackAt && this.distToEnemy(this.target) <= 4.2) {
          this.target.nextAttackAt = this.now + (this.target.isBoss ? 1.8 : 2.1);
          if (this.now < this.evadeUntil) {
            this.spawnDamagePop(this.heroPos, '¡Evasión!', '#34D399');
          } else {
            const rawDmg = 10 + this.target.lv * 1.45;
            const physMult = 1 - RACE_TRAITS[this.race].physResistPct / 100;
            const stoneMult = this.now < this.stoneWallUntil ? 0.65 : 1;
            const mitigation = this.stats.defensa * 0.35 + (this.now < this.shieldUntil ? 18 : 0);
            const dmg = Math.max(4, Math.round((rawDmg - mitigation) * physMult * stoneMult));
            this.hp = Math.max(0, this.hp - dmg);
            this.spawnDamagePop(this.heroPos, `-${dmg}`, '#FF6B6B');
            if (this.hp <= 0) this.handlePlayerDefeat();
          }
        }

        // Mecánica sencilla telegrafiada para élites y jefes (círculo rojo que se puede esquivar)
        if (
          this.target &&
          this.target.hp > 0 &&
          (this.target.isBoss || this.target.isElite) &&
          this.now >= this.nextBossHazardAt &&
          this.distToEnemy(this.target) <= 8.5
        ) {
          this.nextBossHazardAt = this.now + (this.target.isBoss ? 4.4 : 5.6);
          const radius = this.target.isBoss ? 3.2 : 2.5;
          const ringMesh = new THREE.Mesh(
            new THREE.RingGeometry(Math.max(0.4, radius - 0.35), radius, 20),
            new THREE.MeshBasicMaterial({
              color: '#EF4444',
              transparent: true,
              opacity: 0.78,
              side: THREE.DoubleSide,
              depthWrite: false,
            })
          );
          ringMesh.rotation.x = -Math.PI / 2;
          ringMesh.position.set(this.heroPos.x, 0.08, this.heroPos.z);
          this.scene.add(ringMesh);
          this.hazardRings.push({
            x: this.heroPos.x,
            z: this.heroPos.z,
            radius,
            createdAt: this.now,
            triggerAt: this.now + 1.4,
            dmg: Math.round(18 + this.target.lv * (this.target.isBoss ? 2.4 : 1.7)),
            mesh: ringMesh,
          });
          this.message = '¡Alerta! Sal del círculo rojo';
        }
      }
      this.hero.rotation.y = this.heroYaw;
    }

    // Actualiza anillos telegrafiados de jefe/élite
    for (let i = this.hazardRings.length - 1; i >= 0; i--) {
      const hr = this.hazardRings[i];
      const dur = Math.max(0.1, hr.triggerAt - hr.createdAt);
      const prog = Math.min(1, (this.now - hr.createdAt) / dur);
      const mat = hr.mesh.material as THREE.MeshBasicMaterial;
      mat.opacity = 0.45 + Math.sin(this.now * 18) * 0.25 + prog * 0.25;
      hr.mesh.scale.setScalar(0.82 + prog * 0.18);
      if (this.now >= hr.triggerAt) {
        const hitDist = Math.hypot(this.heroPos.x - hr.x, this.heroPos.z - hr.z);
        this.spawnFxAt(hr.x, hr.z, '#EF4444', 'ring');
        if (this.mode === 'PLAYING' && hitDist <= hr.radius) {
          if (this.now < this.evadeUntil) {
            this.spawnDamagePop(this.heroPos, '¡Evasión!', '#34D399');
          } else {
            const physMult = 1 - RACE_TRAITS[this.race].physResistPct / 100;
            const stoneMult = this.now < this.stoneWallUntil ? 0.65 : 1;
            const mitigated = Math.max(6, Math.round((hr.dmg - this.stats.defensa * 0.3) * physMult * stoneMult));
            this.hp = Math.max(0, this.hp - mitigated);
            this.spawnDamagePop(this.heroPos, `-${mitigated}!`, '#FF4B4B');
            if (this.hp <= 0) this.handlePlayerDefeat();
          }
        } else if (this.mode === 'PLAYING') {
          this.spawnDamagePop(this.heroPos, '¡Esquivado!', '#7CF5A4');
        }
        disposeObject(hr.mesh);
        this.hazardRings.splice(i, 1);
      }
    }

    // Actualiza física/rebote y auto-recolección de bolsitas de dinero 3D!
    for (let i = this.lootBags.length - 1; i >= 0; i--) {
      const b = this.lootBags[i];
      if (b.y > 0 || b.vy > 0) {
        b.vy -= 14 * dt;
        b.y += b.vy * dt;
        b.x += b.vx * dt;
        b.z += b.vz * dt;
        if (b.y <= 0) {
          b.y = 0;
          b.vy = 0;
          b.vx = 0;
          b.vz = 0;
        }
      }
      b.group.position.set(b.x, b.y + Math.sin(this.now * 3.5 + i) * 0.05, b.z);
      b.group.rotation.y += dt * 1.1;
      b.ring.rotation.z = -this.now * 1.5;

      if (this.mode === 'PLAYING' && this.settings.autoLootBags && this.now - b.createdAt > 0.35) {
        if (Math.hypot(b.x - this.heroPos.x, b.z - this.heroPos.z) < 2.2) {
          this.collectLootBag(b.id);
        }
      }
    }

    this.hero.position.copy(this.heroPos);
    this.heroShadow.position.set(this.heroPos.x, 0.04, this.heroPos.z);

    const g = this.getGear();
    applyClassPose(
      this.hero,
      this.cls,
      this.action,
      (this.now - this.startedAt) * (this.action === 'attack' ? Math.max(1, (0.75 * this.attackSpeed()) / CLASS_STYLES[this.cls].tempo) : 1),
      { weapon: g.weapon, offhand: g.offhand && !TWO_HANDED.includes(g.weapon) ? 'shield' : '', combo: this.combo }
    );
    this.hero.auraUpdate(this.now);
    this.hero.traverse((o) => {
      if (o.userData.isHalo) {
        o.position.y = 0.86 + Math.sin(this.now * 2.4) * 0.06;
        o.rotation.z = this.now * 0.9;
      } else if (o.userData.isFlame) {
        o.scale.y = 0.88 + Math.sin(this.now * 14 + o.position.x * 8) * 0.25;
      }
    });

    this.npcs.forEach((n, idx) => {
      n.marker.position.y = 2.65 + Math.sin(this.now * 2.5 + idx) * 0.14;
      n.marker.rotation.y = this.now * 1.4;
      applyClassPose(n.mesh, n.def.cls, 'idle', this.now + idx);
    });

    this.gates.forEach((gt, idx) => {
      gt.ring.rotation.z = this.now * 0.9 + idx;
    });

    for (const e of this.enemies) {
      if (e.act !== 'idle' && this.now - e.t > (e.act === 'hit' ? 0.5 : 4.5)) {
        if (e.hp <= 0) e.hp = e.max;
        e.act = 'idle';
      }
      if (e.isWandering && e.hp > 0 && e !== this.target) {
        e.patrolAngle += dt * 0.4;
        e.mesh.position.x = e.homeX + Math.cos(e.patrolAngle) * e.patrolRadius;
        e.mesh.position.z = e.homeZ + Math.sin(e.patrolAngle) * e.patrolRadius;
        e.mesh.rotation.y = -e.patrolAngle;
      }
      if (e.beast) {
        e.mesh.rotation.z = e.hp <= 0 ? 1.5 : 0;
        e.mesh.position.y = e.act === 'hit' ? 0.3 : Math.sin(this.now * 2) * 0.06;
      } else {
        applyClassPose(e.mesh as RiggedCharacter, e.cls, e.act, e.act === 'idle' ? this.now : this.now - e.t);
      }
    }

    for (let i = this.activeFx.length - 1; i >= 0; i--) {
      const fx = this.activeFx[i];
      const p = (this.now - fx.created) / fx.duration;
      if (p >= 1) {
        disposeObject(fx.group);
        this.activeFx.splice(i, 1);
      } else {
        const s = 1 + p * (fx.kind === 'pillar' ? 0.65 : 2.3);
        fx.group.scale.set(s, fx.kind === 'pillar' ? 1 : s * 0.8, s);
        fx.group.traverse((c) => {
          if (c instanceof THREE.Mesh && c.material instanceof THREE.MeshBasicMaterial) {
            c.material.opacity = (1 - p) * 0.85;
          }
        });
      }
    }

    for (let i = this.pops.length - 1; i >= 0; i--) {
      const o = this.pops[i];
      const k = this.now - o.created;
      o.sprite.position.y += dt * 1.9;
      o.sprite.material.opacity = Math.max(0, 1 - k / 0.85);
      if (k > 0.85) {
        o.sprite.material.map?.dispose();
        o.sprite.material.dispose();
        o.sprite.removeFromParent();
        this.pops.splice(i, 1);
      }
    }

    this.flames.forEach((f, i) => {
      f.scale.y = 1 + Math.sin(this.now * 9 + i) * 0.24;
    });

    this.zoom = THREE.MathUtils.damp(this.zoom, this.zoomGoal, 8, dt);
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    const a = w / h;
    const v = Math.max(this.zoom, (this.zoom * 0.8) / a);
    this.cam.left = -v * a;
    this.cam.right = v * a;
    this.cam.top = v;
    this.cam.bottom = -v;
    this.cam.updateProjectionMatrix();

    const targetY = this.mode === 'TITLE' ? 1.25 : 1.0;
    const titleOffset = this.mode === 'TITLE' ? 1.1 : 0; // Desplaza sutilmente al héroe para lucirse en el lobby estilo MLBB
    this.cam.position.set(
      this.heroPos.x + Math.sin(FIXED_ISO_YAW) * 18 - titleOffset * 0.4,
      12.8,
      this.heroPos.z + Math.cos(FIXED_ISO_YAW) * 18 + titleOffset * 0.4
    );
    this.cam.lookAt(this.heroPos.x - titleOffset * 0.4, targetY, this.heroPos.z + titleOffset * 0.4);

    this.renderer.render(this.scene, this.cam);
    this.frameCount++;

    if (this.now - this.lastFpsSample >= 1) {
      this.fps = Math.round((this.frameCount - this.lastFpsFrames) / (this.now - this.lastFpsSample));
      this.lastFpsFrames = this.frameCount;
      this.lastFpsSample = this.now;
    }

    this.snapAccum += dt;
    if (this.snapAccum >= 0.12) {
      this.snapAccum = 0;
      this.emitSnapshot();
    }

    // Guardado automático continuo
    this.saveAccum += dt;
    if (this.saveAccum >= 8) {
      this.saveAccum = 0;
      this.saveState(true);
    }

    this.scheduleNextFrame();
  }

  private emitSnapshot() {
    this.snapshotActiveHeroToList();
    const zone = WORLD_ZONES[this.zoneId];
    let minDurPct = 100;
    for (const it of Object.values(this.equippedItems)) {
      if (it && it.maxDurability > 0) {
        minDurPct = Math.min(minDurPct, Math.round((it.durability / it.maxDurability) * 100));
      }
    }

    const trDest = this.transition ? WORLD_ZONES[this.transition.toZoneId] : null;

    this.onSnapshot({
      mode: this.mode,
      heroId: this.activeHeroId,
      heroName: this.heroName,
      heroes: this.heroes.map((h) => ({
        id: h.id,
        name: h.name,
        race: h.race,
        baseClass: h.baseClass,
        cls: h.cls,
        specialized: h.specialized,
        level: h.level,
        zoneId: h.zoneId,
        gold: h.gold,
        defeatedCount: h.defeatedCount,
        bagsCollected: h.bagsCollected ?? 0,
      })),
      race: this.race,
      baseClass: this.baseClass,
      cls: this.cls,
      specialized: this.specialized,
      pendingSpecialization: this.level >= 30 && !this.specialized,
      branch: this.branch,
      gear: { ...this.getGear() },
      zoneId: zone.id,
      zone: zone.name,
      zoneTier: zone.tier,
      zoneLevelRange: zone.levelRange,
      zoneHalfSize: zone.halfSize,
      heroX: this.heroPos.x,
      heroZ: this.heroPos.z,
      heroYaw: this.heroYaw,
      hp: Math.round(this.hp),
      maxHp: this.maxHp,
      mana: Math.round(this.mana),
      maxMana: this.maxMana,
      level: this.level,
      xp: this.xp,
      xpNeeded: xpNeededForLevel(this.level),
      gold: this.gold,
      skillPoints: this.skillPoints,
      stats: { ...this.stats },
      inventory: [...this.inventory],
      storage: [...this.storage],
      equippedItems: { ...this.equippedItems },
      supplies: { ...this.supplies },
      minDurabilityPct: minDurPct,
      reputation: { ...this.reputation },
      questState: { ...this.questState },
      discoveredZones: [...this.discoveredZones],
      openedChests: [...this.openedChests],
      bossDefeatedNames: [...this.bossDefeatedNames],
      gates: zone.gates,
      npcs: zone.npcs,
      nearbyNpc: this.getNearbyNpc(),
      nearbyGate: this.getNearbyGate(),
      nearbyChest: this.isNearChest(),
      nearbyBag: this.getNearbyBag(),
      lootBagCount: this.lootBags.length,
      bagsCollected: this.bagsCollected,
      transition: this.transition && trDest
        ? {
            active: true,
            toZoneId: trDest.id,
            toZoneName: trDest.name,
            toTier: trDest.tier,
            toLevelRange: trDest.levelRange,
            progress: Math.min(1, (this.now - this.transition.startedAt) / this.transition.duration),
          }
        : null,
      castingLabel: this.activeCast ? this.activeCast.skill.name : null,
      castProgress: this.activeCast
        ? Math.min(1, (this.now - this.activeCast.startedAt) / this.activeCast.duration)
        : 0,
      message: this.message,
      skills: this.skills,
      cooldowns: this.skillReadyAt.map((ready) => Math.max(0, ready - this.now)),
      racialCooldown: Math.max(0, this.racialReadyAt - this.now),
      hearthCooldown: Math.max(0, this.hearthReadyAt - this.now),
      lockedBranch: this.lockedBranch,
      talentRanks: { ...this.talentRanks },
      inCombat: !!this.target,
      target: this.target
        ? {
            name: this.target.name,
            lv: this.target.lv,
            hp: this.target.hp,
            maxHp: this.target.max,
            isElite: this.target.isElite,
            isBoss: this.target.isBoss,
          }
        : null,
      enemies: this.enemies.map((e) => ({
        x: e.mesh.position.x,
        z: e.mesh.position.z,
        isBoss: e.isBoss,
        isElite: e.isElite,
        alive: e.hp > 0,
      })),
      fps: this.fps,
      muted: asteriaAudio.isMuted(),
      settings: { ...this.settings },
      defeatedCount: this.defeatedCount,
      lastSavedAt: this.lastSavedAt,
    });
  }

  dispose() {
    this.saveState(true);
    this.disposed = true;
    if (this.isTimerId) clearTimeout(this.frameId);
    else cancelAnimationFrame(this.frameId);
    this.cleanupFns.forEach((fn) => fn());
    this.cleanupFns = [];
    this.clearZoneGroup();
    for (const entry of this.remoteMeshes.values()) {
      this.scene.remove(entry.mesh);
      disposeObject(entry.mesh);
    }
    this.remoteMeshes.clear();
    if (this.hero) disposeObject(this.hero);
    this.scene.traverse((obj) => {
      if (obj instanceof THREE.Mesh || obj instanceof THREE.Points) {
        obj.geometry?.dispose();
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        mats.forEach((m) => m?.dispose());
      }
    });
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }
}
