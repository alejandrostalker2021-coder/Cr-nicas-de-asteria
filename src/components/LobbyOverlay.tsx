import { useState } from 'react';
import {
  Award,
  Coins,
  Compass,
  Crown,
  Map as MapIcon,
  Play,
  Plus,
  Settings,
  Shield,
  Skull,
  Sparkles,
  Swords,
  User,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  BASE_CLASSES,
  BaseClassId,
  RACES,
  RaceId,
  SHEET_SHOWCASE_PRESETS,
} from '../asteria/data';
import { AsteriaEngine, AsteriaSnapshot } from '../asteria/engine';
import { ACHIEVEMENTS } from '../asteria/progression';
import { WORLD_ZONES } from '../asteria/worldZones';

type LobbySection = 'profile' | 'heroes' | 'collection';

interface LobbyOverlayProps {
  snap: AsteriaSnapshot;
  engine: AsteriaEngine | null;
  onlineCount?: number;
  onOpenMmo?: () => void;
  onOpenSettings: () => void;
  onOpenMap: () => void;
  onOpenDrawer: (tab: 'quests' | 'achievements' | 'factions' | 'events') => void;
  onStartGame: () => void;
}

export function LobbyOverlay({
  snap,
  engine,
  onlineCount = 1,
  onOpenMmo,
  onOpenSettings,
  onOpenMap,
  onOpenDrawer,
  onStartGame,
}: LobbyOverlayProps) {
  const [section, setSection] = useState<LobbySection>('profile');
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newName, setNewName] = useState('');
  const [newRace, setNewRace] = useState<RaceId>('elf');
  const [newBase, setNewBase] = useState<BaseClassId>('mago');

  const raceInfo = RACES[snap.race];
  const baseInfo = BASE_CLASSES[snap.baseClass];
  const unlockedAch = ACHIEVEMENTS.filter((a) => {
    const val =
      a.id.startsWith('ach_kills')
        ? snap.defeatedCount
        : a.id.startsWith('ach_zones')
        ? snap.discoveredZones.length
        : a.id === 'ach_items_12'
        ? snap.inventory.length + Object.keys(snap.equippedItems).length
        : a.id === 'ach_rep_250'
        ? Math.max(0, ...Object.values(snap.reputation))
        : snap.openedChests.includes('chest_cueva')
        ? 1
        : 0;
    return val >= a.target;
  }).length;

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    engine?.createHero(newName || `${RACES[newRace].name} ${BASE_CLASSES[newBase].name}`, newRace, newBase);
    setNewName('');
    setShowCreateForm(false);
    setSection('profile');
  };

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between text-[#EAF2FF]">
      {/* TOP BAR estilo Zona Personal de MLBB */}
      <div className="flex items-center justify-between px-3 py-1.5 sm:px-4 sm:py-2.5 bg-[#0A1424]/88 border-b border-[#4B74A6]/45 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <span
            className="text-sm sm:text-base font-bold text-[#F5D680] tracking-[0.04em] truncate"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            Zona Personal de {snap.heroName.toUpperCase()}
          </span>
          <span className="hidden md:inline text-[11px] font-mono text-[#9CC0E8]">
            · {raceInfo.capitalName}
          </span>
        </div>

        <div className="pointer-events-auto flex items-center gap-2">
          {onOpenMmo && (
            <button
              type="button"
              onClick={onOpenMmo}
              className="px-3 py-2 rounded-lg bg-[#142D4E] hover:bg-[#1E406E] border border-[#4ADE80]/60 text-xs font-semibold text-[#EAF2FF] flex items-center gap-1.5 cursor-pointer"
            >
              <Users className="w-4 h-4 text-[#4ADE80]" />
              <span className="hidden sm:inline">Mundo</span>
              <span className="font-mono text-[10px] text-[#86EFAC]">{onlineCount}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => engine?.toggleMute()}
            aria-label={snap.muted ? 'Activar sonido' : 'Silenciar'}
            className="h-9 w-9 rounded-lg bg-[#12243F] border border-[#4B74A6]/50 hover:bg-[#1B355C] flex items-center justify-center text-[#BFD9F5] cursor-pointer"
          >
            {snap.muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={onOpenSettings}
            className="px-3.5 py-2 rounded-lg bg-[#163052] hover:bg-[#224778] border border-[#7DC4FF]/60 text-xs font-semibold text-[#EAF2FF] flex items-center gap-1.5 cursor-pointer"
          >
            <Settings className="w-4 h-4 text-[#7DC4FF]" />
            <span>Configuraciones</span>
          </button>
        </div>
      </div>

      {/* MAIN BODY: Left Rail (MLBB) + Center Profile/Roster over live 3D N64 Hero + Right Quick Rail */}
      <div className="flex-1 min-h-0 flex justify-between overflow-hidden">
        {/* Left Navigation Rail */}
        <aside className="pointer-events-auto w-[132px] sm:w-[172px] bg-[#0A1628]/86 border-r border-[#4B74A6]/35 flex flex-col justify-between p-2 sm:p-2.5 overflow-y-auto asteria-scroll shrink-0">
          <nav className="space-y-1">
            {[
              { id: 'profile' as const, label: 'Perfil', icon: User },
              { id: 'heroes' as const, label: 'Héroes', icon: Users },
              { id: 'collection' as const, label: 'Colección', icon: Sparkles },
            ].map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setSection(id)}
                className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                  section === id
                    ? 'bg-gradient-to-r from-[#235694] to-[#122D52] border border-[#7DC4FF]/75 text-white'
                    : 'text-[#B5CDE8] hover:bg-[#132845] border border-transparent'
                }`}
              >
                <Icon className="w-4 h-4 text-[#7DC4FF]" />
                <span>{label}</span>
              </button>
            ))}

            <div className="h-px bg-[#4B74A6]/25 my-2" />

            <button
              type="button"
              onClick={() => onOpenDrawer('quests')}
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs text-[#B5CDE8] hover:bg-[#132845] cursor-pointer"
            >
              <Swords className="w-4 h-4 text-[#E8B84E]" />
              <span>Misiones</span>
            </button>
            <button
              type="button"
              onClick={() => onOpenDrawer('achievements')}
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs text-[#B5CDE8] hover:bg-[#132845] cursor-pointer"
            >
              <Award className="w-4 h-4 text-[#E8B84E]" />
              <span>Logros</span>
            </button>
            <button
              type="button"
              onClick={onOpenMap}
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs text-[#B5CDE8] hover:bg-[#132845] cursor-pointer"
            >
              <Compass className="w-4 h-4 text-[#7DC4FF]" />
              <span>Mapa Mundial</span>
            </button>
          </nav>

          {/* Main CTA */}
          <button
            type="button"
            onClick={onStartGame}
            className="w-full py-3 rounded-lg bg-[#E8B84E] hover:bg-[#F5CC6C] text-[#14100A] font-bold text-xs uppercase tracking-[0.06em] shadow-[0_8px_20px_rgba(0,0,0,0.5)] flex items-center justify-center gap-1.5 cursor-pointer"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            <Play className="w-4 h-4 fill-current" />
            Jugar
          </button>
        </aside>

        {/* Center-Left Translucent MLBB Profile / Hero Roster / Showcase */}
        <div className="flex-1 min-w-0 p-2 sm:p-4 flex flex-col justify-between overflow-y-auto asteria-scroll">
          {section === 'profile' && (
            <div className="pointer-events-auto max-w-[490px] space-y-2 sm:space-y-3">
              {/* Player Identity Card */}
              <div className="asteria-lobby-card bg-[#0B1930]/84 border border-[#4B74A6]/55 rounded-xl p-3 shadow-[0_12px_32px_rgba(0,0,0,0.55)]">
                <div className="flex items-center gap-3.5">
                  {/* Avatar Crest */}
                  <div className="h-14 w-14 rounded-xl border-2 border-[#E8B84E] bg-[#162C4F] flex flex-col items-center justify-center shrink-0">
                    <Crown className="w-6 h-6 text-[#F5D680]" />
                    <span className="text-[10px] font-mono text-[#7DC4FF]">Nv.{snap.level}</span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h2 className="text-lg font-bold text-white truncate" style={{ fontFamily: 'var(--font-display)' }}>
                        {snap.heroName}
                      </h2>
                      <span className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-[#1E3B63] text-[#9ED1FF]">
                        ID {snap.heroId.slice(-5).toUpperCase()}
                      </span>
                    </div>
                    <p className="text-xs text-[#BFD9F5]">
                      {raceInfo.name} · {raceInfo.faction} ·{' '}
                      <span className="text-[#F5D680] font-semibold">
                        {snap.specialized ? snap.cls : `${baseInfo.name} (${snap.cls})`}
                      </span>
                    </p>
                    <p className="text-[11px] text-[#8FB1D6] mt-0.5">
                      Zona actual: {snap.zone} · {snap.gold} oro · {snap.bagsCollected} bolsitas
                    </p>
                  </div>
                </div>
              </div>

              {/* MLBB-style Medals / Crest Grid */}
              <div className="asteria-lobby-card bg-[#0B1930]/80 border border-[#4B74A6]/45 rounded-xl p-3 shadow-[0_10px_28px_rgba(0,0,0,0.45)]">
                <div className="grid grid-cols-3 gap-1.5 sm:gap-2.5 text-center">
                  <MedalTile icon={Shield} color="#4ADE80" title="Rango actual" value={`Nv. ${snap.level}`} />
                  <MedalTile
                    icon={Crown}
                    color="#F5D680"
                    title="División Nv. 30"
                    value={snap.specialized ? snap.cls : `${Math.min(30, snap.level)}/30`}
                  />
                  <MedalTile icon={Coins} color="#FBBF24" title="Bolsitas botín" value={`${snap.bagsCollected}`} />
                  <MedalTile icon={Swords} color="#F87171" title="Mobs abatidos" value={`${snap.defeatedCount}`} />
                  <MedalTile icon={Skull} color="#C084FC" title="Jefes vencidos" value={`${snap.bossDefeatedNames.length}`} />
                  <MedalTile icon={Compass} color="#60A5FA" title="Zonas vistas" value={`${snap.discoveredZones.length}/10`} />
                </div>

                <div className="mt-3 pt-2.5 border-t border-[#4B74A6]/30 flex items-center justify-between text-[11px] text-[#B5CDE8]">
                  <span>Logros: {unlockedAch}/{ACHIEVEMENTS.length}</span>
                  <button
                    type="button"
                    onClick={() => {
                      setSection('heroes');
                      setShowCreateForm(true);
                    }}
                    className="text-[#F5D680] hover:underline font-semibold flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" /> Crear otro héroe
                  </button>
                </div>
              </div>

              {/* Compact Armor Archetype Quick Switch */}
              <div className="bg-[#0B1930]/80 border border-[#4B74A6]/40 rounded-xl p-2 overflow-x-auto asteria-scroll">
                <div className="flex items-center gap-1.5 min-w-max">
                  {SHEET_SHOWCASE_PRESETS.slice(0, 8).map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => engine?.applyShowcasePreset(preset.race, preset.cls, preset.branch)}
                      className="px-2.5 py-1 rounded bg-[#142947] hover:bg-[#1E3B66] border border-[#4B74A6]/40 text-[10px] text-[#EAF2FF] flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                    >
                      <span className="w-2 h-2 rounded-full" style={{ backgroundColor: preset.accent }} />
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {section === 'heroes' && (
            <div className="pointer-events-auto max-w-[540px] bg-[#0B1930]/90 border border-[#4B74A6]/55 rounded-xl p-4 shadow-[0_14px_38px_rgba(0,0,0,0.6)] space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-base font-bold text-[#F5D680]" style={{ fontFamily: 'var(--font-display)' }}>
                  Mis Héroes ({snap.heroes.length})
                </h2>
                <button
                  type="button"
                  onClick={() => setShowCreateForm((v) => !v)}
                  className="px-3 py-1.5 rounded-lg bg-[#E8B84E] text-[#14100A] font-bold text-xs flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> {showCreateForm ? 'Cancelar' : 'Nuevo Héroe'}
                </button>
              </div>

              {showCreateForm && (
                <form onSubmit={handleCreate} className="rounded-lg border border-[#7DC4FF]/50 bg-[#102442] p-3.5 space-y-3 text-xs">
                  <div>
                    <label className="block text-[11px] text-[#9CC0E8] mb-1">Nombre del héroe</label>
                    <input
                      type="text"
                      maxLength={22}
                      placeholder="Ej. Kael, Lyra, Grom..."
                      value={newName}
                      onChange={(e) => setNewName(e.target.value)}
                      className="w-full px-3 py-2 rounded bg-[#081322] border border-[#4B74A6]/50 text-white"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] text-[#9CC0E8] mb-1">
                      Raza y capital de facción inicial
                    </label>
                    <div className="grid grid-cols-2 gap-1.5">
                      {(Object.keys(RACES) as RaceId[]).map((rid) => {
                        const r = RACES[rid];
                        return (
                          <button
                            key={rid}
                            type="button"
                            onClick={() => setNewRace(rid)}
                            className={`p-2 rounded border text-left cursor-pointer ${
                              newRace === rid
                                ? 'bg-[#1F4A80] border-[#7DC4FF] text-white'
                                : 'bg-[#091526] border-[#4B74A6]/35 text-[#B5CDE8]'
                            }`}
                          >
                            <div className="font-bold">{r.name}</div>
                            <div className="text-[10px] text-[#9CC0E8]">{r.capitalName}</div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] text-[#9CC0E8] mb-1">
                      Clase base (se divide en sus especializaciones en Nv. 30)
                    </label>
                    <div className="grid grid-cols-2 gap-1.5">
                      {(Object.keys(BASE_CLASSES) as BaseClassId[]).map((bid) => {
                        const bc = BASE_CLASSES[bid];
                        return (
                          <button
                            key={bid}
                            type="button"
                            onClick={() => setNewBase(bid)}
                            className={`p-2 rounded border text-left cursor-pointer ${
                              newBase === bid
                                ? 'bg-[#1F4A80] border-[#F5D680] text-white'
                                : 'bg-[#091526] border-[#4B74A6]/35 text-[#B5CDE8]'
                            }`}
                          >
                            <div className="font-bold" style={{ color: bc.accent }}>{bc.name}</div>
                            <div className="text-[10px] text-[#9CC0E8]">
                              {bc.specializations.map((s) => s.cls).join(' · ')}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="w-full py-2.5 rounded-lg bg-[#E8B84E] hover:bg-[#F5CC6C] text-[#14100A] font-bold cursor-pointer"
                  >
                    Crear y aparecer en {RACES[newRace].capitalName}
                  </button>
                </form>
              )}

              <div className="space-y-2">
                {snap.heroes.map((h) => {
                  const active = h.id === snap.heroId;
                  return (
                    <div
                      key={h.id}
                      className={`flex items-center justify-between gap-2 p-2.5 rounded-lg border ${
                        active ? 'bg-[#1B3A66] border-[#F5D680]' : 'bg-[#0F2038] border-[#4B74A6]/35'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="font-bold text-white text-xs truncate">
                          {h.name} · <span className="text-[#F5D680]">Nv. {h.level}</span>
                        </div>
                        <div className="text-[10px] text-[#BFD9F5]">
                          {RACES[h.race].name} · {h.cls} · {WORLD_ZONES[h.zoneId].shortName} · {h.gold} oro
                        </div>
                      </div>
                      {active ? (
                        <span className="text-[10px] font-semibold text-[#F5D680] px-2">Activo</span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => engine?.switchHero(h.id)}
                          className="px-3 py-1.5 rounded bg-[#265A99] hover:bg-[#3272C0] text-white text-[11px] font-semibold cursor-pointer"
                        >
                          Usar
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {section === 'collection' && (
            <div className="pointer-events-auto max-w-[520px] bg-[#0B1930]/90 border border-[#4B74A6]/55 rounded-xl p-4 space-y-2.5 text-xs">
              <h2 className="text-base font-bold text-[#F5D680]" style={{ fontFamily: 'var(--font-display)' }}>
                Colección de Armaduras y Divisiones Nv. 30
              </h2>
              <p className="text-[#B5CDE8]">
                Las 4 clases base se dividen en sus 13 especializaciones al alcanzar Nivel 30. Haz clic para previsualizar en vivo.
              </p>
              <div className="grid grid-cols-2 gap-2 pt-1">
                {SHEET_SHOWCASE_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => engine?.applyShowcasePreset(preset.race, preset.cls, preset.branch)}
                    className="p-2.5 rounded-lg bg-[#122645] hover:bg-[#1D3B68] border border-[#4B74A6]/45 text-left cursor-pointer"
                  >
                    <div className="font-bold text-white flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: preset.accent }} />
                      {preset.label}
                    </div>
                    <div className="text-[10px] text-[#9CC0E8] mt-0.5">{RACES[preset.race].name} · {preset.cls}</div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Subtle control hint at bottom of center area */}
          <p className="text-[11px] text-[#E6DEC8]/85 drop-shadow-[0_1px_4px_rgba(0,0,0,0.8)] pt-2">
            Arrastra para girar al héroe · Terreno isométrico fijo N64 / OoT · Guardado automático activo
          </p>
        </div>

        {/* Right Quick Rail estilo MLBB */}
        <aside className="pointer-events-auto hidden md:flex flex-col items-center justify-center gap-5 w-[68px] bg-[#0A1628]/65 border-l border-[#4B74A6]/25 shrink-0">
          <button
            type="button"
            onClick={() => setSection('heroes')}
            className="flex flex-col items-center gap-1 text-[10px] text-[#BFD9F5] hover:text-white cursor-pointer"
          >
            <Users className="w-5 h-5" />
            <span>Héroes</span>
          </button>
          <button
            type="button"
            onClick={() => onOpenDrawer('factions')}
            className="flex flex-col items-center gap-1 text-[10px] text-[#BFD9F5] hover:text-white cursor-pointer"
          >
            <Shield className="w-5 h-5" />
            <span>Facciones</span>
          </button>
          <button
            type="button"
            onClick={onOpenMap}
            className="flex flex-col items-center gap-1 text-[10px] text-[#BFD9F5] hover:text-white cursor-pointer"
          >
            <MapIcon className="w-5 h-5" />
            <span>Mapa</span>
          </button>
        </aside>
      </div>
    </div>
  );
}

function MedalTile({
  icon: Icon,
  color,
  title,
  value,
}: {
  icon: typeof Shield;
  color: string;
  title: string;
  value: string;
}) {
  return (
    <div className="rounded-lg bg-[#0F213B] border border-[#4B74A6]/35 p-2 flex flex-col items-center gap-1">
      <div
        className="h-9 w-9 rounded-full flex items-center justify-center border"
        style={{ borderColor: color, backgroundColor: `${color}22` }}
      >
        <Icon className="w-4 h-4" style={{ color }} />
      </div>
      <span className="text-xs font-bold font-mono text-white">{value}</span>
      <span className="text-[10px] text-[#9CC0E8] leading-tight">{title}</span>
    </div>
  );
}
