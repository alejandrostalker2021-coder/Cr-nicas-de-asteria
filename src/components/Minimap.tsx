import { useEffect, useRef } from 'react';
import { Map } from 'lucide-react';
import { EnemyMapMarker } from '../asteria/engine';
import { ZONE_TIER_META, ZoneGateDef, ZoneNpcDef, ZoneSafetyTier } from '../asteria/worldZones';

interface MinimapProps {
  baseMapCanvas: HTMLCanvasElement | null;
  heroX: number;
  heroZ: number;
  heroYaw: number;
  zone: string;
  zoneTier: ZoneSafetyTier;
  zoneLevelRange: string;
  zoneHalfSize: number;
  enemies: EnemyMapMarker[];
  gates: ZoneGateDef[];
  npcs: ZoneNpcDef[];
  onOpenWorldMap: () => void;
}

export function Minimap({
  baseMapCanvas,
  heroX,
  heroZ,
  heroYaw,
  zone,
  zoneTier,
  zoneLevelRange,
  zoneHalfSize,
  enemies,
  gates,
  npcs,
  onOpenWorldMap,
}: MinimapProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const tier = ZONE_TIER_META[zoneTier];

  useEffect(() => {
    const cvs = canvasRef.current;
    if (!cvs || !baseMapCanvas) return;
    const ctx = cvs.getContext('2d');
    if (!ctx) return;

    const S = cvs.width;
    const P = (v: number) => ((v + zoneHalfSize) / (zoneHalfSize * 2)) * S;
    ctx.clearRect(0, 0, S, S);
    ctx.drawImage(baseMapCanvas, 0, 0, S, S);

    // Exit Gate diamonds
    for (const g of gates) {
      const gx = P(g.x);
      const gy = P(g.z);
      ctx.fillStyle = '#F7E9C8';
      ctx.strokeStyle = '#14100A';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(gx, gy - 5);
      ctx.lineTo(gx + 5, gy);
      ctx.lineTo(gx, gy + 5);
      ctx.lineTo(gx - 5, gy);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // NPC golden dots
    for (const n of npcs) {
      ctx.fillStyle = '#FFD95E';
      ctx.beginPath();
      ctx.arc(P(n.x), P(n.z), 3.1, 0, Math.PI * 2);
      ctx.fill();
    }

    // Enemy dots
    for (const e of enemies) {
      if (!e.alive) continue;
      ctx.fillStyle = e.isBoss ? '#FF4033' : e.isElite ? '#F59E0B' : '#DC2626';
      ctx.beginPath();
      ctx.arc(P(e.x), P(e.z), e.isBoss ? 4.4 : e.isElite ? 3.2 : 2.3, 0, Math.PI * 2);
      ctx.fill();
    }

    // Hero arrow
    const hx = P(heroX);
    const hy = P(heroZ);
    ctx.save();
    ctx.translate(hx, hy);
    ctx.rotate(-heroYaw + Math.PI);
    ctx.fillStyle = '#FFD95E';
    ctx.strokeStyle = '#120E0B';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(0, -6.5);
    ctx.lineTo(5, 5);
    ctx.lineTo(0, 2.5);
    ctx.lineTo(-5, 5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }, [baseMapCanvas, heroX, heroZ, heroYaw, enemies, gates, npcs, zoneHalfSize]);

  return (
    <div className="pointer-events-auto flex flex-col items-end gap-1.5">
      <button
        type="button"
        onClick={onOpenWorldMap}
        title="Abrir Red de Zonas (M)"
        style={{ borderColor: tier.border }}
        className="group relative h-[106px] w-[106px] sm:h-[118px] sm:w-[118px] rounded-full border-[3px] bg-[#16120D] shadow-[0_6px_20px_rgba(0,0,0,0.45)] overflow-hidden cursor-pointer transition-transform duration-150 hover:scale-[1.03]"
      >
        <canvas ref={canvasRef} width={160} height={160} className="w-full h-full block" />
        <span className="absolute bottom-1.5 right-1.5 h-6 w-6 rounded-full bg-[#16120D]/90 border border-[#C9A65E]/70 flex items-center justify-center text-[#E8C77B] group-hover:bg-[#C9A65E] group-hover:text-[#16120D] transition-colors">
          <Map className="w-3.5 h-3.5" />
        </span>
      </button>
      <button
        type="button"
        onClick={onOpenWorldMap}
        className="text-right px-2.5 py-1 rounded bg-[#10151C]/90 border border-[#C9A65E]/40 text-[11px] text-[#F2DFB6] hover:text-[#FFD97D] cursor-pointer whitespace-nowrap flex items-center gap-1.5"
        style={{ fontFamily: 'var(--font-display)' }}
      >
        <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: tier.color }} />
        <span>{zone}</span>
        <span className="font-mono text-[10px] text-[#E8C77B]">{zoneLevelRange}</span>
      </button>
    </div>
  );
}
