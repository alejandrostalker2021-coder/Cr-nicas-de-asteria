import { useEffect, useRef, useState } from 'react';
import { Compass, DoorOpen, Globe, Map as MapIcon, Shield, Skull, Sparkles, Swords, X } from 'lucide-react';
import { EnemyMapMarker } from '../asteria/engine';
import {
  WORLD_ZONES,
  ZONE_LIST,
  ZONE_TIER_META,
  ZoneClusterDef,
  ZoneGateDef,
  ZoneId,
  ZoneNpcDef,
} from '../asteria/worldZones';

interface WorldMapModalProps {
  baseMapCanvas: HTMLCanvasElement | null;
  currentZoneId: ZoneId;
  discoveredZones: ZoneId[];
  heroX: number;
  heroZ: number;
  heroYaw: number;
  zoneHalfSize: number;
  enemies: EnemyMapMarker[];
  gates: ZoneGateDef[];
  npcs: ZoneNpcDef[];
  onClose: () => void;
}

export function WorldMapModal({
  baseMapCanvas,
  currentZoneId,
  discoveredZones,
  heroX,
  heroZ,
  heroYaw,
  zoneHalfSize,
  enemies,
  gates,
  npcs,
  onClose,
}: WorldMapModalProps) {
  const [viewMode, setViewMode] = useState<'cluster' | 'zone'>('cluster');
  // Tocar/clicar una zona SOLO la selecciona e inspecciona — NUNCA teletransporta
  const [selectedZoneId, setSelectedZoneId] = useState<ZoneId>(currentZoneId);
  const [hoveredZoneId, setHoveredZoneId] = useState<ZoneId | null>(null);
  const zoneCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const activeZone = WORLD_ZONES[currentZoneId];
  const inspectedZone = WORLD_ZONES[hoveredZoneId ?? selectedZoneId] ?? activeZone;
  const inspectedTier = ZONE_TIER_META[inspectedZone.tier];
  const inspectedBosses = inspectedZone.spawns.filter((s) => s.isBoss);
  const inspectedRegularCount = inspectedZone.spawns.filter((s) => !s.isBoss).length;

  // Draw current zone map when in "Zona Actual" mode
  useEffect(() => {
    if (viewMode !== 'zone') return;
    const cvs = zoneCanvasRef.current;
    if (!cvs || !baseMapCanvas) return;
    const ctx = cvs.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, cvs.width, cvs.height);
    ctx.drawImage(baseMapCanvas, 0, 0, cvs.width, cvs.height);
  }, [viewMode, baseMapCanvas, currentZoneId]);

  const toPct = (v: number) => ((v + zoneHalfSize) / (zoneHalfSize * 2)) * 100;

  // Build deduplicated connection lines for Albion cluster graph
  const edges: { a: ZoneClusterDef; b: ZoneClusterDef; isDungeon: boolean }[] = [];
  const seen = new Set<string>();
  for (const z of ZONE_LIST) {
    for (const g of z.gates) {
      const key = [z.id, g.toZoneId].sort().join('--');
      if (seen.has(key)) continue;
      seen.add(key);
      edges.push({ a: z, b: WORLD_ZONES[g.toZoneId], isDungeon: g.kind === 'dungeon' });
    }
  }

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-2 sm:p-3 bg-[#090C10]/85"
      role="dialog"
      aria-modal="true"
      aria-label="Mapa de Asteria"
    >
      <div className="relative w-full max-w-[1080px] max-h-[94dvh] flex flex-col bg-[#1A1510] border-2 border-[#C9A65E] rounded-xl shadow-[0_28px_80px_rgba(0,0,0,0.8)] overflow-hidden">
        {/* Header + View Switcher */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 bg-[#241B12] border-b border-[#C9A65E]/50 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <Compass className="w-4 h-4 sm:w-5 sm:h-5 text-[#E8C77B] shrink-0" />
            <h2
              className="text-sm sm:text-base font-bold tracking-[0.04em] text-[#F2DFB6] truncate"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {viewMode === 'cluster' ? 'Mapa del Mundo · Red de Zonas' : `Mapa de Zona · ${activeZone.name}`}
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <div className="inline-flex rounded-lg border border-[#C9A65E]/40 bg-[#120E0A] p-0.5 text-[11px] sm:text-xs">
              <button
                type="button"
                onClick={() => setViewMode('cluster')}
                className={`px-2.5 py-1 rounded-md flex items-center gap-1 cursor-pointer transition-colors ${
                  viewMode === 'cluster' ? 'bg-[#C9A65E] text-[#14100A] font-semibold' : 'text-[#C8C3B8] hover:text-[#F4EFE1]'
                }`}
              >
                <Globe className="w-3.5 h-3.5" /> Red Mundial
              </button>
              <button
                type="button"
                onClick={() => setViewMode('zone')}
                className={`px-2.5 py-1 rounded-md flex items-center gap-1 cursor-pointer transition-colors ${
                  viewMode === 'zone' ? 'bg-[#C9A65E] text-[#14100A] font-semibold' : 'text-[#C8C3B8] hover:text-[#F4EFE1]'
                }`}
              >
                <MapIcon className="w-3.5 h-3.5" /> Zona Actual
              </button>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar mapa"
              className="h-8 w-8 rounded-lg border border-[#C9A65E]/40 bg-[#120E0A] hover:bg-[#C9A65E]/20 text-[#F2DFB6] flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Main Viewport — adaptable a pantallas horizontales cortas */}
        <div className="relative flex-1 min-h-0 bg-[#14100C] p-2 sm:p-3 flex items-center justify-center overflow-auto asteria-scroll">
          {viewMode === 'cluster' ? (
            /* ALBION ONLINE-STYLE INTERCONNECTED ZONE CLUSTER GRAPH (SOLO INSPECCIÓN, SIN TELETRANSPORTE) */
            <div className="relative w-full h-[260px] sm:h-[360px] md:h-[420px] rounded-lg border border-[#C9A65E]/35 bg-[#1B1712] overflow-hidden shrink-0">
              {/* Subtle parchment cartographic grid */}
              <div
                className="absolute inset-0 opacity-20 pointer-events-none"
                style={{
                  backgroundImage:
                    'linear-gradient(to right, #C9A65E 1px, transparent 1px), linear-gradient(to bottom, #C9A65E 1px, transparent 1px)',
                  backgroundSize: '48px 48px',
                }}
              />

              {/* Connection lines between clusters */}
              <svg className="absolute inset-0 w-full h-full pointer-events-none" viewBox="0 0 100 100" preserveAspectRatio="none">
                {edges.map(({ a, b, isDungeon }) => {
                  const activeEdge = a.id === currentZoneId || b.id === currentZoneId;
                  return (
                    <line
                      key={`${a.id}-${b.id}`}
                      x1={a.graphX}
                      y1={a.graphY}
                      x2={b.graphX}
                      y2={b.graphY}
                      stroke={isDungeon ? '#5EE4FF' : activeEdge ? '#F2DFB6' : '#8C7449'}
                      strokeWidth={activeEdge ? 0.65 : 0.4}
                      strokeDasharray={isDungeon ? '1.4 1.2' : activeEdge ? undefined : '1.2 1.0'}
                      strokeOpacity={activeEdge ? 0.95 : 0.55}
                    />
                  );
                })}
              </svg>

              {/* Cluster Nodes (Solo inspeccionan la zona al tocar) */}
              {ZONE_LIST.map((z) => {
                const tier = ZONE_TIER_META[z.tier];
                const isCurrent = z.id === currentZoneId;
                const isSelected = z.id === selectedZoneId;
                const isConnected = activeZone.gates.some((g) => g.toZoneId === z.id);
                const isDiscovered = discoveredZones.includes(z.id);

                return (
                  <button
                    key={z.id}
                    type="button"
                    onMouseEnter={() => setHoveredZoneId(z.id)}
                    onMouseLeave={() => setHoveredZoneId(null)}
                    onClick={() => setSelectedZoneId(z.id)}
                    style={{
                      left: `${z.graphX}%`,
                      top: `${z.graphY}%`,
                      borderColor: isSelected ? '#FFF2C2' : isCurrent ? '#E8C77B' : tier.border,
                      backgroundColor: tier.bg,
                    }}
                    className={`absolute -translate-x-1/2 -translate-y-1/2 w-[78px] sm:w-[96px] md:w-[114px] rounded-lg border-2 px-1 sm:px-1.5 py-0.5 sm:py-1 text-center shadow-[0_6px_18px_rgba(0,0,0,0.55)] transition-transform duration-150 hover:scale-105 cursor-pointer ${
                      isSelected ? 'ring-2 ring-[#F5D680] z-20' : isCurrent ? 'z-20' : isConnected ? 'z-10' : 'opacity-90'
                    }`}
                  >
                    <div className="flex items-center justify-center gap-1 text-[8px] sm:text-[10px] font-mono uppercase tracking-wider" style={{ color: tier.text }}>
                      {z.isDungeon ? (
                        <Sparkles className="w-2.5 h-2.5 sm:w-3 sm:h-3 text-[#6FF0FF]" />
                      ) : z.tier === 'safe' ? (
                        <Shield className="w-2.5 h-2.5 sm:w-3 sm:h-3" />
                      ) : z.tier === 'black' ? (
                        <Skull className="w-2.5 h-2.5 sm:w-3 sm:h-3" />
                      ) : (
                        <DoorOpen className="w-2.5 h-2.5 sm:w-3 sm:h-3" />
                      )}
                      <span>{tier.shortLabel}</span>
                    </div>
                    <div
                      className="text-[10px] sm:text-xs font-bold text-[#F7E9C8] leading-tight mt-0.5 truncate"
                      style={{ fontFamily: 'var(--font-display)' }}
                    >
                      {z.shortName}
                    </div>
                    <div className="text-[8px] sm:text-[10px] font-mono tabular-nums text-[#E8C77B]">
                      {z.levelRange}
                    </div>
                    <div className="hidden sm:block text-[9px] text-[#C8C3B8]">
                      {isCurrent
                        ? 'Estás aquí'
                        : isConnected
                        ? 'Compuerta directa'
                        : isDiscovered
                        ? 'Descubierta'
                        : 'Sin explorar'}
                    </div>
                  </button>
                );
              })}
            </div>
          ) : (
            /* CURRENT ZONE LOCAL MAP WITH PHYSICAL EXIT GATES, NPCS & ENEMIES (SOLO LECTURA/INSPECCIÓN) */
            <div
              className="relative aspect-square h-full max-h-[380px] w-auto max-w-full rounded-lg border-2 overflow-hidden shadow-[inset_0_0_24px_rgba(0,0,0,0.5)]"
              style={{ borderColor: ZONE_TIER_META[activeZone.tier].border }}
            >
              <canvas ref={zoneCanvasRef} width={512} height={512} className="block w-full h-full" />

              {/* Exit Gates (Solo muestran destino, NO teletransportan) */}
              {gates.map((g) => {
                const dest = WORLD_ZONES[g.toZoneId];
                const dt = ZONE_TIER_META[dest.tier];
                return (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => setSelectedZoneId(g.toZoneId)}
                    style={{
                      left: `${Math.max(10, Math.min(90, toPct(g.x)))}%`,
                      top: `${Math.max(10, Math.min(90, toPct(g.z)))}%`,
                      borderColor: dt.border,
                      backgroundColor: dt.bg,
                    }}
                    title={`Compuerta hacia ${dest.name} (${dest.levelRange}) — camina hasta ella para salir`}
                    className="absolute -translate-x-1/2 -translate-y-1/2 px-1.5 py-0.5 rounded border text-[9px] sm:text-[10px] text-[#F7E9C8] flex items-center gap-1 shadow-[0_4px_12px_rgba(0,0,0,0.65)] cursor-pointer whitespace-nowrap"
                  >
                    <DoorOpen className="w-3 h-3" style={{ color: dt.border }} />
                    <span>{dest.shortName}</span>
                  </button>
                );
              })}

              {/* NPCs */}
              {npcs.map((n) => (
                <div
                  key={n.id}
                  style={{ left: `${toPct(n.x)}%`, top: `${toPct(n.z)}%` }}
                  title={`${n.name} · ${n.title}`}
                  className="absolute -translate-x-1/2 -translate-y-1/2 w-2.5 h-2.5 rounded-full bg-[#FFD95E] border border-[#1B130B] pointer-events-none"
                />
              ))}

              {/* Enemies */}
              {enemies.map((e, i) =>
                e.alive ? (
                  <div
                    key={i}
                    style={{ left: `${toPct(e.x)}%`, top: `${toPct(e.z)}%` }}
                    className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-full pointer-events-none ${
                      e.isBoss
                        ? 'w-3.5 h-3.5 bg-[#EF4444] ring-1 ring-[#F7E9C8]'
                        : e.isElite
                        ? 'w-2.5 h-2.5 bg-[#F59E0B] ring-1 ring-[#1B130B]'
                        : 'w-2 h-2 bg-[#DC2626]'
                    }`}
                  />
                ) : null
              )}

              {/* Player Arrow */}
              <div
                style={{
                  left: `${toPct(heroX)}%`,
                  top: `${toPct(heroZ)}%`,
                  transform: `translate(-50%, -50%) rotate(${-heroYaw + Math.PI}rad)`,
                }}
                className="pointer-events-none absolute z-10 drop-shadow-[0_2px_4px_rgba(0,0,0,0.85)]"
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                  <path d="M12 2L20 20L12 15.5L4 20L12 2Z" fill="#FFD95E" stroke="#14100A" strokeWidth="2" />
                </svg>
              </div>
            </div>
          )}
        </div>

        {/* Footer Info & Safety Legend */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-2 px-3 py-2 bg-[#1E160F] border-t border-[#C9A65E]/40 text-[11px] shrink-0">
          <div className="min-w-0 space-y-0.5">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-bold text-[#F2DFB6] text-xs sm:text-sm" style={{ fontFamily: 'var(--font-display)' }}>
                {inspectedZone.name}
              </span>
              <span className="font-mono text-[#E8C77B]">{inspectedZone.levelRange}</span>
              <span
                className="px-1.5 py-0.5 rounded text-[9px] font-semibold border"
                style={{
                  color: inspectedTier.text,
                  backgroundColor: inspectedTier.bg,
                  borderColor: inspectedTier.border,
                }}
              >
                {inspectedTier.label}
              </span>
              {inspectedZone.outpost && (
                <span className="text-[10px] text-[#E6DEC8]">· Refugio: {inspectedZone.outpost.name}</span>
              )}
            </div>
            <div className="flex items-center gap-3 text-[10px] text-[#C4B79C] flex-wrap">
              <span className="inline-flex items-center gap-1">
                <Swords className="w-3 h-3 text-[#F87171]" /> {inspectedRegularCount} mobs
              </span>
              {inspectedBosses.length > 0 && (
                <span className="inline-flex items-center gap-1 text-[#FCA5A5]">
                  <Skull className="w-3 h-3" /> Jefe: {inspectedBosses.map((b) => b.name).join(', ')}
                </span>
              )}
              <span className="text-[#9CC0E8]">
                Dificultad fija por región (Nv. 1–80). Camina hacia las compuertas físicas para viajar.
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 text-[10px] text-[#C4B79C] shrink-0 flex-wrap">
            <span className="inline-flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-[#3B82F6]" /> Segura</span>
            <span className="inline-flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-[#EAB308]" /> Frontera</span>
            <span className="inline-flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-[#DC2626]" /> Peligro</span>
            <span className="inline-flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-[#A855F7]" /> Astral</span>
          </div>
        </div>
      </div>
    </div>
  );
}
