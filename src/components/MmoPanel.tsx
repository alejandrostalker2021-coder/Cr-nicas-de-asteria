import { useState } from 'react';
import {
  Cloud,
  Flame,
  LogIn,
  LogOut,
  MessageSquare,
  RefreshCw,
  Shield,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import { FactionLeaderboardEntry } from '../asteria/cloudSync';
import { MultiplayerSnapshot } from '../asteria/multiplayer';
import { WORLD_ZONES, ZoneId } from '../asteria/worldZones';

type MmoTab = 'chat' | 'war' | 'boss' | 'cloud';

interface MmoPanelProps {
  mpSnap: MultiplayerSnapshot;
  currentZoneId: ZoneId;
  cloudUser: User | null;
  cloudSyncing: boolean;
  cloudStatus: string;
  leaderboard: FactionLeaderboardEntry[];
  onSignIn: () => void;
  onSignOut: () => void;
  onSyncNow: () => void;
  onRefreshLeaderboard: () => void;
  onSendChat: (text: string, channel: 'zone' | 'global') => void;
  onClose: () => void;
}

const FACTION_COLORS: Record<string, string> = {
  'Alianza del Alba': '#60A5FA',
  'Pacto de Ceniza': '#F87171',
  'Círculo del Velo': '#4ADE80',
  'Forja del Juramento': '#FBBF24',
};

const ALL_FACTIONS = [
  'Alianza del Alba',
  'Pacto de Ceniza',
  'Círculo del Velo',
  'Forja del Juramento',
];

export function MmoPanel({
  mpSnap,
  currentZoneId,
  cloudUser,
  cloudSyncing,
  cloudStatus,
  leaderboard,
  onSignIn,
  onSignOut,
  onSyncNow,
  onRefreshLeaderboard,
  onSendChat,
  onClose,
}: MmoPanelProps) {
  const [tab, setTab] = useState<MmoTab>('chat');
  const [chatText, setChatText] = useState('');
  const [channel, setChannel] = useState<'global' | 'zone'>('global');

  const boss = mpSnap.worldBoss;
  const bossPct = Math.max(0, Math.min(100, (boss.hp / Math.max(1, boss.maxHp)) * 100));

  const factionTotals = ALL_FACTIONS.map((fac) => {
    const cloudPts = leaderboard
      .filter((e) => e.faction === fac)
      .reduce((acc, e) => acc + e.warPoints, 0);
    const liveHits = mpSnap.liveFactionHits[fac] ?? 0;
    return { faction: fac, total: cloudPts + liveHits, cloudPts, liveHits };
  }).sort((a, b) => b.total - a.total);
  const maxWar = Math.max(1, ...factionTotals.map((f) => f.total));

  const handleSubmitChat = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatText.trim()) return;
    onSendChat(chatText, channel);
    setChatText('');
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-2 sm:p-4 bg-[#060B14]/78"
      role="dialog"
      aria-modal="true"
      aria-label="Mundo Persistente y Comunidad"
    >
      <div className="w-full max-w-[680px] max-h-[90dvh] flex flex-col bg-[#0D1A2E] border-2 border-[#4B74A6] rounded-xl shadow-[0_24px_72px_rgba(0,0,0,0.85)] overflow-hidden text-[#EAF2FF]">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-2.5 bg-[#12243F] border-b border-[#4B74A6]/50 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <Users className="w-5 h-5 text-[#7DC4FF]" />
            <h2 className="text-sm sm:text-base font-bold truncate" style={{ fontFamily: 'var(--font-display)' }}>
              Crónicas de Asteria · Mundo Persistente
            </h2>
            <span className="hidden sm:inline text-[11px] font-mono text-[#9CC0E8] shrink-0">
              {mpSnap.playersOnline} en línea
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar panel"
            className="h-8 w-8 rounded-lg bg-[#0A1322] border border-[#4B74A6]/50 text-[#BFD9F5] hover:text-white flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tab Bar */}
        <div className="flex items-center gap-1 px-3 py-2 bg-[#091322] border-b border-[#4B74A6]/35 overflow-x-auto shrink-0">
          {[
            { id: 'chat' as const, label: 'Chat y Zona', icon: MessageSquare },
            { id: 'war' as const, label: 'Guerra de Facciones', icon: Shield },
            { id: 'boss' as const, label: 'Jefe Mundial', icon: Flame },
            { id: 'cloud' as const, label: 'Cuenta Nube', icon: Cloud },
          ].map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                tab === id
                  ? 'bg-[#1F4A80] border border-[#7DC4FF]/80 text-white'
                  : 'text-[#A8C2E0] hover:bg-[#132642] border border-transparent'
              }`}
            >
              <Icon className="w-3.5 h-3.5 text-[#7DC4FF]" />
              {label}
            </button>
          ))}
        </div>

        {/* Body */}
        <div className="flex-1 min-h-0 overflow-y-auto asteria-scroll p-4 text-xs space-y-3">
          {tab === 'chat' && (
            <div className="flex flex-col gap-3 h-full">
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-[#10213A] border border-[#4B74A6]/40 px-3 py-2">
                <div>
                  <span className="text-[#9CC0E8]">Zona actual: </span>
                  <strong className="text-[#F5D680]">{WORLD_ZONES[currentZoneId].name}</strong>
                </div>
                <span className="font-mono text-[11px] text-[#7DC4FF]">
                  {mpSnap.zonePlayers.length} héroe(s) cercano(s) · {mpSnap.connected ? 'WebSocket activo' : 'Reconectando...'}
                </span>
              </div>

              {mpSnap.zonePlayers.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {mpSnap.zonePlayers.map((p) => (
                    <span
                      key={p.clientId}
                      className="px-2 py-1 rounded bg-[#142947] border border-[#4B74A6]/45 text-[11px]"
                    >
                      <strong className="text-[#F5D680]">{p.name}</strong> · Nv.{p.level} {p.cls}
                    </span>
                  ))}
                </div>
              )}

              <div className="flex-1 min-h-[170px] max-h-[260px] overflow-y-auto asteria-scroll rounded-lg bg-[#08111F] border border-[#4B74A6]/35 p-2.5 space-y-1.5">
                {mpSnap.chatMessages.length === 0 ? (
                  <p className="text-[#7E96B3] text-center py-6">
                    No hay mensajes aún. ¡Saluda a los aventureros de Asteria!
                  </p>
                ) : (
                  mpSnap.chatMessages.map((m) => (
                    <div key={m.id} className="leading-snug break-words">
                      <span className="text-[10px] font-mono text-[#7DC4FF] mr-1">
                        [{m.channel === 'zone' ? 'ZONA' : 'GLOBAL'}]
                      </span>
                      <strong style={{ color: FACTION_COLORS[m.faction] ?? '#F5D680' }}>
                        {m.sender}
                      </strong>
                      <span className="text-[#DCE8F8]">: {m.text}</span>
                    </div>
                  ))
                )}
              </div>

              <form onSubmit={handleSubmitChat} className="flex items-center gap-1.5">
                <select
                  value={channel}
                  onChange={(e) => setChannel(e.target.value as 'global' | 'zone')}
                  aria-label="Canal de chat"
                  className="bg-[#091322] border border-[#4B74A6]/55 rounded-lg px-2 py-2 text-[11px] text-[#EAF2FF] cursor-pointer"
                >
                  <option value="global">Global</option>
                  <option value="zone">Zona</option>
                </select>
                <input
                  type="text"
                  maxLength={220}
                  value={chatText}
                  onChange={(e) => setChatText(e.target.value)}
                  placeholder="Escribe un mensaje..."
                  className="flex-1 min-w-0 bg-[#091322] border border-[#4B74A6]/55 rounded-lg px-3 py-2 text-xs text-white"
                />
                <button
                  type="submit"
                  className="px-3.5 py-2 rounded-lg bg-[#E8B84E] hover:bg-[#F5CC6C] text-[#14100A] font-bold cursor-pointer shrink-0"
                >
                  Enviar
                </button>
              </form>
            </div>
          )}

          {tab === 'war' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-[11px] uppercase tracking-wider text-[#F5D680] font-semibold">
                  Dominio de Facciones Enfrentadas
                </h3>
                <button
                  type="button"
                  onClick={onRefreshLeaderboard}
                  className="px-2.5 py-1 rounded bg-[#142947] hover:bg-[#1E3B66] border border-[#4B74A6]/45 text-[11px] flex items-center gap-1 cursor-pointer"
                >
                  <RefreshCw className="w-3 h-3" /> Actualizar
                </button>
              </div>

              <div className="space-y-2">
                {factionTotals.map((f) => (
                  <div key={f.faction} className="rounded-lg bg-[#10213A] border border-[#4B74A6]/35 p-2.5 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="font-bold" style={{ color: FACTION_COLORS[f.faction] ?? '#EAF2FF' }}>
                        {f.faction}
                      </span>
                      <span className="font-mono text-[#F5D680]">{f.total} pts</span>
                    </div>
                    <div className="h-2 rounded bg-[#08111F] overflow-hidden">
                      <div
                        className="h-full transition-[width] duration-200"
                        style={{
                          width: `${Math.max(4, (f.total / maxWar) * 100)}%`,
                          backgroundColor: FACTION_COLORS[f.faction] ?? '#60A5FA',
                        }}
                      />
                    </div>
                    <div className="text-[10px] text-[#9CC0E8]">
                      Nube: {f.cloudPts} · Asalto actual al Dragón: +{f.liveHits}
                    </div>
                  </div>
                ))}
              </div>

              <div className="pt-2 border-t border-[#4B74A6]/30 space-y-1.5">
                <h4 className="text-[11px] uppercase tracking-wider text-[#7DC4FF] font-semibold flex items-center gap-1.5">
                  <Trophy className="w-3.5 h-3.5 text-[#F5D680]" /> Clasificación Global de Héroes
                </h4>
                {!cloudUser ? (
                  <p className="text-[#9CC0E8] text-[11px]">
                    Inicia sesión en <strong>Cuenta Nube</strong> para consultar la clasificación persistente de Firestore y sumar puntos para tu facción.
                  </p>
                ) : leaderboard.length === 0 ? (
                  <p className="text-[#9CC0E8] text-[11px]">
                    Aún no hay héroes registrados en la clasificación global. Pulsa <strong>Sincronizar</strong> en Cuenta Nube.
                  </p>
                ) : (
                  <div className="space-y-1">
                    {leaderboard.slice(0, 10).map((row, idx) => (
                      <div
                        key={row.id}
                        className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded bg-[#0A1424] border border-[#FFFFFF]/8"
                      >
                        <div className="min-w-0 truncate">
                          <span className="font-mono text-[#7DC4FF] mr-2">#{idx + 1}</span>
                          <strong className="text-[#F5D680]">{row.heroName}</strong>
                          <span className="text-[#BFD9F5] ml-1.5">Nv.{row.level} {row.cls}</span>
                        </div>
                        <div className="flex items-center gap-2 shrink-0 text-[10px]">
                          <span style={{ color: FACTION_COLORS[row.faction] ?? '#EAF2FF' }}>{row.faction}</span>
                          <span className="font-mono text-[#FFE8B0]">{row.warPoints}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {tab === 'boss' && (
            <div className="space-y-3">
              <div className="rounded-xl bg-[#1E1029] border-2 border-[#A855F7]/75 p-4 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h3 className="text-base font-bold text-[#E9D5FF]" style={{ fontFamily: 'var(--font-display)' }}>
                      {boss.name}
                    </h3>
                    <p className="text-[11px] text-[#C4B5FD]">
                      Jefe Mundial · Zona: Herida Astral (Negra, Nv. 35–80)
                    </p>
                  </div>
                  <span className="font-mono text-xs text-[#F5D680]">
                    {boss.hp} / {boss.maxHp}
                  </span>
                </div>
                <div className="h-3 rounded bg-[#0C0612] overflow-hidden border border-[#A855F7]/40">
                  <div
                    className="h-full bg-gradient-to-r from-[#9333EA] to-[#E879F9] transition-[width] duration-200"
                    style={{ width: `${bossPct}%` }}
                  />
                </div>
                <p className="text-[11px] text-[#D8B4FE]">
                  {boss.hp <= 0
                    ? '¡Derrotado! Reaparecerá automáticamente en breve.'
                    : boss.lastHitBy
                    ? `Último impacto registrado: ${boss.lastHitBy}. El daño se sincroniza en tiempo real entre todos los jugadores.`
                    : 'Camina hacia la Herida Astral y ataca al Dragón de Asteria para contribuir al asalto global.'}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div className="rounded-lg bg-[#10213A] border border-[#4B74A6]/35 p-3 space-y-1">
                  <div className="font-bold text-[#F5D680]">Mazmorras y Jefes</div>
                  <p className="text-[11px] text-[#BFD9F5]">
                    Explora la <strong>Cueva de Cristales</strong> (Nv. 8–16) con cofre del Arquitecto, las <strong>Cumbres Heladas</strong>, <strong>Tierras de Ceniza</strong> y el <strong>Desierto de Drakhar</strong>.
                  </p>
                </div>
                <div className="rounded-lg bg-[#10213A] border border-[#4B74A6]/35 p-3 space-y-1">
                  <div className="font-bold text-[#4ADE80]">Héroes Errantes y Élite</div>
                  <p className="text-[11px] text-[#BFD9F5]">
                    Los campeones errantes patrullan las fronteras y zonas rojas. Al caer sueltan bolsitas de botín con oro y probabilidad de equipo épico/legendario.
                  </p>
                </div>
              </div>
            </div>
          )}

          {tab === 'cloud' && (
            <div className="space-y-3">
              <div className="rounded-lg bg-[#10213A] border border-[#4B74A6]/45 p-4 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="font-bold text-[#F5D680] text-sm">
                      {cloudUser ? `Conectado como ${cloudUser.displayName || 'Aventurero'}` : 'Guardado local activo'}
                    </div>
                    <p className="text-[11px] text-[#BFD9F5]">{cloudStatus}</p>
                  </div>
                  {cloudUser ? (
                    <button
                      type="button"
                      onClick={onSignOut}
                      className="px-3 py-1.5 rounded-lg bg-[#3B1818] hover:bg-[#5A2424] border border-[#F87171]/50 text-[#FECACA] flex items-center gap-1.5 cursor-pointer"
                    >
                      <LogOut className="w-3.5 h-3.5" /> Salir
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={onSignIn}
                      className="px-3.5 py-2 rounded-lg bg-[#E8B84E] hover:bg-[#F5CC6C] text-[#14100A] font-bold flex items-center gap-1.5 cursor-pointer"
                    >
                      <LogIn className="w-4 h-4" /> Entrar con Google
                    </button>
                  )}
                </div>

                {cloudUser && (
                  <button
                    type="button"
                    disabled={cloudSyncing}
                    onClick={onSyncNow}
                    className="w-full py-2 rounded-lg bg-[#2563EB] hover:bg-[#3B82F6] disabled:opacity-55 text-white font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${cloudSyncing ? 'animate-spin' : ''}`} />
                    {cloudSyncing ? 'Sincronizando con Firestore...' : 'Sincronizar héroe y guerra de facciones ahora'}
                  </button>
                )}
              </div>

              <div className="rounded-lg bg-[#0A1424] border border-[#4B74A6]/30 p-3 text-[11px] text-[#9CC0E8] space-y-1">
                <p><strong>Seguridad del mundo persistente:</strong> Solo tú puedes modificar tus héroes y tu correo nunca se almacena en la base de datos pública.</p>
                <p>Tus cambios locales siguen funcionando incluso si juegas sin conexión y se respaldan automáticamente al iniciar sesión.</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
