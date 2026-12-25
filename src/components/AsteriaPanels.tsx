import {
  Award,
  Backpack,
  Calendar,
  Flag,
  GitBranch,
  Hammer,
  Info,
  Lock,
  Package,
  Save,
  ScrollText,
  Shield,
  ShoppingBag,
  Sparkles,
  Swords,
  User,
  Wrench,
  X,
} from 'lucide-react';
import {
  CLASS_WEAPONS,
  EQUIPMENT_LABELS,
  EquipSlotId,
  getBranchNames,
  RACES,
  SHIELD_CLASSES,
  TWO_HANDED,
  WEAPON_LABELS,
} from '../asteria/data';
import { AsteriaEngine, AsteriaSnapshot } from '../asteria/engine';
import {
  ArmorAccessorySlot,
  ITEM_MAP,
  MERCHANT_STOCK_IDS,
  RARITY_META,
  SLOT_LABELS_10,
  STAT_LABELS,
  SUPPLY_CATALOG,
  SUPPLY_MAP,
} from '../asteria/items';
import {
  ACHIEVEMENTS,
  EVENTS_CALENDAR,
  FACTIONS,
  getReputationTier,
  PENDING_MULTIPLAYER_ROADMAP,
  STARTER_QUESTS,
} from '../asteria/progression';
import { getTalentTreeForClass, RACE_TRAITS } from '../asteria/talents';
import { WORLD_ZONES, ZoneNpcDef } from '../asteria/worldZones';
import { PotionIconSvg, SkillIconSvg } from './SkillIcons';

export type PanelTabId = 'character' | 'skills' | 'talents' | 'inventory' | 'quests' | 'factions' | 'achievements' | 'events' | 'roadmap';

interface AsteriaDrawerProps {
  activeTab: PanelTabId;
  snap: AsteriaSnapshot;
  engine: AsteriaEngine | null;
  onSelectTab: (tab: PanelTabId) => void;
  onClose: () => void;
}

const TABS: { id: PanelTabId; label: string; icon: typeof User }[] = [
  { id: 'character', label: 'Héroe', icon: User },
  { id: 'skills', label: 'Habilidades', icon: Swords },
  { id: 'talents', label: 'Talentos', icon: GitBranch },
  { id: 'inventory', label: 'Equipo', icon: Backpack },
  { id: 'quests', label: 'Misiones', icon: ScrollText },
  { id: 'factions', label: 'Facciones', icon: Flag },
  { id: 'achievements', label: 'Logros', icon: Award },
  { id: 'events', label: 'Eventos', icon: Calendar },
  { id: 'roadmap', label: 'Futuro', icon: Info },
];

export function AsteriaDrawer({ activeTab, snap, engine, onSelectTab, onClose }: AsteriaDrawerProps) {
  const branches = getBranchNames(snap.cls);
  const ownedTotal = snap.inventory.length + Object.keys(snap.equippedItems).length;
  const maxRep = Math.max(0, ...Object.values(snap.reputation));

  return (
    <div
      className="fixed inset-y-4 right-3 sm:right-4 z-30 w-[94vw] max-w-[410px] flex flex-col bg-[#12171F] border-2 border-[#C9A65E]/70 rounded-xl shadow-[0_24px_64px_rgba(0,0,0,0.8)] overflow-hidden"
      role="dialog"
      aria-label="Panel del personaje"
    >
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 bg-[#1D2430] border-b border-[#C9A65E]/40">
        <div className="min-w-0">
          <h3 className="text-sm font-bold text-[#F2DFB6] truncate" style={{ fontFamily: 'var(--font-display)' }}>
            {RACES[snap.race].name} · {snap.cls}
          </h3>
          <p className="text-[11px] font-mono text-[#E8C77B]">
            Nv. {snap.level} · {snap.gold} oro · {snap.zone}
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Cerrar panel"
          className="h-8 w-8 rounded-lg bg-[#12171F] border border-[#C9A65E]/35 text-[#C8C3B8] hover:text-white flex items-center justify-center cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Tab strip */}
      <div className="flex items-center gap-1 px-2 py-1.5 bg-[#0F131A] border-b border-[#C9A65E]/25 overflow-x-auto asteria-scroll">
        {TABS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => onSelectTab(id)}
            className={`px-2.5 py-1.5 rounded-md text-[11px] flex items-center gap-1 shrink-0 cursor-pointer transition-colors ${
              activeTab === id
                ? 'bg-[#C9A65E] text-[#14100A] font-semibold'
                : 'text-[#C8C3B8] hover:bg-[#1D2430] hover:text-[#F4EFE1]'
            }`}
          >
            <Icon className="w-3.5 h-3.5" />
            <span>{label}</span>
          </button>
        ))}
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto asteria-scroll p-4 space-y-3 text-xs">
        {activeTab === 'character' && (
          <>
            <div className="rounded-lg border border-[#C9A65E]/35 bg-[#18202B] p-3 space-y-1.5">
              <div className="flex justify-between text-[#F2DFB6] font-semibold">
                <span>Nivel {snap.level} / 80</span>
                <span className="font-mono text-[#E8C77B]">{snap.xp} / {snap.xpNeeded} XP</span>
              </div>
              <div className="h-2 rounded bg-[#0C1016] overflow-hidden">
                <div
                  className="h-full bg-[#E8C77B] transition-[width] duration-150"
                  style={{ width: `${Math.min(100, (snap.xp / Math.max(1, snap.xpNeeded)) * 100)}%` }}
                />
              </div>
              <p className="text-[11px] text-[#B8B4AA]">
                Facción: <span className="text-[#F2DFB6]">{RACES[snap.race].faction}</span> · Rama: <span className="text-[#F2DFB6]">{branches[snap.branch]}</span>
              </p>
              <p className="text-[11px] text-[#A8A49A]">
                Puntos de habilidad: <span className="font-mono text-[#E8C77B]">{snap.skillPoints}</span> ·{' '}
                {snap.level >= 30 ? 'Especialización Nv. 30 desbloqueada.' : 'Especialización disponible en Nv. 30.'}
              </p>
            </div>

            <div>
              <h4 className="text-[11px] uppercase tracking-wider text-[#E8C77B] font-semibold mb-2">
                12 Estadísticas del Personaje
              </h4>
              <div className="grid grid-cols-2 gap-1.5">
                {STAT_LABELS.map((s) => (
                  <div
                    key={s.key}
                    className="flex items-center justify-between px-2.5 py-1.5 rounded bg-[#18202B] border border-[#FFFFFF]/8"
                  >
                    <span className="text-[#C8C3B8]">{s.label}</span>
                    <span className="font-mono text-[#F7E9C8] font-semibold">
                      {snap.stats[s.key]}
                      {s.suffix ?? ''}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="pt-2 border-t border-[#C9A65E]/25 space-y-2">
              <h4 className="text-[11px] uppercase tracking-wider text-[#E8C77B] font-semibold">
                Apariencia visual de armadura y arma
              </h4>
              {(Object.keys(EQUIPMENT_LABELS) as EquipSlotId[]).map((slot) => {
                const isOff = slot === 'offhand';
                const offDisabled =
                  isOff && (!SHIELD_CLASSES.includes(snap.cls) || TWO_HANDED.includes(snap.gear.weapon));
                const options =
                  slot === 'weapon' ? ['', ...CLASS_WEAPONS[snap.cls]] : isOff ? ['', 'shield'] : ['', slot];
                return (
                  <label key={slot} className="flex items-center justify-between gap-2">
                    <span className="text-[#C8C3B8]">{EQUIPMENT_LABELS[slot]}</span>
                    <select
                      value={snap.gear[slot]}
                      disabled={offDisabled}
                      onChange={(e) => engine?.setGearSlot(slot, e.target.value)}
                      className="w-[165px] bg-[#1C2330] text-[#F4EFE1] border border-[#C9A65E]/30 rounded px-2 py-1 disabled:opacity-45 cursor-pointer"
                    >
                      {options.map((opt) => (
                        <option key={opt || 'none'} value={opt}>
                          {opt === '' ? '— Ninguno —' : WEAPON_LABELS[opt] ?? `${EQUIPMENT_LABELS[slot]} de clase`}
                        </option>
                      ))}
                    </select>
                  </label>
                );
              })}
              <button
                type="button"
                onClick={() => engine?.saveState()}
                className="w-full py-2 mt-2 rounded-lg bg-[#C9A65E] hover:bg-[#DFBC72] text-[#14100A] font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" /> Guardar progreso local
              </button>
            </div>
          </>
        )}

        {activeTab === 'skills' && (() => {
          const trait = RACE_TRAITS[snap.race];
          return (
            <div className="space-y-3">
              <h4 className="text-[11px] uppercase tracking-wider text-[#E8C77B] font-semibold">
                6 Habilidades de {snap.cls}
              </h4>
              <div className="space-y-1.5">
                {snap.skills.map((sk, idx) => (
                  <div
                    key={sk.name + idx}
                    className="rounded-lg border border-[#4B74A6]/45 bg-[#122033] p-2.5 flex items-start gap-2.5"
                  >
                    <div className="h-10 w-10 rounded-full bg-[#0C1626] border border-[#7DC4FF]/70 flex items-center justify-center shrink-0">
                      <SkillIconSvg icon={sk.icon} className="w-6 h-6" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-[#F2DFB6] truncate">
                          [{idx + 1}] {sk.name}
                        </span>
                        <span className="text-[10px] font-mono text-[#7DC4FF] shrink-0">
                          {sk.cooldown}s
                        </span>
                      </div>
                      <p className="text-[11px] text-[#C8C3B8] mt-0.5">{sk.desc}</p>
                      <div className="flex flex-wrap gap-2 mt-1 text-[10px] font-mono text-[#A8C2E0]">
                        <span>Maná: {sk.manaCost}</span>
                        <span>Alcance: {sk.range > 0 ? `${sk.range}m` : 'Propio'}</span>
                        <span>Nv. {sk.levelReq}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="pt-2 border-t border-[#C9A65E]/25">
                <h4 className="text-[11px] uppercase tracking-wider text-[#4ADE80] font-semibold mb-1.5">
                  Habilidad Racial Activa ({RACES[snap.race].name})
                </h4>
                <div className="rounded-lg border border-[#4ADE80]/45 bg-[#102618] p-2.5 flex items-start gap-2.5">
                  <div className="h-10 w-10 rounded-full bg-[#0B1B11] border border-[#4ADE80]/80 flex items-center justify-center shrink-0">
                    <SkillIconSvg icon={trait.activeSkill.icon} className="w-6 h-6" />
                  </div>
                  <div className="min-w-0">
                    <div className="font-bold text-[#BBF7D0]">
                      [R] {trait.activeSkill.name} · <span className="font-mono text-[10px]">{trait.activeSkill.cooldown}s</span>
                    </div>
                    <p className="text-[11px] text-[#DCFCE7]">{trait.activeSkill.desc}</p>
                    <p className="text-[10px] text-[#86EFAC] mt-1">Pasiva: {trait.passiveName} — {trait.passiveDesc}</p>
                  </div>
                </div>
              </div>
            </div>
          );
        })()}

        {activeTab === 'talents' && (() => {
          const trait = RACE_TRAITS[snap.race];
          const tree = getTalentTreeForClass(snap.cls);
          return (
            <div className="space-y-3">
              {/* Pasiva y habilidad racial */}
              <div className="rounded-lg border border-[#7DC4FF]/45 bg-[#112036] p-3 space-y-2">
                <div className="flex items-center gap-2">
                  <SkillIconSvg icon={trait.activeSkill.icon} className="w-8 h-8 shrink-0" />
                  <div className="min-w-0">
                    <div className="font-bold text-[#FFE8A6]">
                      Raza {RACES[snap.race].name} · {trait.passiveName}
                    </div>
                    <div className="text-[11px] text-[#BFD9F5]">{trait.passiveDesc}</div>
                  </div>
                </div>
                <div className="text-[10px] text-[#9CC0E8] border-t border-[#4B74A6]/30 pt-1.5">
                  Activa racial: <strong className="text-[#F5D680]">{trait.activeSkill.name}</strong> ({trait.activeSkill.cooldown}s) — {trait.activeSkill.desc}
                </div>
              </div>

              {/* Árbol de talentos de 3 ramas (bloqueable permanentemente tras Nv. 30) */}
              <div className="flex items-center justify-between">
                <h4 className="text-[11px] uppercase tracking-wider text-[#E8C77B] font-semibold">
                  Árbol de Talentos ({snap.cls})
                </h4>
                <span className="font-mono text-[11px] text-[#7DC4FF]">
                  Pts: {snap.skillPoints}
                </span>
              </div>

              {!snap.specialized ? (
                <div className="rounded-lg border border-[#E8B84E]/45 bg-[#2A1F10] p-3 text-[11px] text-[#FFE8B0]">
                  Alcanza el <strong>Nivel 30</strong> y elige tu clase derivada para desbloquear el árbol de talentos de 3 ramas. Una vez elijas una rama, las otras dos quedarán <strong>bloqueadas permanentemente</strong>.
                </div>
              ) : snap.lockedBranch === null ? (
                <div className="rounded-lg border border-[#F5D680]/60 bg-[#2C200E] p-2.5 text-[11px] text-[#FFE8A6]">
                  Elige <strong>una sola rama</strong> acorde a tu estilo de juego. Las otras dos no podrán abrirse después.
                </div>
              ) : (
                <div className="rounded-lg border border-[#4ADE80]/45 bg-[#102618] p-2.5 text-[11px] text-[#BBF7D0] flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5 shrink-0" />
                  Rama elegida permanentemente: <strong>{tree[snap.lockedBranch]?.name}</strong>.
                </div>
              )}

              <div className="space-y-2.5">
                {tree.map((br) => {
                  const isChosen = snap.lockedBranch === br.index;
                  const isLockedOut = snap.lockedBranch !== null && snap.lockedBranch !== br.index;
                  return (
                    <div
                      key={br.index}
                      className={`rounded-lg border p-2.5 space-y-2 ${
                        isLockedOut
                          ? 'bg-[#12161E]/70 border-[#FFFFFF]/10 opacity-55'
                          : isChosen
                          ? 'bg-[#162235] border-2'
                          : 'bg-[#18202B] border-[#C9A65E]/35'
                      }`}
                      style={isChosen ? { borderColor: br.accent } : undefined}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="font-bold flex items-center gap-1.5" style={{ color: br.accent }}>
                            {isLockedOut && <Lock className="w-3 h-3" />}
                            <span>{br.name}</span>
                          </div>
                          <div className="text-[10px] text-[#C8C3B8]">{br.roleLabel} · {br.desc}</div>
                        </div>
                        {snap.specialized && snap.lockedBranch === null && (
                          <button
                            type="button"
                            onClick={() => engine?.lockTalentBranch(br.index)}
                            className="px-2.5 py-1 rounded bg-[#E8B84E] hover:bg-[#F5CC6C] text-[#14100A] font-bold text-[10px] shrink-0 cursor-pointer"
                          >
                            Elegir rama
                          </button>
                        )}
                      </div>

                      <div className="space-y-1.5 pt-1 border-t border-[#FFFFFF]/8">
                        {br.nodes.map((node) => {
                          const rank = snap.talentRanks[node.id] ?? 0;
                          const canInvest = isChosen && snap.skillPoints > 0 && rank < node.maxRank;
                          return (
                            <div key={node.id} className="flex items-center justify-between gap-2 px-2 py-1.5 rounded bg-[#0E1520] border border-[#FFFFFF]/8">
                              <div className="min-w-0">
                                <div className="text-[11px] font-semibold text-[#F2DFB6]">
                                  {node.name} <span className="font-mono text-[#7DC4FF]">({rank}/{node.maxRank})</span>
                                </div>
                                <div className="text-[10px] text-[#A8A49A]">{node.desc}</div>
                              </div>
                              {isChosen && (
                                <button
                                  type="button"
                                  disabled={!canInvest}
                                  onClick={() => engine?.investTalentPoint(node.id)}
                                  className="px-2 py-1 rounded bg-[#2563EB] disabled:bg-[#2F3745] disabled:text-[#7E8796] text-white font-bold text-[11px] cursor-pointer shrink-0"
                                >
                                  +
                                </button>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })()}

        {activeTab === 'inventory' && (
          <>
            <div className="flex items-center justify-between">
              <h4 className="text-[11px] uppercase tracking-wider text-[#E8C77B] font-semibold">
                Equipado (10 ranuras)
              </h4>
              {snap.minDurabilityPct < 100 && (
                <span className="text-[10px] font-mono text-[#F87171]">
                  Durab. mín: {snap.minDurabilityPct}% (Herrero en tu capital)
                </span>
              )}
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {(Object.keys(SLOT_LABELS_10) as ArmorAccessorySlot[]).map((slot) => {
                const it = snap.equippedItems[slot];
                const def = it ? ITEM_MAP[it.itemId] : null;
                const rar = def ? RARITY_META[def.rarity] : null;
                const durPct = it ? Math.round((it.durability / it.maxDurability) * 100) : 0;
                return (
                  <div
                    key={slot}
                    style={{ borderColor: rar ? rar.color : 'rgba(255,255,255,0.12)', backgroundColor: rar ? rar.bg : '#18202B' }}
                    className="rounded-lg border p-2 flex flex-col justify-between min-h-[64px]"
                  >
                    <div className="flex items-center justify-between text-[10px]">
                      <span className="text-[#C8C3B8]">{SLOT_LABELS_10[slot]}</span>
                      {it && (
                        <button
                          type="button"
                          onClick={() => engine?.unequipItem(slot)}
                          className="text-[#E8C77B] hover:underline cursor-pointer"
                        >
                          Quitar
                        </button>
                      )}
                    </div>
                    {def && rar ? (
                      <>
                        <div className="font-semibold text-[11px] leading-tight mt-0.5" style={{ color: rar.color }}>
                          {def.name}
                        </div>
                        <div className="mt-1 h-1 rounded bg-black/40 overflow-hidden">
                          <div className="h-full bg-[#4ADE80]" style={{ width: `${durPct}%`, backgroundColor: durPct < 35 ? '#F87171' : '#4ADE80' }} />
                        </div>
                      </>
                    ) : (
                      <div className="text-[10px] text-[#7A7E87] mt-1">Vacío</div>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="pt-2 border-t border-[#C9A65E]/25">
              <h4 className="text-[11px] uppercase tracking-wider text-[#E8C77B] font-semibold mb-2">
                Mochila ({snap.inventory.length})
              </h4>
              {snap.inventory.length === 0 ? (
                <p className="text-[#9CA3AF]">Sin objetos en la mochila. Derrota enemigos o abre el cofre de la Cueva.</p>
              ) : (
                <div className="space-y-1.5">
                  {snap.inventory.map((it) => {
                    const def = ITEM_MAP[it.itemId];
                    if (!def) return null;
                    const rar = RARITY_META[def.rarity];
                    const canEquip = snap.level >= def.levelReq;
                    return (
                      <div
                        key={it.uid}
                        style={{ borderColor: `${rar.color}88`, backgroundColor: rar.bg }}
                        className="rounded-lg border p-2 flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <div className="font-semibold truncate" style={{ color: rar.color }}>
                            {def.name}
                          </div>
                          <div className="text-[10px] text-[#C8C3B8]">
                            {SLOT_LABELS_10[def.slot]} · Nv. {def.levelReq} · {rar.label}
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={!canEquip}
                          onClick={() => engine?.equipItem(it.uid)}
                          className="px-2.5 py-1 rounded bg-[#C9A65E] disabled:bg-[#3A404A] disabled:text-[#8E95A0] text-[#14100A] font-semibold text-[11px] cursor-pointer shrink-0"
                        >
                          {canEquip ? 'Equipar' : `Nv.${def.levelReq}`}
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
            {/* Insumos (Pociones, elixires y kits obtenidos en misiones) */}
            <div className="pt-2 border-t border-[#C9A65E]/25">
              <h4 className="text-[11px] uppercase tracking-wider text-[#E8C77B] font-semibold mb-2">
                Insumos y consumibles
              </h4>
              <div className="grid grid-cols-1 gap-1.5">
                {SUPPLY_CATALOG.map((sup) => {
                  const qty = snap.supplies[sup.id] ?? 0;
                  return (
                    <div
                      key={sup.id}
                      className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg bg-[#18202B] border border-[#FFFFFF]/10"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <PotionIconSvg id={sup.id} className="w-7 h-7 shrink-0" />
                        <div className="min-w-0">
                          <div className="font-semibold flex items-center gap-1.5 text-[#F2DFB6]">
                            <span className="truncate">{sup.name}</span>
                            <span className="font-mono text-[#E8C77B]">x{qty}</span>
                          </div>
                          <div className="text-[10px] text-[#A8A49A]">{sup.effectLabel}</div>
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={qty <= 0}
                        onClick={() => engine?.useSupply(sup.id)}
                        className="px-2.5 py-1 rounded bg-[#2563EB] disabled:bg-[#3A404A] disabled:text-[#8E95A0] text-white font-semibold text-[11px] cursor-pointer shrink-0"
                      >
                        Usar
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          </>
        )}

        {activeTab === 'quests' && (() => {
          const acceptedQuests = STARTER_QUESTS.filter((q) => snap.questState[q.id]?.accepted);
          return (
            <div className="space-y-2.5">
              {acceptedQuests.length === 0 ? (
                <div className="rounded-lg border border-[#C9A65E]/35 bg-[#18202B] p-4 text-center space-y-1.5">
                  <ScrollText className="w-6 h-6 text-[#E8C77B] mx-auto" />
                  <p className="font-semibold text-[#F2DFB6]">No tienes misiones activas</p>
                  <p className="text-[11px] text-[#A8A49A]">
                    Las misiones no aparecen automáticamente. Habla con los NPC de los pueblos, bares o caravanas en cada mapa para aceptarlas.
                  </p>
                </div>
              ) : (
                acceptedQuests.map((q) => {
                  const st = snap.questState[q.id] ?? { accepted: true, progress: 0, claimed: false };
                  const done = st.progress >= q.target;
                  return (
                <div key={q.id} className="rounded-lg border border-[#C9A65E]/35 bg-[#18202B] p-3 space-y-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="font-bold text-[#F2DFB6]">{q.title}</div>
                      <div className="text-[11px] text-[#C8C3B8]">{q.summary}</div>
                    </div>
                    <span className="font-mono text-[11px] text-[#E8C77B] shrink-0">
                      {st.progress}/{q.target}
                    </span>
                  </div>
                  <div className="text-[10px] text-[#C8C3B8] flex flex-wrap gap-1.5 pt-0.5">
                    <span className="px-1.5 py-0.5 rounded bg-[#2A2010] border border-[#C9A65E]/40 text-[#FFE8B0]">
                      1 ítem (Nv. {q.rewardItemLevel}{q.rewardItemIsBoss ? '+' : ''})
                    </span>
                    {q.suppliesReward.map((sr) => (
                      <span
                        key={sr.id}
                        className="px-1.5 py-0.5 rounded bg-[#14293D] border border-[#4B74A6]/40 text-[#BFDBFE]"
                      >
                        {sr.qty}x {SUPPLY_MAP[sr.id]?.shortName ?? sr.id}
                      </span>
                    ))}
                  </div>
                  <div className="flex items-center justify-between text-[10px] text-[#A8A49A]">
                    <span>
                      +{q.xpReward} XP · +{q.goldReward} oro · +{q.repReward} rep.
                    </span>
                    {st.claimed ? (
                      <span className="text-[#4ADE80] font-semibold">Completada</span>
                    ) : done ? (
                      <button
                        type="button"
                        onClick={() => engine?.claimQuest(q.id)}
                        className="px-2.5 py-1 rounded bg-[#C9A65E] text-[#14100A] font-semibold cursor-pointer"
                      >
                        Reclamar
                      </button>
                    ) : (
                      <span>{WORLD_ZONES[q.zoneId].shortName}</span>
                    )}
                  </div>
                </div>
                );
              })
              )}
            </div>
          );
        })()}

        {activeTab === 'factions' && (
          <div className="space-y-2.5">
            {FACTIONS.map((f) => {
              const rep = snap.reputation[f.id] ?? 0;
              const tier = getReputationTier(rep);
              const trait = RACE_TRAITS[f.race];
              return (
                <div key={f.id} className="rounded-lg border border-[#C9A65E]/35 bg-[#18202B] p-3 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold" style={{ color: f.color }}>
                      {f.name} · {RACES[f.race].name}
                    </span>
                    <span className="font-mono text-[11px] text-[#E8C77B] shrink-0">{tier.label} · {rep}</span>
                  </div>
                  <p className="text-[11px] text-[#F2DFB6]">Identidad: {f.identity}</p>
                  <p className="text-[10px] text-[#C8C3B8]">{f.capitalSummary}</p>
                  <div className="rounded bg-[#111722] border border-[#FFFFFF]/10 p-2 space-y-1 text-[10px]">
                    <div className="text-[#86EFAC]">
                      <strong>Pasiva:</strong> {trait.passiveName} — {trait.passiveDesc}
                    </div>
                    <div className="text-[#7DC4FF]">
                      <strong>Activa [R] ({trait.activeSkill.cooldown}s):</strong> {trait.activeSkill.name} — {trait.activeSkill.desc}
                    </div>
                  </div>
                  <div className="h-1.5 rounded bg-black/40 overflow-hidden">
                    <div
                      className="h-full"
                      style={{ width: `${Math.min(100, (rep / tier.next) * 100)}%`, backgroundColor: f.color }}
                    />
                  </div>
                  <p className="text-[10px] text-[#9CA3AF]">Título de reputación: {f.titleReward}</p>
                </div>
              );
            })}
            <div className="rounded-lg border border-[#60A5FA]/35 bg-[#102033] p-2.5 text-[10px] text-[#BFDBFE] space-y-1">
              <div className="font-semibold text-[#E8C77B]">Reglas raciales y facciones</div>
              <p>Las zonas seguras impiden el combate entre jugadores. Las pasivas son equilibradas y ninguna habilidad racial reemplaza las de clase.</p>
              <p>Las alianzas entre razas siguen siendo posibles y la rivalidad se desarrolla en eventos y zonas PvP habilitadas.</p>
            </div>
          </div>
        )}

        {activeTab === 'achievements' && (
          <div className="space-y-2">
            {ACHIEVEMENTS.map((a) => {
              const cur =
                a.id === 'ach_kills_5' || a.id === 'ach_kills_20'
                  ? snap.defeatedCount
                  : a.id === 'ach_zones_5' || a.id === 'ach_zones_10' || a.id === 'ach_zones_16'
                  ? snap.discoveredZones.length
                  : a.id === 'ach_items_12'
                  ? ownedTotal
                  : a.id === 'ach_rep_250'
                  ? maxRep
                  : snap.openedChests.length > 0
                  ? 1
                  : 0;
              const unlocked = cur >= a.target;
              return (
                <div
                  key={a.id}
                  className={`rounded-lg border p-2.5 ${
                    unlocked ? 'border-[#E8C77B] bg-[#261E14]' : 'border-[#FFFFFF]/10 bg-[#18202B]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-[#F2DFB6]">{a.title}</span>
                    <span className="font-mono text-[10px] text-[#E8C77B]">
                      {Math.min(cur, a.target)}/{a.target} · {a.points} pts
                    </span>
                  </div>
                  <p className="text-[11px] text-[#C8C3B8] mt-0.5">
                    [{a.category}] {a.description}
                  </p>
                  <p className="text-[10px] text-[#A8A49A] mt-0.5">
                    Título: {a.titleReward} {unlocked ? '· Desbloqueado' : ''}
                  </p>
                </div>
              );
            })}
          </div>
        )}

        {activeTab === 'events' && (
          <div className="space-y-2.5">
            {EVENTS_CALENDAR.map((ev) => (
              <div key={ev.id} className="rounded-lg border border-[#C9A65E]/35 bg-[#18202B] p-3 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-[#F2DFB6]">{ev.title}</span>
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                      ev.status === 'Activo' ? 'bg-[#1D4A28] text-[#86EFAC]' : 'bg-[#2C2538] text-[#C4B5FD]'
                    }`}
                  >
                    {ev.status}
                  </span>
                </div>
                <p className="text-[11px] text-[#C8C3B8]">{ev.description}</p>
                <div className="flex items-center justify-between text-[10px] text-[#E8C77B] font-mono pt-1">
                  <span>{WORLD_ZONES[ev.zoneId].shortName} · {ev.levelRange}</span>
                  <span>{ev.duration}</span>
                </div>
                <p className="text-[10px] text-[#9CA3AF]">Recompensa: {ev.reward}</p>
              </div>
            ))}
          </div>
        )}

        {activeTab === 'roadmap' && (
          <div className="space-y-2.5">
            <div className="rounded-lg border border-[#60A5FA]/40 bg-[#112238] p-3 text-[11px] text-[#BFDBFE]">
              Este prototipo ejecuta localmente todos los sistemas de un jugador: estilo visual N64 / Zelda OoT, cámara isométrica fija, red de 10 zonas y 4 capitales raciales estilo Albion, posadas/bares/caravanas con NPC de misiones en cada mapa, bolsitas de botín 3D, multi-héroe, división de clase Nv. 30, 100 ítems, misiones, facciones, logros, eventos y autoguardado en navegador.
            </div>
            <h4 className="text-[11px] uppercase tracking-wider text-[#E8C77B] font-semibold">
              Sistemas pendientes (futuro multijugador)
            </h4>
            {PENDING_MULTIPLAYER_ROADMAP.map((item) => (
              <div key={item.area} className="rounded-lg border border-[#FFFFFF]/10 bg-[#18202B] p-2.5">
                <div className="font-semibold text-[#F2DFB6]">{item.area}</div>
                <p className="text-[11px] text-[#B8B4AA] mt-0.5">{item.detail}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

interface NpcModalProps {
  npc: ZoneNpcDef;
  snap: AsteriaSnapshot;
  engine: AsteriaEngine | null;
  onClose: () => void;
}

export function NpcModal({ npc, snap, engine, onClose }: NpcModalProps) {
  const Icon =
    npc.role === 'blacksmith'
      ? Hammer
      : npc.role === 'merchant'
      ? ShoppingBag
      : npc.role === 'storage'
      ? Package
      : npc.role === 'trainer'
      ? Shield
      : npc.role === 'board'
      ? Sparkles
      : ScrollText;

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-[#090C10]/80"
      role="dialog"
      aria-modal="true"
      aria-label={npc.name}
    >
      <div className="w-full max-w-[460px] max-h-[85vh] flex flex-col bg-[#161B24] border-2 border-[#C9A65E] rounded-xl shadow-[0_24px_64px_rgba(0,0,0,0.8)] overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3 bg-[#221A12] border-b border-[#C9A65E]/40">
          <div className="flex items-center gap-2.5">
            <Icon className="w-5 h-5 text-[#E8C77B]" />
            <div>
              <h3 className="text-sm font-bold text-[#F2DFB6]" style={{ fontFamily: 'var(--font-display)' }}>
                {npc.name}
              </h3>
              <p className="text-[11px] text-[#C9A65E]">{npc.title} · {snap.gold} oro</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="h-8 w-8 rounded-lg bg-[#12171F] border border-[#C9A65E]/35 text-[#C8C3B8] hover:text-white flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 overflow-y-auto asteria-scroll space-y-3 text-xs">
          <p className="text-[#E6DEC8] italic">“{npc.greeting}”</p>

          {npc.role === 'blacksmith' && (
            <div className="space-y-3">
              <div className="rounded-lg bg-[#1E2530] border border-[#C9A65E]/30 p-3">
                <p className="text-[#C8C3B8]">
                  Durabilidad mínima actual: <span className="font-mono text-[#E8C77B]">{snap.minDurabilityPct}%</span>
                </p>
                <p className="text-[11px] text-[#9CA3AF] mt-1">
                  Las piezas rotas dejan de otorgar estadísticas hasta repararlas. Nunca pierdes equipo de forma permanente al caer.
                </p>
              </div>
              <button
                type="button"
                onClick={() => engine?.repairAllItems()}
                className="w-full py-2.5 rounded-lg bg-[#C9A65E] hover:bg-[#DFBC72] text-[#14100A] font-bold flex items-center justify-center gap-2 cursor-pointer"
              >
                <Wrench className="w-4 h-4" /> Reparar todo el equipo
              </button>
            </div>
          )}

          {npc.role === 'merchant' && (
            <div className="space-y-3">
              <h4 className="text-[11px] uppercase tracking-wider text-[#E8C77B] font-semibold">Comprar pertrechos</h4>
              <div className="space-y-1.5">
                {MERCHANT_STOCK_IDS.map((id) => {
                  const def = ITEM_MAP[id];
                  if (!def) return null;
                  const rar = RARITY_META[def.rarity];
                  return (
                    <div key={id} className="flex items-center justify-between gap-2 p-2 rounded-lg bg-[#1E2530] border border-[#FFFFFF]/10">
                      <div>
                        <div className="font-semibold" style={{ color: rar.color }}>{def.name}</div>
                        <div className="text-[10px] text-[#A8A49A]">{SLOT_LABELS_10[def.slot]} · Nv. {def.levelReq}</div>
                      </div>
                      <button
                        type="button"
                        onClick={() => engine?.buyItem(id)}
                        className="px-2.5 py-1 rounded bg-[#C9A65E] text-[#14100A] font-semibold cursor-pointer"
                      >
                        {def.value} oro
                      </button>
                    </div>
                  );
                })}
              </div>
              <h4 className="text-[11px] uppercase tracking-wider text-[#E8C77B] font-semibold pt-2 border-t border-[#C9A65E]/20">
                Comprar insumos
              </h4>
              <div className="space-y-1.5">
                {SUPPLY_CATALOG.map((sup) => (
                  <div key={sup.id} className="flex items-center justify-between gap-2 p-2 rounded-lg bg-[#1E2530] border border-[#FFFFFF]/10">
                    <div className="flex items-center gap-2 min-w-0">
                      <PotionIconSvg id={sup.id} className="w-6 h-6 shrink-0" />
                      <div className="min-w-0">
                        <div className="font-semibold text-[#F2DFB6] truncate">
                          {sup.name} <span className="font-mono text-[10px] text-[#7DC4FF]">(x{snap.supplies[sup.id] ?? 0})</span>
                        </div>
                        <div className="text-[10px] text-[#A8A49A]">{sup.effectLabel}</div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => engine?.buySupply(sup.id)}
                      className="px-2.5 py-1 rounded bg-[#C9A65E] text-[#14100A] font-semibold cursor-pointer"
                    >
                      {sup.price} oro
                    </button>
                  </div>
                ))}
              </div>
              {snap.inventory.length > 0 && (
                <>
                  <h4 className="text-[11px] uppercase tracking-wider text-[#E8C77B] font-semibold pt-2 border-t border-[#C9A65E]/20">
                    Vender de tu mochila
                  </h4>
                  <div className="space-y-1.5">
                    {snap.inventory.slice(0, 6).map((it) => {
                      const def = ITEM_MAP[it.itemId];
                      if (!def) return null;
                      return (
                        <div key={it.uid} className="flex items-center justify-between gap-2 p-2 rounded bg-[#18202B]">
                          <span className="truncate text-[#E6DEC8]">{def.name}</span>
                          <button
                            type="button"
                            onClick={() => engine?.sellItem(it.uid)}
                            className="px-2 py-1 rounded bg-[#3B2616] border border-[#C9A65E]/40 text-[#F2DFB6] cursor-pointer"
                          >
                            +{Math.max(4, Math.round(def.value * 0.45))} oro
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </>
              )}
            </div>
          )}

          {npc.role === 'storage' && (
            <div className="space-y-3">
              <h4 className="text-[11px] uppercase tracking-wider text-[#E8C77B] font-semibold">
                Almacén Real ({snap.storage.length})
              </h4>
              {snap.storage.length === 0 ? (
                <p className="text-[#9CA3AF]">Tu baúl está vacío.</p>
              ) : (
                snap.storage.map((it) => {
                  const def = ITEM_MAP[it.itemId];
                  return (
                    <div key={it.uid} className="flex items-center justify-between p-2 rounded bg-[#1E2530]">
                      <span className="text-[#F2DFB6]">{def?.name ?? it.itemId}</span>
                      <button
                        type="button"
                        onClick={() => engine?.withdrawFromStorage(it.uid)}
                        className="px-2 py-1 rounded bg-[#C9A65E] text-[#14100A] font-semibold cursor-pointer"
                      >
                        Retirar
                      </button>
                    </div>
                  );
                })
              )}
              {snap.inventory.length > 0 && (
                <>
                  <h4 className="text-[11px] uppercase tracking-wider text-[#E8C77B] font-semibold pt-2 border-t border-[#C9A65E]/20">
                    Depositar desde mochila
                  </h4>
                  {snap.inventory.slice(0, 6).map((it) => {
                    const def = ITEM_MAP[it.itemId];
                    return (
                      <div key={it.uid} className="flex items-center justify-between p-2 rounded bg-[#18202B]">
                        <span className="text-[#C8C3B8]">{def?.name ?? it.itemId}</span>
                        <button
                          type="button"
                          onClick={() => engine?.depositToStorage(it.uid)}
                          className="px-2 py-1 rounded bg-[#2A3342] text-[#F2DFB6] cursor-pointer"
                        >
                          Guardar
                        </button>
                      </div>
                    );
                  })}
                </>
              )}
            </div>
          )}

          {npc.role === 'trainer' && (
            <div className="space-y-3">
              <div className="rounded-lg bg-[#1E2530] border border-[#C9A65E]/30 p-3 text-[#C8C3B8]">
                Clase actual: <span className="text-[#F2DFB6] font-semibold">{snap.cls}</span> · Nivel:{' '}
                <span className="font-mono text-[#E8C77B]">{snap.level}</span> · Puntos:{' '}
                <span className="font-mono text-[#E8C77B]">{snap.skillPoints}</span>.
              </div>
              {snap.level >= 30 && !snap.specialized && (
                <div className="rounded-lg border border-[#F5D680] bg-[#2C200E] p-2.5 text-[#FFE8A6]">
                  ¡Has alcanzado Nv. 30! Ya puedes dividir tu clase en una especialización definitiva desde el botón de evolución.
                </div>
              )}
              <button
                type="button"
                disabled={snap.lockedBranch !== null}
                onClick={() => {
                  engine?.respecBranches();
                  onClose();
                }}
                className="w-full py-2.5 rounded-lg bg-[#C9A65E] disabled:bg-[#3A404A] disabled:text-[#9CA3AF] hover:bg-[#DFBC72] text-[#14100A] font-bold cursor-pointer"
              >
                {snap.lockedBranch !== null
                  ? 'Rama de talentos bloqueada permanentemente'
                  : 'Reiniciar rama de habilidades'}
              </button>
            </div>
          )}

          {(npc.role === 'quests' || npc.role === 'board') && (
            <div className="space-y-2">
              {npc.role === 'board' && (
                <div className="rounded-lg border border-[#F59E0B]/40 bg-[#2C200E] p-2.5 text-[#FDE68A]">
                  Rumores de élites errantes: <strong>Capitán Garra Negra</strong> (Tierras Fronterizas) y{' '}
                  <strong>Señor de la Tormenta</strong> (Desierto de Drakhar).
                </div>
              )}
              {STARTER_QUESTS.filter((q) =>
                !npc.zoneQuestFilter ? true : q.zoneId === npc.zoneQuestFilter
              ).map((q) => {
                const st = snap.questState[q.id] ?? { accepted: false, progress: 0, claimed: false };
                const done = st.accepted && st.progress >= q.target;
                return (
                  <div key={q.id} className="rounded-lg bg-[#1E2530] border border-[#FFFFFF]/10 p-2.5 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="font-bold text-[#F2DFB6]">{q.title}</div>
                        <div className="text-[10px] text-[#B8B4AA]">
                          {q.summary} · <span className="text-[#E8C77B]">{q.giverLabel}</span>
                        </div>
                      </div>
                      {st.claimed ? (
                        <span className="text-[#4ADE80] text-[10px] font-semibold shrink-0">Lista</span>
                      ) : !st.accepted ? (
                        <button
                          type="button"
                          onClick={() => engine?.acceptQuest(q.id)}
                          className="px-2.5 py-1 rounded bg-[#2563EB] hover:bg-[#3B82F6] text-white font-semibold cursor-pointer shrink-0"
                        >
                          Aceptar misión
                        </button>
                      ) : done ? (
                        <button
                          type="button"
                          onClick={() => engine?.claimQuest(q.id)}
                          className="px-2.5 py-1 rounded bg-[#C9A65E] text-[#14100A] font-semibold cursor-pointer shrink-0"
                        >
                          Cobrar
                        </button>
                      ) : (
                        <span className="font-mono text-[#E8C77B] shrink-0">{st.progress}/{q.target}</span>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-1 text-[9px]">
                      <span className="px-1.5 py-0.5 rounded bg-[#2A2010] text-[#FFE8B0] border border-[#C9A65E]/35">
                        1 ítem Nv.{q.rewardItemLevel}
                      </span>
                      {q.suppliesReward.map((sr) => (
                        <span key={sr.id} className="px-1.5 py-0.5 rounded bg-[#14293D] text-[#BFDBFE] border border-[#4B74A6]/35">
                          {sr.qty}x {SUPPLY_MAP[sr.id]?.shortName ?? sr.id}
                        </span>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
