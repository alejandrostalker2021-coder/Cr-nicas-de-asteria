import { PointerEvent as ReactPointerEvent, useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Coins,
  Crown,
  DoorOpen,
  GitBranch,
  Home,
  Map as MapIcon,
  MessageSquare,
  ScrollText,
  Settings,
  Sparkles,
  Swords,
  User,
  Users,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { onAuthStateChanged, User as FirebaseUser } from 'firebase/auth';
import {
  BASE_CLASSES,
  CLASS_STYLES,
  ClassId,
  DEFAULT_GEAR,
  getBranchNames,
  RACES,
  RaceId,
} from './asteria/data';
import { AsteriaEngine, AsteriaSnapshot } from './asteria/engine';
import {
  FactionLeaderboardEntry,
  fetchLeaderboard,
  saveHeroToCloud,
  signInWithGoogle,
  signOutCloud,
  syncFactionScore,
} from './asteria/cloudSync';
import { auth } from './asteria/firebase';
import { aggregateStats, createStarterSupplies } from './asteria/items';
import { AsteriaMultiplayerClient, MultiplayerSnapshot } from './asteria/multiplayer';
import {
  DEFAULT_ASTERIA_SETTINGS,
  DEFAULT_HUD_LAYOUT,
  HudLayout,
  HudLayoutItemId,
  HudLayoutPosition,
} from './asteria/save';
import { RACE_TRAITS } from './asteria/talents';
import { ZONE_TIER_META, ZoneNpcDef } from './asteria/worldZones';
import { AsteriaDrawer, NpcModal, PanelTabId } from './components/AsteriaPanels';
import { LobbyOverlay } from './components/LobbyOverlay';
import { Minimap } from './components/Minimap';
import { MmoPanel } from './components/MmoPanel';
import { SettingsModal } from './components/SettingsModal';
import { PotionIconSvg, SkillIconSvg } from './components/SkillIcons';
import { WorldMapModal } from './components/WorldMapModal';

const INITIAL_SNAP: AsteriaSnapshot = {
  mode: 'TITLE',
  heroId: 'hero_default_1',
  heroName: 'Alba',
  heroes: [],
  race: 'human',
  baseClass: 'guerrero',
  cls: 'Paladín',
  specialized: false,
  pendingSpecialization: false,
  branch: 0,
  gear: DEFAULT_GEAR(),
  zoneId: 'valdoria_pueblo',
  zone: 'Pueblo de Valdoria',
  zoneTier: 'safe',
  zoneLevelRange: 'Nv. 1',
  zoneHalfSize: 34,
  heroX: 0,
  heroZ: 6,
  heroYaw: Math.PI / 4,
  hp: 350,
  maxHp: 350,
  mana: 240,
  maxMana: 240,
  level: 1,
  xp: 0,
  xpNeeded: 249,
  gold: 120,
  skillPoints: 1,
  stats: aggregateStats(1, {}),
  inventory: [],
  storage: [],
  equippedItems: {},
  supplies: createStarterSupplies(),
  minDurabilityPct: 100,
  reputation: { alianza_alba: 50, pacto_ceniza: 0, circulo_velo: 0, forja_juramento: 0 },
  questState: {},
  discoveredZones: ['valdoria_pueblo'],
  openedChests: [],
  bossDefeatedNames: [],
  gates: [],
  npcs: [],
  nearbyNpc: null,
  nearbyGate: null,
  nearbyChest: false,
  nearbyBag: null,
  lootBagCount: 0,
  bagsCollected: 0,
  transition: null,
  castingLabel: null,
  castProgress: 0,
  message: 'Bienvenido a Asteria',
  skills: [],
  cooldowns: [],
  racialCooldown: 0,
  hearthCooldown: 0,
  lockedBranch: null,
  talentRanks: {},
  inCombat: false,
  target: null,
  enemies: [],
  fps: 60,
  muted: false,
  settings: DEFAULT_ASTERIA_SETTINGS(),
  defeatedCount: 0,
  lastSavedAt: Date.now(),
};

const SKILL_HUD_ITEMS: HudLayoutItemId[] = ['skill1', 'skill2', 'skill3', 'skill4', 'skill5', 'skill6'];

export default function App() {
  const appRootRef = useRef<HTMLDivElement | null>(null);
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<AsteriaEngine | null>(null);
  const [snap, setSnap] = useState<AsteriaSnapshot>(INITIAL_SNAP);
  const [mapOpen, setMapOpen] = useState(false);
  const [drawerTab, setDrawerTab] = useState<PanelTabId | null>(null);
  const [activeNpc, setActiveNpc] = useState<ZoneNpcDef | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [hudEditMode, setHudEditMode] = useState(false);
  const [hudLayoutDraft, setHudLayoutDraft] = useState<HudLayout>(DEFAULT_HUD_LAYOUT());
  const [displayModeMessage, setDisplayModeMessage] = useState('');
  const hudDragRef = useRef<{
    id: HudLayoutItemId;
    pointerId: number;
    startX: number;
    startY: number;
    origin: HudLayoutPosition;
    bounds: DOMRect;
  } | null>(null);
  const [mmoOpen, setMmoOpen] = useState(false);
  const [specModalOpen, setSpecModalOpen] = useState(false);
  const [dockOpen, setDockOpen] = useState(true);

  // Firebase Auth & Firestore Persistent World
  const [cloudUser, setCloudUser] = useState<FirebaseUser | null>(null);
  const [cloudSyncing, setCloudSyncing] = useState(false);
  const [cloudStatus, setCloudStatus] = useState('Inicia sesión para respaldar tus héroes y sumar puntos en la guerra de facciones.');
  const [leaderboard, setLeaderboard] = useState<FactionLeaderboardEntry[]>([]);
  const lastCloudSyncRef = useRef(0);

  // Real-time WebSocket multiplayer
  const mpRef = useRef<AsteriaMultiplayerClient | null>(null);
  const [mpSnap, setMpSnap] = useState<MultiplayerSnapshot>({
    connected: false,
    clientId: null,
    playersOnline: 1,
    zonePlayers: [],
    chatMessages: [],
    worldBoss: {
      name: 'Dragón de Asteria',
      zoneId: 'herida_astral',
      hp: 12000,
      maxHp: 12000,
      respawnAt: 0,
      lastHitBy: '',
    },
    liveFactionHits: {},
    lastWorldEvent: null,
  });

  const padRef = useRef<HTMLDivElement | null>(null);
  const knobRef = useRef<HTMLDivElement | null>(null);
  const touchRef = useRef<Map<number, [number, number]>>(new Map());
  const pinchDistRef = useRef(0);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;
    const engine = new AsteriaEngine(mount, (next) => {
      setSnap(next);
    });
    engineRef.current = engine;

    const mp = new AsteriaMultiplayerClient();
    mpRef.current = mp;
    const unsubMp = mp.subscribe((nextMp) => {
      setMpSnap(nextMp);
      engine.syncRemotePlayers(nextMp.zonePlayers);
    });
    engine.setWorldBossDamageCallback((dmg) => {
      mp.reportWorldBossDamage(dmg);
    });

    return () => {
      unsubMp();
      mp.dispose();
      mpRef.current = null;
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  // Sync player presence over WebSocket (throttled inside client)
  useEffect(() => {
    if (!mpRef.current) return;
    mpRef.current.joinOrSync({
      name: snap.heroName,
      race: snap.race,
      cls: snap.cls,
      faction: RACES[snap.race].faction,
      level: snap.level,
      zoneId: snap.zoneId,
      x: snap.heroX,
      z: snap.heroZ,
      yaw: snap.heroYaw,
    });
  }, [snap.heroName, snap.race, snap.cls, snap.level, snap.zoneId, snap.heroX, snap.heroZ, snap.heroYaw]);

  // Firebase Auth readiness listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (u) => {
      setCloudUser(u);
      if (u) {
        setCloudStatus(`Conectado · ${u.emailVerified ? 'Cuenta verificada' : 'Verifica tu correo'}`);
        try {
          const rows = await fetchLeaderboard(20);
          setLeaderboard(rows);
        } catch {
          // Handled inside cloudSync helper / ErrorBoundary if fatal
        }
      } else {
        setCloudStatus('Modo local activo. Inicia sesión con Google para sincronizar en la nube.');
      }
    });
    return unsub;
  }, []);

  const handleCloudSignIn = async () => {
    try {
      setCloudSyncing(true);
      const user = await signInWithGoogle();
      setCloudUser(user);
      if (engineRef.current) {
        const hero = engineRef.current.getActiveHeroProfile();
        await saveHeroToCloud(user, hero);
        await syncFactionScore(user, hero);
      }
      const rows = await fetchLeaderboard(20);
      setLeaderboard(rows);
      setCloudStatus('Sincronizado con Firestore.');
    } catch (err) {
      setCloudStatus(err instanceof Error ? `No se pudo conectar: ${err.message}` : 'Inicio de sesión cancelado.');
    } finally {
      setCloudSyncing(false);
    }
  };

  const handleCloudSignOut = async () => {
    await signOutCloud();
    setCloudUser(null);
    setCloudStatus('Sesión cerrada. El guardado local sigue activo.');
  };

  const handleSyncNow = async () => {
    if (!cloudUser || !engineRef.current) return;
    try {
      setCloudSyncing(true);
      const hero = engineRef.current.getActiveHeroProfile();
      await saveHeroToCloud(cloudUser, hero);
      await syncFactionScore(cloudUser, hero);
      const rows = await fetchLeaderboard(20);
      setLeaderboard(rows);
      lastCloudSyncRef.current = Date.now();
      setCloudStatus(`Última sincronización: ${new Date().toLocaleTimeString()}`);
    } catch (err) {
      setCloudStatus(err instanceof Error ? err.message : 'Error al sincronizar.');
    } finally {
      setCloudSyncing(false);
    }
  };

  const handleRefreshLeaderboard = async () => {
    if (!cloudUser) return;
    try {
      const rows = await fetchLeaderboard(20);
      setLeaderboard(rows);
    } catch {
      // ignore transient network failure
    }
  };

  // Respaldo automático en Firestore cada 30s tras progresar (solo si hay sesión iniciada)
  useEffect(() => {
    if (!cloudUser || !engineRef.current) return;
    const now = Date.now();
    if (now - lastCloudSyncRef.current < 30_000) return;
    lastCloudSyncRef.current = now;
    const hero = engineRef.current.getActiveHeroProfile();
    void saveHeroToCloud(cloudUser, hero).then(() => syncFactionScore(cloudUser, hero)).catch(() => {
      // Keep local play uninterrupted if offline/quota
    });
  }, [cloudUser, snap.level, snap.defeatedCount, snap.zoneId, snap.bossDefeatedNames.length]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const eng = engineRef.current;
      if (!eng) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      const k = e.key.toLowerCase();

      if (snap.mode === 'TITLE' && e.key === 'Enter') {
        e.preventDefault();
        eng.setMode('PLAYING');
        return;
      }
      if (k === 'm') {
        setMapOpen((v) => !v);
        setDrawerTab(null);
        setSettingsOpen(false);
        return;
      }
      if (k === 'c' || k === 'i') {
        setDrawerTab((v) => (v === 'inventory' ? null : 'inventory'));
        setMapOpen(false);
        setSettingsOpen(false);
        return;
      }
      if (k === 'e' && snap.mode === 'PLAYING') {
        const npc = eng.interactNearby();
        if (npc) setActiveNpc(npc);
        return;
      }
      if (k === 'h') {
        setDockOpen((v) => !v);
        return;
      }
      if (e.key === 'Escape') {
        setMapOpen(false);
        setDrawerTab(null);
        setSettingsOpen(false);
        setActiveNpc(null);
        setSpecModalOpen(false);
        return;
      }
      if (snap.mode === 'PLAYING') {
        if (k === '1') eng.castSkill(0);
        else if (k === '2') eng.castSkill(1);
        else if (k === '3') eng.castSkill(2);
        else if (k === '4') eng.castSkill(3);
        else if (k === '5') eng.castSkill(4);
        else if (k === '6') eng.castSkill(5);
        else if (k === 'r') eng.castRacialSkill();
        else if (k === 't') openTab('talents');
        else if (k === ' ') {
          e.preventDefault();
          eng.engageBasicAttack();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [snap.mode]);

  const handleMountPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    touchRef.current.set(e.pointerId, [e.clientX, e.clientY]);
    pinchDistRef.current = 0;
  };
  const handleMountPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const prev = touchRef.current.get(e.pointerId);
    if (!prev) return;
    if (touchRef.current.size === 1 && snap.mode === 'TITLE') {
      engineRef.current?.rotateHeroPreview(e.clientX - prev[0]);
    }
    touchRef.current.set(e.pointerId, [e.clientX, e.clientY]);
    if (touchRef.current.size === 2) {
      const pts = Array.from(touchRef.current.values());
      const d = Math.hypot(pts[0][0] - pts[1][0], pts[0][1] - pts[1][1]);
      if (pinchDistRef.current && d) {
        engineRef.current?.setZoom(snap.settings.zoom * (pinchDistRef.current / d));
      }
      pinchDistRef.current = d;
    }
  };
  const handleMountPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    touchRef.current.delete(e.pointerId);
    pinchDistRef.current = 0;
  };
  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    engineRef.current?.setZoom(snap.settings.zoom * (e.deltaY > 0 ? 1.1 : 0.9));
  };

  const updateJoystick = (clientX: number, clientY: number) => {
    const pad = padRef.current;
    const knob = knobRef.current;
    if (!pad || !knob) return;
    const r = pad.getBoundingClientRect();
    const rx = ((clientX - r.left) / r.width) * 2 - 1;
    const ry = ((clientY - r.top) / r.height) * 2 - 1;
    const d = Math.max(1, Math.hypot(rx, ry));
    const nx = rx / d;
    const ny = ry / d;
    knob.style.transform = `translate(${nx * 30}px, ${ny * 30}px)`;
    engineRef.current?.setMoveVector(nx, ny);
  };
  const releaseJoystick = () => {
    if (knobRef.current) knobRef.current.style.transform = '';
    engineRef.current?.setMoveVector(0, 0);
  };

  const beginHudDrag = (id: HudLayoutItemId, event: ReactPointerEvent<HTMLElement>) => {
    if (!hudEditMode) return;
    event.preventDefault();
    event.stopPropagation();
    event.currentTarget.setPointerCapture(event.pointerId);
    hudDragRef.current = {
      id,
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      origin: hudLayoutDraft[id] ?? DEFAULT_HUD_LAYOUT()[id],
      bounds: event.currentTarget.getBoundingClientRect(),
    };
  };

  const getHudDragPosition = (
    drag: NonNullable<typeof hudDragRef.current>,
    event: ReactPointerEvent<HTMLElement>,
  ): HudLayoutPosition => {
    const deltaX = Math.max(
      -drag.bounds.left,
      Math.min(window.innerWidth - drag.bounds.right, event.clientX - drag.startX),
    );
    const deltaY = Math.max(
      -drag.bounds.top,
      Math.min(window.innerHeight - drag.bounds.bottom, event.clientY - drag.startY),
    );
    return {
      x: drag.origin.x + (deltaX / Math.max(1, window.innerWidth)) * 100,
      y: drag.origin.y + (deltaY / Math.max(1, window.innerHeight)) * 100,
    };
  };

  const moveHudItem = (id: HudLayoutItemId, event: ReactPointerEvent<HTMLElement>) => {
    const drag = hudDragRef.current;
    if (!hudEditMode || !drag || drag.id !== id || drag.pointerId !== event.pointerId) return;
    const position = getHudDragPosition(drag, event);
    setHudLayoutDraft((layout) => ({ ...layout, [id]: position }));
  };

  const finishHudDrag = (id: HudLayoutItemId, event: ReactPointerEvent<HTMLElement>) => {
    const drag = hudDragRef.current;
    if (!hudEditMode || !drag || drag.id !== id || drag.pointerId !== event.pointerId) return;
    const position = getHudDragPosition(drag, event);
    const nextLayout = { ...hudLayoutDraft, [id]: position };
    setHudLayoutDraft(nextLayout);
    hudDragRef.current = null;
    engineRef.current?.updateSettings({ hudLayout: nextLayout });
  };

  const hudDragHandlers = (id: HudLayoutItemId) => ({
    onPointerDown: (event: ReactPointerEvent<HTMLElement>) => beginHudDrag(id, event),
    onPointerMove: (event: ReactPointerEvent<HTMLElement>) => moveHudItem(id, event),
    onPointerUp: (event: ReactPointerEvent<HTMLElement>) => finishHudDrag(id, event),
    onPointerCancel: (event: ReactPointerEvent<HTMLElement>) => finishHudDrag(id, event),
  });

  const hudItemStyle = (id: HudLayoutItemId) => {
    const position = (hudEditMode ? hudLayoutDraft : snap.settings.hudLayout)?.[id] ?? DEFAULT_HUD_LAYOUT()[id];
    return { translate: `${position.x}vw ${position.y}vh` };
  };

  const startGame = async () => {
    const notices: string[] = [];
    if (window.matchMedia('(max-width: 768px), (pointer: coarse)').matches) {
      try {
        if (!document.fullscreenElement) {
          await appRootRef.current?.requestFullscreen();
        }
      } catch {
        notices.push('El navegador no permitió activar pantalla completa; puedes seguir jugando.');
      }

      try {
        const orientation = window.screen.orientation;
        if (typeof orientation?.lock === 'function') {
          await orientation.lock('landscape');
        } else {
          notices.push('Gira el celular para jugar en horizontal.');
        }
      } catch {
        notices.push('Gira el celular para jugar en horizontal; el navegador no permite bloquear la orientación.');
      }
    }
    engineRef.current?.setMode('PLAYING');
    setDisplayModeMessage(notices.join(' '));
  };

  const enableHudEditor = () => {
    setHudLayoutDraft({
      ...DEFAULT_HUD_LAYOUT(),
      ...snap.settings.hudLayout,
    });
    setHudEditMode(true);
    setSettingsOpen(false);
    if (snap.mode === 'TITLE') void startGame();
  };

  const resetHudLayout = () => {
    const layout = DEFAULT_HUD_LAYOUT();
    setHudLayoutDraft(layout);
    engineRef.current?.updateSettings({ hudLayout: layout });
  };

  const branches = getBranchNames(snap.cls);
  const visibleSkillCount = Math.min(snap.settings.skillsCount, snap.skills.length);
  const skillButtons = snap.skills.slice(0, visibleSkillCount);
  const currentTier = ZONE_TIER_META[snap.zoneTier];
  const baseClassInfo = BASE_CLASSES[snap.baseClass];
  const raceTrait = RACE_TRAITS[snap.race];
  const potionsOnRight = snap.settings.potionsSide !== 'left';
  const minimapOnLeft = snap.settings.minimapSide === 'left';
  const joystickOnRight = snap.settings.joystickSide === 'right';
  const compactDock = snap.settings.compactDock === 1;
  const racialCd = Math.ceil(snap.racialCooldown);
  const hearthCd = Math.ceil(snap.hearthCooldown);

  const openTab = (tab: PanelTabId) => {
    setDrawerTab((v) => (v === tab ? null : tab));
    setMapOpen(false);
    setSettingsOpen(false);
  };

  const tr = snap.transition;
  const trOpacity = tr ? (tr.progress < 0.5 ? tr.progress * 2 : (1 - tr.progress) * 2) : 0;

  return (
    <div ref={appRootRef} className="relative h-[100dvh] w-screen overflow-hidden bg-[#0A1322] text-[#F4EFE1]">
      {/* Viewport 3D N64 / Zelda OoT — Terreno isométrico fijo */}
      <div
        ref={mountRef}
        onPointerDown={handleMountPointerDown}
        onPointerMove={handleMountPointerMove}
        onPointerUp={handleMountPointerUp}
        onPointerCancel={handleMountPointerUp}
        onWheel={handleWheel}
        className={`absolute inset-0 ${snap.mode === 'TITLE' ? 'cursor-grab active:cursor-grabbing' : 'cursor-default'}`}
      />

      {/* LOBBY / ZONA PERSONAL ESTILO MLBB */}
      {snap.mode === 'TITLE' && (
        <LobbyOverlay
          snap={snap}
          engine={engineRef.current}
          onlineCount={mpSnap.playersOnline}
          onOpenMmo={() => setMmoOpen(true)}
          onOpenSettings={() => setSettingsOpen(true)}
          onOpenMap={() => setMapOpen(true)}
          onOpenDrawer={(tab) => openTab(tab)}
          onStartGame={() => void startGame()}
        />
      )}

      {/* HUD DE JUEGO */}
      {snap.mode === 'PLAYING' && (
        <div
          className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between p-2 sm:p-3.5 asteria-hud-pad origin-center"
          style={{ opacity: snap.settings.hudOpacity }}
          onClickCapture={(event) => {
            if (hudEditMode) {
              event.preventDefault();
              event.stopPropagation();
            }
          }}
        >
          {/* Top Perimeter */}
          <div className={`flex items-start justify-between gap-2 ${minimapOnLeft ? 'flex-row-reverse' : ''}`}>
            <div
              className="flex flex-col sm:flex-row items-start gap-2"
              style={{
                transform: `scale(${snap.settings.hudScale})`,
                transformOrigin: minimapOnLeft ? 'top right' : 'top left',
              }}
            >
              {/* Unit Frame */}
              <div
                {...hudDragHandlers('playerFrame')}
                style={hudItemStyle('playerFrame')}
                className={`pointer-events-auto asteria-unit-frame min-w-[214px] max-w-[280px] bg-[#0B172A]/92 border rounded-lg p-2.5 shadow-[0_6px_18px_rgba(0,0,0,0.45)] ${
                  hudEditMode ? 'border-dashed border-[#F5D680] cursor-move ring-2 ring-[#F5D680]/50' : 'border-[#4B74A6]/70'
                }`}
              >
                <div className="flex items-baseline justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => openTab('character')}
                    className="text-xs font-bold text-[#F5D680] hover:text-white truncate cursor-pointer text-left"
                    style={{ fontFamily: 'var(--font-display)' }}
                  >
                    {snap.heroName} · {snap.cls}
                  </button>
                  <span className="text-[11px] font-mono text-[#7DC4FF] shrink-0">Nv. {snap.level}</span>
                </div>
                <div className="mt-1.5 space-y-1">
                  <div className="h-2.5 rounded-sm bg-[#2A1414] overflow-hidden border border-black/50">
                    <div
                      className="h-full bg-gradient-to-r from-[#2D7A3F] to-[#4FBF5E] transition-[width] duration-150"
                      style={{ width: `${(snap.hp / Math.max(1, snap.maxHp)) * 100}%` }}
                    />
                  </div>
                  <div className="h-2 rounded-sm bg-[#121B2E] overflow-hidden border border-black/50">
                    <div
                      className="h-full bg-gradient-to-r from-[#215AA6] to-[#4DA6FF] transition-[width] duration-150"
                      style={{ width: `${(snap.mana / Math.max(1, snap.maxMana)) * 100}%` }}
                    />
                  </div>
                  {snap.settings.showXpBar === 1 && (
                    <div className="h-1 rounded-sm bg-[#1E1A12] overflow-hidden">
                      <div
                        className="h-full bg-[#E8B84E]"
                        style={{ width: `${Math.min(100, (snap.xp / Math.max(1, snap.xpNeeded)) * 100)}%` }}
                      />
                    </div>
                  )}
                </div>
                <div className="mt-1.5 flex items-center justify-between text-[10px] text-[#C4D6EE] gap-2">
                  <span className="truncate">{snap.message}</span>
                  <span className="font-mono text-[#F5D680] shrink-0">{snap.gold}o</span>
                </div>
                <div className="mt-1 flex items-center justify-between text-[10px] gap-2">
                  <span style={{ color: currentTier.text }}>{currentTier.shortLabel} · {snap.zoneLevelRange}</span>
                  {snap.minDurabilityPct < 45 && (
                    <span className="text-[#F87171] font-semibold">Durab. {snap.minDurabilityPct}%</span>
                  )}
                  {(snap.settings.speedCounter !== 'off' || snap.settings.showFps === 1) && (
                    <span className="font-mono text-[#7DC4FF]">
                      {snap.settings.speedCounter === 'speed'
                        ? `${Math.min(100, Math.round((snap.fps / snap.settings.fps) * 100))}%`
                        : snap.settings.speedCounter === 'both'
                        ? `${snap.fps} FPS · ${Math.min(100, Math.round((snap.fps / snap.settings.fps) * 100))}%`
                        : `${snap.fps} FPS`}
                    </span>
                  )}
                </div>
              </div>

              {/* Target Frame (Bloqueo persistente con botón X para deseleccionar) */}
              {snap.target && (
                <div className="pointer-events-auto min-w-[190px] bg-[#1E1212]/92 border border-[#C94338]/75 rounded-lg p-2.5 shadow-[0_6px_18px_rgba(0,0,0,0.45)]">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[#FFD2CC] truncate">
                      {snap.target.isBoss ? '★ ' : snap.target.isElite ? '◆ ' : ''}
                      {snap.target.name}
                    </span>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="text-[10px] font-mono text-[#FF9B90]">Nv. {snap.target.lv}</span>
                      <button
                        type="button"
                        onClick={() => engineRef.current?.clearTarget()}
                        aria-label="Soltar objetivo"
                        title="Soltar objetivo"
                        className="h-5 w-5 rounded bg-[#3B1818] hover:bg-[#5A2424] border border-[#C94338]/60 text-[#FFD2CC] flex items-center justify-center cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                  <div className="mt-1.5 h-2.5 rounded-sm bg-[#3B1212] overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-[#A6241C] to-[#E6493C] transition-[width] duration-150"
                      style={{ width: `${Math.max(0, (snap.target.hp / snap.target.maxHp) * 100)}%` }}
                    />
                  </div>
                  <span className="mt-1 block text-[10px] font-mono text-[#E8B8B0]">
                    {snap.target.hp} / {snap.target.maxHp} · Fijado
                  </span>
                </div>
              )}

              {/* Especialización Nv. 30 Ready Banner */}
              {snap.pendingSpecialization && (
                <button
                  type="button"
                  onClick={() => setSpecModalOpen(true)}
                  className="pointer-events-auto px-3.5 py-2 rounded-lg bg-[#2C200E] border-2 border-[#F5D680] text-[#FFE8A6] text-xs font-bold flex items-center gap-1.5 shadow-[0_6px_20px_rgba(0,0,0,0.55)] cursor-pointer"
                >
                  <Crown className="w-4 h-4 text-[#F5D680]" />
                  ¡Dividir clase Nv. 30!
                </button>
              )}
            </div>

            {/* Top-Right Minimap + Quick Lobby/Mute Buttons */}
            <div
              {...hudDragHandlers('minimap')}
              className={`flex items-start gap-1.5 sm:gap-2 asteria-minimap-scale ${
                hudEditMode ? 'pointer-events-auto rounded-lg ring-2 ring-dashed ring-[#F5D680]/75 cursor-move' : ''
              }`}
              style={{ transform: `scale(${snap.settings.hudScale})`, transformOrigin: 'top right', ...hudItemStyle('minimap') }}
            >
              <button
                type="button"
                onClick={() => engineRef.current?.setMode('TITLE')}
                title="Volver al Lobby"
                className="pointer-events-auto h-9 w-9 rounded-full bg-[#0B172A]/90 border border-[#4B74A6]/60 flex items-center justify-center text-[#BFD9F5] hover:text-white cursor-pointer"
              >
                <Home className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => engineRef.current?.toggleMute()}
                aria-label={snap.muted ? 'Activar sonido' : 'Silenciar'}
                className="pointer-events-auto h-9 w-9 rounded-full bg-[#0B172A]/90 border border-[#4B74A6]/60 flex items-center justify-center text-[#BFD9F5] hover:text-white cursor-pointer"
              >
                {snap.muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </button>
              <Minimap
                baseMapCanvas={engineRef.current?.getMapCanvas() ?? null}
                heroX={snap.heroX}
                heroZ={snap.heroZ}
                heroYaw={snap.heroYaw}
                zone={snap.zone}
                zoneTier={snap.zoneTier}
                zoneLevelRange={snap.zoneLevelRange}
                zoneHalfSize={snap.zoneHalfSize}
                enemies={snap.enemies}
                gates={snap.gates}
                npcs={snap.npcs}
                onOpenWorldMap={() => {
                  setMapOpen(true);
                  setDrawerTab(null);
                  setSettingsOpen(false);
                }}
              />
            </div>
          </div>

          {/* Center Contextual Prompts (Bolsita de dinero, NPC de bar/caravana, cofre, compuerta) */}
          <div className="pointer-events-none flex flex-col items-center gap-2">
            {snap.castingLabel && (
              <div className="w-[220px] bg-[#0B172A]/92 border border-[#E8B84E]/75 rounded-lg px-3 py-1.5">
                <div className="text-[11px] text-[#FFE8B0] font-semibold text-center truncate">{snap.castingLabel}</div>
                <div className="mt-1 h-1.5 rounded bg-black/50 overflow-hidden">
                  <div className="h-full bg-[#E8B84E]" style={{ width: `${snap.castProgress * 100}%` }} />
                </div>
              </div>
            )}

            {snap.nearbyBag && (
              <button
                type="button"
                onClick={() => engineRef.current?.collectLootBag(snap.nearbyBag!.id)}
                className="pointer-events-auto px-4 py-2 rounded-lg bg-[#2B200D] border-2 text-[#FFE8B0] text-xs font-semibold flex items-center gap-2 shadow-[0_8px_24px_rgba(0,0,0,0.65)] cursor-pointer"
                style={{ borderColor: snap.nearbyBag.rarityColor }}
              >
                <Coins className="w-4 h-4 text-[#F5D680]" />
                Recoger bolsita: +{snap.nearbyBag.gold}o
                {snap.nearbyBag.itemName ? ` · ${snap.nearbyBag.itemName}` : ''} [E]
              </button>
            )}

            {snap.nearbyNpc && !snap.nearbyBag && (
              <button
                type="button"
                onClick={() => setActiveNpc(snap.nearbyNpc)}
                className="pointer-events-auto px-4 py-2 rounded-lg bg-[#162742] border-2 border-[#E8B84E] text-[#FFE8B0] text-xs font-semibold flex items-center gap-2 shadow-[0_8px_24px_rgba(0,0,0,0.65)] cursor-pointer"
              >
                <MessageSquare className="w-4 h-4" />
                {snap.nearbyNpc.name} ({snap.nearbyNpc.title}) [E]
              </button>
            )}

            {snap.nearbyChest && !snap.nearbyNpc && !snap.nearbyBag && (
              <button
                type="button"
                onClick={() => engineRef.current?.openDungeonChest()}
                className="pointer-events-auto px-4 py-2 rounded-lg bg-[#261E14] border-2 border-[#FFD95E] text-[#FFE8B0] text-xs font-semibold flex items-center gap-2 shadow-[0_8px_24px_rgba(0,0,0,0.65)] cursor-pointer"
              >
                <Sparkles className="w-4 h-4" />
                Abrir Cofre del Arquitecto [E]
              </button>
            )}

            {snap.nearbyGate && !snap.nearbyNpc && !snap.nearbyChest && !snap.nearbyBag && (
              <button
                type="button"
                onClick={() => engineRef.current?.triggerGate(snap.nearbyGate!)}
                className="pointer-events-auto px-4 py-2 rounded-lg bg-[#102038] border border-[#7DC4FF] text-[#EAF2FF] text-xs font-semibold flex items-center gap-2 shadow-[0_8px_24px_rgba(0,0,0,0.65)] cursor-pointer"
              >
                <DoorOpen className="w-4 h-4 text-[#7DC4FF]" />
                Ir a {snap.nearbyGate.label} [E]
              </button>
            )}
          </div>

          {/* Bottom Controls */}
          <div className={`flex items-end justify-between gap-2 relative ${joystickOnRight ? 'flex-row-reverse' : ''}`}>
            {/* Joystick (+ Pociones si el usuario las movió a la IZQUIERDA) */}
            <div className="flex items-end gap-2 asteria-joystick-scale">
              <div
                ref={padRef}
                onPointerDown={(e) => {
                  if (hudEditMode) {
                    beginHudDrag('joystick', e);
                    return;
                  }
                  e.currentTarget.setPointerCapture(e.pointerId);
                  updateJoystick(e.clientX, e.clientY);
                }}
                onPointerMove={(e) => {
                  if (hudEditMode) {
                    moveHudItem('joystick', e);
                    return;
                  }
                  if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                    updateJoystick(e.clientX, e.clientY);
                  }
                }}
                onPointerUp={(e) => {
                  if (hudEditMode) {
                    finishHudDrag('joystick', e);
                    return;
                  }
                  releaseJoystick();
                }}
                onPointerCancel={(e) => {
                  if (hudEditMode) {
                    finishHudDrag('joystick', e);
                    return;
                  }
                  releaseJoystick();
                }}
                style={{
                  width: `${98 * snap.settings.joystickSize}px`,
                  height: `${98 * snap.settings.joystickSize}px`,
                  ...hudItemStyle('joystick'),
                }}
                className={`pointer-events-auto rounded-full bg-[#0B172A]/78 border-2 flex items-center justify-center shrink-0 ${
                  hudEditMode ? 'border-dashed border-[#F5D680] ring-2 ring-[#F5D680]/50 cursor-move' : 'border-[#4B74A6]/70 cursor-pointer'
                }`}
                aria-label="Joystick de movimiento"
              >
                <div
                  ref={knobRef}
                  className="h-9 w-9 sm:h-10 sm:w-10 rounded-full bg-[#E8B84E] border border-[#FFF0C8]/75 shadow-[0_2px_8px_rgba(0,0,0,0.5)] pointer-events-none"
                />
              </div>

              {!potionsOnRight && (
                <div
                  {...hudDragHandlers('potions')}
                  style={hudItemStyle('potions')}
                  className={`pointer-events-auto flex flex-col gap-1.5 pb-1 ${
                    hudEditMode ? 'rounded-lg ring-2 ring-dashed ring-[#F5D680]/75 cursor-move' : ''
                  }`}
                >
                  <button
                    type="button"
                    disabled={(snap.supplies.pocion_vida ?? 0) <= 0}
                    onPointerDown={() => {
                      if (!hudEditMode) engineRef.current?.useSupply('pocion_vida');
                    }}
                    title="Poción de Vida (+150 HP)"
                    className="h-10 px-2 rounded-lg bg-[#2A1414]/92 border border-[#EF4444]/75 disabled:opacity-45 text-[10px] font-mono text-[#FECACA] flex items-center gap-1 cursor-pointer"
                  >
                    <PotionIconSvg id="pocion_vida" className="w-5 h-5" />
                    <span>{snap.supplies.pocion_vida ?? 0}</span>
                  </button>
                  <button
                    type="button"
                    disabled={(snap.supplies.pocion_mana ?? 0) <= 0}
                    onPointerDown={() => {
                      if (!hudEditMode) engineRef.current?.useSupply('pocion_mana');
                    }}
                    title="Poción de Maná (+120 MP)"
                    className="h-10 px-2 rounded-lg bg-[#101F3A]/92 border border-[#3B82F6]/75 disabled:opacity-45 text-[10px] font-mono text-[#BFDBFE] flex items-center gap-1 cursor-pointer"
                  >
                    <PotionIconSvg id="pocion_mana" className="w-5 h-5" />
                    <span>{snap.supplies.pocion_mana ?? 0}</span>
                  </button>
                </div>
              )}
            </div>

            {/* Bottom-Center Dock */}
            <div
              {...hudDragHandlers('mainDock')}
              style={hudItemStyle('mainDock')}
              className={`pointer-events-auto hidden 2xl:flex flex-col items-center gap-1 ${
                hudEditMode ? 'rounded-lg ring-2 ring-dashed ring-[#F5D680]/75 cursor-move' : ''
              }`}
            >
              <button
                type="button"
                onClick={() => setDockOpen((v) => !v)}
                className="px-3 py-0.5 rounded-t-md bg-[#0B172A]/90 border border-b-0 border-[#4B74A6]/50 text-[10px] text-[#7DC4FF] flex items-center gap-1 cursor-pointer"
              >
                {dockOpen ? <ChevronDown className="w-3 h-3" /> : <ChevronUp className="w-3 h-3" />}
                {dockOpen ? 'Ocultar' : 'Barra'}
              </button>
              {dockOpen && (
                <div className="flex items-center gap-1.5 bg-[#0B172A]/92 border border-[#4B74A6]/60 rounded-xl px-2 py-1.5 shadow-[0_8px_24px_rgba(0,0,0,0.5)]">
                  {!compactDock && (
                    <>
                      <select
                        aria-label="Raza"
                        value={snap.race}
                        onChange={(e) => engineRef.current?.setRace(e.target.value as RaceId)}
                        className="bg-[#122645] text-[#F4EFE1] text-xs border border-[#4B74A6]/45 rounded-md px-2 py-1.5 cursor-pointer"
                      >
                        {Object.values(RACES).map((r) => (
                          <option key={r.id} value={r.id}>{r.name}</option>
                        ))}
                      </select>
                      <select
                        aria-label="Clase"
                        value={snap.cls}
                        onChange={(e) => engineRef.current?.setClass(e.target.value as ClassId)}
                        className="bg-[#122645] text-[#F4EFE1] text-xs border border-[#4B74A6]/45 rounded-md px-2 py-1.5 cursor-pointer"
                      >
                        {Object.keys(CLASS_STYLES).map((c) => (
                          <option key={c} value={c}>{c}</option>
                        ))}
                      </select>
                      <select
                        aria-label="Rama"
                        value={snap.branch}
                        onChange={(e) => engineRef.current?.setBranch(Number(e.target.value))}
                        className="bg-[#122645] text-[#F4EFE1] text-xs border border-[#4B74A6]/45 rounded-md px-2 py-1.5 cursor-pointer"
                      >
                        {branches.map((b, i) => (
                          <option key={b} value={i}>{b}</option>
                        ))}
                      </select>
                      <div className="h-5 w-px bg-[#4B74A6]/35 mx-0.5" />
                    </>
                  )}
                  <button
                    type="button"
                    onClick={() => openTab('character')}
                    className="px-2 py-1.5 rounded-md bg-[#122645] hover:bg-[#1D3B68] border border-[#4B74A6]/45 text-xs text-[#EAF2FF] flex items-center gap-1 cursor-pointer"
                  >
                    <User className="w-3.5 h-3.5 text-[#7DC4FF]" /> {!compactDock && 'Héroe'}
                  </button>
                  <button
                    type="button"
                    onClick={() => openTab('talents')}
                    className="px-2 py-1.5 rounded-md bg-[#122645] hover:bg-[#1D3B68] border border-[#4B74A6]/45 text-xs text-[#EAF2FF] flex items-center gap-1 cursor-pointer"
                  >
                    <GitBranch className="w-3.5 h-3.5 text-[#4ADE80]" /> {!compactDock && 'Talentos'}
                  </button>
                  <button
                    type="button"
                    onClick={() => openTab('quests')}
                    className="px-2 py-1.5 rounded-md bg-[#122645] hover:bg-[#1D3B68] border border-[#4B74A6]/45 text-xs text-[#EAF2FF] flex items-center gap-1 cursor-pointer"
                  >
                    <ScrollText className="w-3.5 h-3.5 text-[#F5D680]" /> {!compactDock && 'Misiones'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMapOpen(true);
                      setDrawerTab(null);
                      setSettingsOpen(false);
                    }}
                    className="px-2 py-1.5 rounded-md bg-[#122645] hover:bg-[#1D3B68] border border-[#4B74A6]/45 text-xs text-[#EAF2FF] flex items-center gap-1 cursor-pointer"
                  >
                    <MapIcon className="w-3.5 h-3.5 text-[#7DC4FF]" /> {!compactDock && 'Mapa'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMmoOpen(true);
                      setDrawerTab(null);
                      setMapOpen(false);
                      setSettingsOpen(false);
                    }}
                    className="px-2 py-1.5 rounded-md bg-[#122645] hover:bg-[#1D3B68] border border-[#4ADE80]/50 text-xs text-[#EAF2FF] flex items-center gap-1 cursor-pointer"
                  >
                    <Users className="w-3.5 h-3.5 text-[#4ADE80]" /> {!compactDock && `Mundo (${mpSnap.playersOnline})`}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSettingsOpen(true);
                      setDrawerTab(null);
                    }}
                    className="px-2 py-1.5 rounded-md bg-[#122645] hover:bg-[#1D3B68] border border-[#4B74A6]/45 text-xs text-[#EAF2FF] flex items-center gap-1 cursor-pointer"
                  >
                    <Settings className="w-3.5 h-3.5 text-[#7DC4FF]" /> {!compactDock && 'Ajustes'}
                  </button>
                  {/* Botón Regreso a casa en esquina derecha de la barra inferior */}
                  <button
                    type="button"
                    disabled={hearthCd > 0}
                    onClick={() => engineRef.current?.hearthstoneHome()}
                    title={`Regreso a casa (${RACES[snap.race].faction})`}
                    className="px-2 py-1.5 rounded-md bg-[#1B3358] hover:bg-[#24467A] disabled:opacity-55 border border-[#E8B84E]/70 text-xs text-[#FFE8B0] flex items-center gap-1 cursor-pointer ml-0.5"
                  >
                    <SkillIconSvg icon="home" className="w-4 h-4" />
                    <span className="font-mono">{hearthCd > 0 ? `${hearthCd}s` : compactDock ? '' : 'Casa'}</span>
                  </button>
                </div>
              )}
            </div>

            {/* Bottom-Right Cluster: Pociones (DERECHA por defecto) + 6 habilidades SVG + Racial + Ataque + Regreso a casa móvil */}
            <div
              className="pointer-events-auto flex items-end gap-2 asteria-skills-scale shrink-0"
              style={{ transform: `scale(${snap.settings.hudScale})`, transformOrigin: 'bottom right' }}
            >
              {potionsOnRight && (
                <div
                  {...hudDragHandlers('potions')}
                  style={hudItemStyle('potions')}
                  className={`flex flex-col gap-1.5 pb-1 ${
                    hudEditMode ? 'rounded-lg ring-2 ring-dashed ring-[#F5D680]/75 cursor-move' : ''
                  }`}
                >
                  <button
                    type="button"
                    disabled={(snap.supplies.pocion_vida ?? 0) <= 0}
                    onPointerDown={() => {
                      if (!hudEditMode) engineRef.current?.useSupply('pocion_vida');
                    }}
                    title="Poción de Vida (+150 HP)"
                    className="h-10 px-2 rounded-lg bg-[#2A1414]/92 border border-[#EF4444]/75 disabled:opacity-45 text-[10px] font-mono text-[#FECACA] flex items-center gap-1 cursor-pointer shadow-[0_4px_12px_rgba(0,0,0,0.4)]"
                  >
                    <PotionIconSvg id="pocion_vida" className="w-5 h-5" />
                    <span>{snap.supplies.pocion_vida ?? 0}</span>
                  </button>
                  <button
                    type="button"
                    disabled={(snap.supplies.pocion_mana ?? 0) <= 0}
                    onPointerDown={() => {
                      if (!hudEditMode) engineRef.current?.useSupply('pocion_mana');
                    }}
                    title="Poción de Maná (+120 MP)"
                    className="h-10 px-2 rounded-lg bg-[#101F3A]/92 border border-[#3B82F6]/75 disabled:opacity-45 text-[10px] font-mono text-[#BFDBFE] flex items-center gap-1 cursor-pointer shadow-[0_4px_12px_rgba(0,0,0,0.4)]"
                  >
                    <PotionIconSvg id="pocion_mana" className="w-5 h-5" />
                    <span>{snap.supplies.pocion_mana ?? 0}</span>
                  </button>
                  <button
                    type="button"
                    disabled={(snap.supplies.elixir_fuerza ?? 0) <= 0}
                    onPointerDown={() => {
                      if (!hudEditMode) engineRef.current?.useSupply('elixir_fuerza');
                    }}
                    title="Elixir de Fuerza"
                    className="h-9 px-2 rounded-lg bg-[#2E200B]/92 border border-[#F59E0B]/70 disabled:opacity-45 text-[10px] font-mono text-[#FEF3C7] flex items-center gap-1 cursor-pointer shadow-[0_4px_12px_rgba(0,0,0,0.4)]"
                  >
                    <PotionIconSvg id="elixir_fuerza" className="w-4 h-4" />
                    <span>{snap.supplies.elixir_fuerza ?? 0}</span>
                  </button>
                </div>
              )}

              <div className="relative h-[194px] w-[224px] sm:h-[214px] sm:w-[244px]">
                {/* 6 habilidades equilibradas con ícono SVG */}
                {skillButtons.map((sk, idx) => {
                  const cd = Math.ceil(snap.cooldowns[idx] ?? 0);
                  const hudId = SKILL_HUD_ITEMS[idx];
                  const coords = [
                    { right: 98, bottom: 2 },
                    { right: 152, bottom: 24 },
                    { right: 112, bottom: 68 },
                    { right: 64, bottom: 108 },
                    { right: 14, bottom: 142 },
                    { right: 146, bottom: 118 },
                  ][idx];
                  if (!coords) return null;
                  return (
                    <button
                      key={sk.name + idx}
                      type="button"
                      disabled={cd > 0 && !hudEditMode}
                      onPointerDown={(event) => {
                        if (hudEditMode) {
                          beginHudDrag(hudId, event);
                        } else if (cd <= 0) {
                          engineRef.current?.castSkill(idx);
                        }
                      }}
                      onPointerMove={(event) => moveHudItem(hudId, event)}
                      onPointerUp={(event) => finishHudDrag(hudId, event)}
                      onPointerCancel={(event) => finishHudDrag(hudId, event)}
                      style={{ right: coords.right, bottom: coords.bottom, ...hudItemStyle(hudId) }}
                      title={hudEditMode ? `${sk.name}: arrastra para cambiar su ubicación.` : `${sk.name} · Coste: ${sk.manaCost} maná · Alcance: ${sk.range}m\n${sk.desc}`}
                      className={`absolute h-12 w-12 sm:h-[52px] sm:w-[52px] rounded-full border flex flex-col items-center justify-center transition-transform active:scale-95 shadow-[0_4px_14px_rgba(0,0,0,0.48)] ${
                        hudEditMode
                          ? 'bg-[#172844]/94 text-[#F5D680] border-dashed border-[#F5D680] cursor-move ring-2 ring-[#F5D680]/50'
                          : cd > 0
                          ? 'bg-[#0F1929]/88 border-[#4B5E78]/50 text-[#9FB3C8]'
                          : idx === 5
                          ? 'bg-[#3D2414]/94 border-2 border-[#E8B84E] text-[#FFE8B0]'
                          : 'bg-[#0E1E36]/92 border-[#7DC4FF]/75 text-[#EAF2FF]'
                      } ${
                        cd > 0 && !hudEditMode
                          ? 'opacity-70'
                          : idx === 5
                          ? 'text-[#FFE8B0]'
                          : ''
                      }`}
                    >
                      <SkillIconSvg icon={sk.icon} className={`w-6 h-6 ${cd > 0 ? 'opacity-35' : ''}`} />
                      {cd > 0 && (
                        <span className="absolute inset-0 flex items-center justify-center text-xs font-mono font-bold text-white">
                          {cd}
                        </span>
                      )}
                      <span className="sr-only">{sk.name}</span>
                    </button>
                  );
                })}

                {/* Habilidad Racial Activa */}
                <button
                  type="button"
                  disabled={racialCd > 0 && !hudEditMode}
                  onPointerDown={(event) => {
                    if (hudEditMode) {
                      beginHudDrag('racial', event);
                    } else if (racialCd <= 0) {
                      engineRef.current?.castRacialSkill();
                    }
                  }}
                  onPointerMove={(event) => moveHudItem('racial', event)}
                  onPointerUp={(event) => finishHudDrag('racial', event)}
                  onPointerCancel={(event) => finishHudDrag('racial', event)}
                  style={{ right: 174, bottom: 162, ...hudItemStyle('racial') }}
                  title={hudEditMode ? 'Habilidad racial: arrastra para cambiar su ubicación.' : `Racial (${RACES[snap.race].name}): ${raceTrait.activeSkill.name}\n${raceTrait.activeSkill.desc} [R]`}
                  className={`absolute h-11 w-11 rounded-full bg-[#1C2A1A]/94 border-2 flex items-center justify-center shadow-[0_4px_14px_rgba(0,0,0,0.5)] ${
                    hudEditMode ? 'border-dashed border-[#F5D680] ring-2 ring-[#F5D680]/50 cursor-move' : 'border-[#4ADE80]/80 cursor-pointer'
                  }`}
                >
                  <SkillIconSvg icon={raceTrait.activeSkill.icon} className={`w-5 h-5 ${racialCd > 0 ? 'opacity-35' : ''}`} />
                  {racialCd > 0 && (
                    <span className="absolute inset-0 flex items-center justify-center text-[10px] font-mono font-bold text-white">
                      {racialCd}
                    </span>
                  )}
                </button>

                {/* Botón principal de Ataque */}
                <button
                  type="button"
                  onPointerDown={(event) => {
                    if (hudEditMode) {
                      beginHudDrag('attack', event);
                    } else {
                      engineRef.current?.engageBasicAttack();
                    }
                  }}
                  onPointerMove={(event) => moveHudItem('attack', event)}
                  onPointerUp={(event) => finishHudDrag('attack', event)}
                  onPointerCancel={(event) => finishHudDrag('attack', event)}
                  style={hudItemStyle('attack')}
                  className={`absolute right-0 bottom-0 h-[78px] w-[78px] sm:h-[84px] sm:w-[84px] rounded-full border-2 flex flex-col items-center justify-center gap-0.5 text-xs font-bold shadow-[0_6px_20px_rgba(0,0,0,0.55)] transition-transform active:scale-95 ${
                    hudEditMode
                      ? 'bg-[#172844]/94 text-[#F5D680] border-dashed border-[#F5D680] ring-2 ring-[#F5D680]/50 cursor-move'
                      : snap.inCombat
                      ? 'bg-[#7A231B] border-[#FF9E8A] text-[#FFF1EC]'
                      : 'bg-[#172844]/94 border-[#E8B84E] text-[#F5D680] cursor-pointer'
                  }`}
                >
                  <Swords className="w-5 h-5" />
                  <span>Ataque</span>
                </button>
              </div>
            </div>
          </div>

          {/* Mobile quick strip (con Regreso a casa en esquina derecha) */}
          <div
            {...hudDragHandlers('mobileShortcuts')}
            style={hudItemStyle('mobileShortcuts')}
            className={`pointer-events-auto flex 2xl:hidden items-center justify-between gap-1.5 mt-1 ${
              hudEditMode ? 'rounded-lg ring-2 ring-dashed ring-[#F5D680]/75 cursor-move' : ''
            }`}
          >
            <div className="flex items-center gap-1.5">
              <button type="button" onClick={() => openTab('character')} className="px-2.5 py-1.5 rounded-lg bg-[#0B172A]/92 border border-[#4B74A6]/55 text-[11px] text-[#EAF2FF]">Héroe</button>
              <button type="button" onClick={() => openTab('talents')} className="px-2.5 py-1.5 rounded-lg bg-[#0B172A]/92 border border-[#4ADE80]/55 text-[11px] text-[#BBF7D0]">Talentos</button>
              <button type="button" onClick={() => openTab('inventory')} className="px-2.5 py-1.5 rounded-lg bg-[#0B172A]/92 border border-[#4B74A6]/55 text-[11px] text-[#EAF2FF]">Equipo</button>
              <button type="button" onClick={() => setMapOpen(true)} className="px-2 py-1.5 rounded-lg bg-[#0B172A]/92 border border-[#4B74A6]/55 text-[11px] text-[#EAF2FF]">Mapa</button>
              <button type="button" onClick={() => setMmoOpen(true)} className="px-2 py-1.5 rounded-lg bg-[#0B172A]/92 border border-[#4ADE80]/55 text-[11px] text-[#BBF7D0]">Mundo</button>
              <button type="button" onClick={() => setSettingsOpen(true)} className="px-2 py-1.5 rounded-lg bg-[#0B172A]/92 border border-[#4B74A6]/55 text-[11px] text-[#EAF2FF]">Ajustes</button>
            </div>
            <button
              type="button"
              disabled={hearthCd > 0}
              onClick={() => engineRef.current?.hearthstoneHome()}
              aria-label="Regreso a casa"
              className="px-2.5 py-1.5 rounded-lg bg-[#1B3358]/95 border border-[#E8B84E]/75 disabled:opacity-55 text-[11px] text-[#FFE8B0] flex items-center gap-1"
            >
              <SkillIconSvg icon="home" className="w-4 h-4" />
              {hearthCd > 0 ? `${hearthCd}s` : 'Casa'}
            </button>
          </div>
        </div>
      )}

      {snap.mode === 'PLAYING' && hudEditMode && (
        <div className="fixed left-1/2 top-3 z-40 flex -translate-x-1/2 items-center gap-2 rounded-xl border border-[#F5D680]/80 bg-[#0B172A]/95 px-3 py-2 shadow-xl">
          <span className="text-[11px] font-semibold text-[#FFE8A6]">Arrastra los elementos para ubicarlos · se guarda automáticamente</span>
          <button
            type="button"
            onClick={resetHudLayout}
            className="rounded-lg border border-[#4B74A6]/70 bg-[#142B4A] px-2 py-1 text-[10px] text-[#EAF2FF]"
          >
            Restablecer
          </button>
          <button
            type="button"
            onClick={() => setHudEditMode(false)}
            className="rounded-lg bg-[#E8B84E] px-2.5 py-1 text-[10px] font-bold text-[#14100A]"
          >
            Listo
          </button>
        </div>
      )}

      {snap.mode === 'PLAYING' && displayModeMessage && (
        <div className="fixed bottom-4 left-1/2 z-40 flex max-w-[min(92vw,560px)] -translate-x-1/2 items-center gap-3 rounded-lg border border-[#E8B84E]/70 bg-[#0B172A]/95 px-4 py-2.5 text-center text-xs text-[#FFE8A6] shadow-xl">
          <span>{displayModeMessage}</span>
          <button type="button" onClick={() => setDisplayModeMessage('')} aria-label="Cerrar aviso" className="shrink-0 text-[#BFD9F5]">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {snap.mode === 'PLAYING' && <div className="portrait-landscape-hint">Gira tu celular para jugar en horizontal</div>}

      {/* ALBION-STYLE ZONE TRANSITION OVERLAY */}
      {tr && (
        <div
          className="fixed inset-0 z-50 pointer-events-none flex flex-col items-center justify-center bg-[#060B14]"
          style={{ opacity: Math.min(1, trOpacity * 1.15) }}
        >
          <div className="text-center space-y-2 px-6">
            <p className="text-xs font-mono uppercase tracking-[0.2em] text-[#7DC4FF]">Cambiando de zona</p>
            <h2 className="text-3xl font-bold text-[#F5D680]" style={{ fontFamily: 'var(--font-display)' }}>
              {tr.toZoneName}
            </h2>
            <span
              className="inline-block px-3 py-1 rounded border text-xs font-semibold"
              style={{
                color: ZONE_TIER_META[tr.toTier].text,
                borderColor: ZONE_TIER_META[tr.toTier].border,
                backgroundColor: ZONE_TIER_META[tr.toTier].bg,
              }}
            >
              {ZONE_TIER_META[tr.toTier].label} · {tr.toLevelRange}
            </span>
          </div>
        </div>
      )}

      {/* MODAL DE DIVISIÓN DE CLASE EN NIVEL 30 */}
      {specModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#060B14]/85" role="dialog" aria-modal="true">
          <div className="w-full max-w-[480px] bg-[#0D1A2E] border-2 border-[#E8B84E] rounded-xl p-5 space-y-4 shadow-[0_24px_64px_rgba(0,0,0,0.85)]">
            <div className="text-center space-y-1">
              <Crown className="w-8 h-8 text-[#F5D680] mx-auto" />
              <h2 className="text-xl font-bold text-[#F5D680]" style={{ fontFamily: 'var(--font-display)' }}>
                División de Clase · Nivel 30
              </h2>
              <p className="text-xs text-[#BFD9F5]">
                Tu clase primaria <strong>{baseClassInfo.name}</strong> se divide. Elige tu clase derivada para desbloquear tu <strong>Árbol de Talentos de 3 ramas</strong> (solo podrás acceder a una rama permanentemente):
              </p>
            </div>
            <div className="space-y-2">
              {baseClassInfo.specializations.map((sp) => (
                <button
                  key={sp.cls}
                  type="button"
                  onClick={() => {
                    engineRef.current?.chooseSpecialization(sp.cls);
                    setSpecModalOpen(false);
                  }}
                  className="w-full p-3 rounded-lg bg-[#142947] hover:bg-[#1E3B66] border border-[#4B74A6]/55 flex items-center justify-between text-left cursor-pointer"
                >
                  <div>
                    <div className="font-bold text-white flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: sp.accent }} />
                      {sp.cls}
                    </div>
                    <div className="text-[11px] text-[#9CC0E8]">{sp.subtitle}</div>
                  </div>
                  <span className="text-xs font-semibold text-[#F5D680]">Elegir</span>
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setSpecModalOpen(false)}
              className="w-full py-2 rounded-lg bg-[#091322] border border-[#4B74A6]/40 text-xs text-[#A8C2E0] cursor-pointer"
            >
              Decidir más tarde
            </button>
          </div>
        </div>
      )}

      {/* RPG DRAWER */}
      {drawerTab && (
        <AsteriaDrawer
          activeTab={drawerTab}
          snap={snap}
          engine={engineRef.current}
          onSelectTab={setDrawerTab}
          onClose={() => setDrawerTab(null)}
        />
      )}

      {/* NPC MODAL */}
      {activeNpc && (
        <NpcModal
          npc={activeNpc}
          snap={snap}
          engine={engineRef.current}
          onClose={() => setActiveNpc(null)}
        />
      )}

      {/* MLBB-STYLE SETTINGS MODAL (Gráficos / Interfaz / Controles + Guardar) */}
      {settingsOpen && (
        <SettingsModal
          settings={snap.settings}
          engine={engineRef.current}
          onEnableHudEditor={enableHudEditor}
          onClose={() => setSettingsOpen(false)}
        />
      )}

      {/* MUNDO PERSISTENTE & MULTIJUGADOR EN TIEMPO REAL */}
      {mmoOpen && (
        <MmoPanel
          mpSnap={mpSnap}
          currentZoneId={snap.zoneId}
          cloudUser={cloudUser}
          cloudSyncing={cloudSyncing}
          cloudStatus={cloudStatus}
          leaderboard={leaderboard}
          onSignIn={() => void handleCloudSignIn()}
          onSignOut={() => void handleCloudSignOut()}
          onSyncNow={() => void handleSyncNow()}
          onRefreshLeaderboard={() => void handleRefreshLeaderboard()}
          onSendChat={(text, channel) => mpRef.current?.sendChat(text, channel)}
          onClose={() => setMmoOpen(false)}
        />
      )}

      {/* ALBION-STYLE WORLD MAP MODAL (SOLO INSPECCIÓN, SIN TELETRANSPORTE) */}
      {mapOpen && (
        <WorldMapModal
          baseMapCanvas={engineRef.current?.getMapCanvas() ?? null}
          currentZoneId={snap.zoneId}
          discoveredZones={snap.discoveredZones}
          heroX={snap.heroX}
          heroZ={snap.heroZ}
          heroYaw={snap.heroYaw}
          zoneHalfSize={snap.zoneHalfSize}
          enemies={snap.enemies}
          gates={snap.gates}
          npcs={snap.npcs}
          onClose={() => setMapOpen(false)}
        />
      )}
    </div>
  );
}
