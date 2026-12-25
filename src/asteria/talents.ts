import { BaseClassId, ClassId, RaceId, SkillDef } from './data';
import { SkillIconKey } from '../components/SkillIcons';

export interface RaceTraitDef {
  race: RaceId;
  identity: string;
  passiveName: string;
  passiveDesc: string;
  xpBonusPct: number;
  strBonusPct: number;
  intBonusPct: number;
  agiBonusPct: number;
  vitBonusPct: number;
  defBonusPct: number;
  critBonusPct: number;
  ccResistPct: number;
  physResistPct: number;
  manaRegenPct: number;
  debuffResistPct: number;
  activeSkill: {
    name: string;
    icon: SkillIconKey;
    cooldown: number;
    cost: number;
    kind: 'determination' | 'veil_step' | 'ancestral_fury' | 'stone_bastion';
    desc: string;
  };
}

export const RACE_TRAITS: Record<RaceId, RaceTraitDef> = {
  human: {
    race: 'human',
    identity: 'Disciplina, liderazgo, adaptabilidad y protección.',
    passiveName: 'Voluntad humana',
    passiveDesc: 'Mejora ligeramente la resistencia a efectos de control (+15% res. control, +3% stats base).',
    xpBonusPct: 5,
    strBonusPct: 3,
    intBonusPct: 3,
    agiBonusPct: 3,
    vitBonusPct: 3,
    defBonusPct: 3,
    critBonusPct: 1,
    ccResistPct: 15,
    physResistPct: 0,
    manaRegenPct: 0,
    debuffResistPct: 0,
    activeSkill: {
      name: 'Determinación',
      icon: 'holy',
      cooldown: 26,
      cost: 0,
      kind: 'determination',
      desc: 'Aumenta temporalmente la resistencia y concede breve protección contra interrupciones (5 s).',
    },
  },
  orc: {
    race: 'orc',
    identity: 'Fuerza, resistencia y dominio del combate.',
    passiveName: 'Sangre de guerra',
    passiveDesc: 'Aumenta ligeramente la resistencia física (+8% res. física, +5% fuerza).',
    xpBonusPct: 0,
    strBonusPct: 5,
    intBonusPct: 0,
    agiBonusPct: 0,
    vitBonusPct: 4,
    defBonusPct: 4,
    critBonusPct: 2,
    ccResistPct: 0,
    physResistPct: 8,
    manaRegenPct: 0,
    debuffResistPct: 0,
    activeSkill: {
      name: 'Furia ancestral',
      icon: 'roar',
      cooldown: 28,
      cost: 0,
      kind: 'ancestral_fury',
      desc: 'Aumenta temporalmente el daño (+18%) y reduce efectos de ralentización (7 s).',
    },
  },
  elf: {
    race: 'elf',
    identity: 'Magia, precisión, naturaleza y percepción.',
    passiveName: 'Afinidad natural',
    passiveDesc: 'Mejora ligeramente la regeneración de recursos mágicos (+25% regen. maná, +4% crítico).',
    xpBonusPct: 0,
    strBonusPct: 0,
    intBonusPct: 4,
    agiBonusPct: 4,
    vitBonusPct: 0,
    defBonusPct: 0,
    critBonusPct: 4,
    ccResistPct: 0,
    physResistPct: 0,
    manaRegenPct: 25,
    debuffResistPct: 0,
    activeSkill: {
      name: 'Paso del velo',
      icon: 'wind',
      cooldown: 22,
      cost: 0,
      kind: 'veil_step',
      desc: 'Desplazamiento corto (5.5 m) que evita ataques brevemente y permite reposicionarse.',
    },
  },
  dwarf: {
    race: 'dwarf',
    identity: 'Resistencia, ingeniería, fabricación y defensa.',
    passiveName: 'Constitución pétrea',
    passiveDesc: 'Mejora la resistencia a efectos de debilitamiento (+18% res. debilitamiento, +6% def.).',
    xpBonusPct: 0,
    strBonusPct: 2,
    intBonusPct: 0,
    agiBonusPct: 0,
    vitBonusPct: 5,
    defBonusPct: 6,
    critBonusPct: 0,
    ccResistPct: 0,
    physResistPct: 4,
    manaRegenPct: 0,
    debuffResistPct: 18,
    activeSkill: {
      name: 'Bastión de piedra',
      icon: 'stone',
      cooldown: 30,
      cost: 0,
      kind: 'stone_bastion',
      desc: 'Reduce temporalmente un 35% el daño recibido durante 6 s.',
    },
  },
};

export interface RichSkillDef extends SkillDef {
  icon: SkillIconKey;
  anim: 'slash' | 'whirl' | 'slam' | 'leap' | 'dash' | 'shoot' | 'cast_nova' | 'cast_beam' | 'heal_aura' | 'shield_wall' | 'roar';
  powerMult: number;
  range: number;
  manaCost: number;
  levelReq: number;
  desc: string;
}

// 6 habilidades iniciales equilibradas para las 4 clases primarias (Nv. 1–30)
export const BASE_CLASS_SKILLS_6: Record<BaseClassId, RichSkillDef[]> = {
  guerrero: [
    { name: 'Tajo Firme', type: 'd', cooldown: 3.5, damage: 42, icon: 'slash', anim: 'slash', powerMult: 1.35, range: 3.4, manaCost: 14, levelReq: 1, desc: 'Corte equilibrado de acero.' },
    { name: 'Escudo de Hierro', type: 's', cooldown: 10, damage: 0, icon: 'shield', anim: 'shield_wall', powerMult: 1.0, range: 0, manaCost: 18, levelReq: 1, desc: 'Reduce daño recibido durante 6 s.' },
    { name: 'Golpe Sísmico', type: 'c', cooldown: 8, damage: 52, icon: 'slam', anim: 'slam', powerMult: 1.65, range: 4.0, manaCost: 22, levelReq: 4, desc: 'Impacto pesado que aturde.' },
    { name: 'Torbellino', type: 'd', cooldown: 9, damage: 64, icon: 'whirl', anim: 'whirl', powerMult: 2.0, range: 4.5, manaCost: 28, levelReq: 8, desc: 'Giro continuo estilo Blademaster.' },
    { name: 'Salto Heroico', type: 'm', cooldown: 11, damage: 44, icon: 'leap', anim: 'leap', powerMult: 1.4, range: 5.5, manaCost: 20, levelReq: 14, desc: 'Embiste veloz hacia adelante.' },
    { name: 'Grito de Acero', type: 'b', cooldown: 20, damage: 0, icon: 'roar', anim: 'roar', powerMult: 2.2, range: 0, manaCost: 34, levelReq: 20, desc: 'Aumenta velocidad de ataque y fuerza.' },
  ],
  picaro: [
    { name: 'Puñalada Doble', type: 'd', cooldown: 3.2, damage: 45, icon: 'dagger', anim: 'slash', powerMult: 1.4, range: 3.3, manaCost: 12, levelReq: 1, desc: 'Doble golpe rápido.' },
    { name: 'Paso Sombrío', type: 'm', cooldown: 7.5, damage: 36, icon: 'shadow', anim: 'dash', powerMult: 1.15, range: 5.5, manaCost: 16, levelReq: 1, desc: 'Deslizamiento veloz entre sombras.' },
    { name: 'Hoja Venenosa', type: 'o', cooldown: 8.5, damage: 56, icon: 'poison', anim: 'slash', powerMult: 1.75, range: 3.8, manaCost: 20, levelReq: 4, desc: 'Aplica veneno continuo por 4 s.' },
    { name: 'Disparo Certero', type: 'd', cooldown: 7, damage: 59, icon: 'bow', anim: 'shoot', powerMult: 1.85, range: 8.0, manaCost: 22, levelReq: 8, desc: 'Flecha precisa de largo alcance.' },
    { name: 'Evasión Táctica', type: 's', cooldown: 12, damage: 0, icon: 'wind', anim: 'shield_wall', powerMult: 1.0, range: 0, manaCost: 20, levelReq: 14, desc: 'Refuerza tu defensa y reflejos.' },
    { name: 'Danza Letal', type: 'd', cooldown: 18, damage: 78, icon: 'whirl', anim: 'whirl', powerMult: 2.45, range: 4.5, manaCost: 32, levelReq: 20, desc: 'Tormenta de cortes rápidos.' },
  ],
  mago: [
    { name: 'Descarga Ígnea', type: 'd', cooldown: 3.6, damage: 46, icon: 'fire', anim: 'shoot', powerMult: 1.45, range: 8.2, manaCost: 16, levelReq: 1, desc: 'Proyectil de fuego puro.' },
    { name: 'Lanza de Hielo', type: 'c', cooldown: 7, damage: 50, icon: 'ice', anim: 'shoot', powerMult: 1.55, range: 8.0, manaCost: 20, levelReq: 1, desc: 'Congela y daña al objetivo.' },
    { name: 'Barrera Arcana', type: 's', cooldown: 12, damage: 0, icon: 'arcane', anim: 'shield_wall', powerMult: 1.0, range: 0, manaCost: 22, levelReq: 4, desc: 'Escudo mágico protector.' },
    { name: 'Nova Elemental', type: 'd', cooldown: 9.5, damage: 62, icon: 'nova', anim: 'cast_nova', powerMult: 1.95, range: 6.2, manaCost: 30, levelReq: 8, desc: 'Onda expansiva de energía.' },
    { name: 'Rayo de Tormenta', type: 'd', cooldown: 11, damage: 68, icon: 'lightning', anim: 'cast_beam', powerMult: 2.15, range: 8.5, manaCost: 32, levelReq: 14, desc: 'Descarga eléctrica directa.' },
    { name: 'Meteoro Astral', type: 'd', cooldown: 20, damage: 85, icon: 'meteor', anim: 'cast_nova', powerMult: 2.65, range: 8.5, manaCost: 42, levelReq: 20, desc: 'Impacto devastador desde el cielo.' },
  ],
  sacerdote: [
    { name: 'Luz Purificadora', type: 'd', cooldown: 3.8, damage: 42, icon: 'holy', anim: 'shoot', powerMult: 1.32, range: 7.5, manaCost: 14, levelReq: 1, desc: 'Rayo sagrado equilibrado.' },
    { name: 'Sanación Menor', type: 'h', cooldown: 7.5, damage: 0, icon: 'heal', anim: 'heal_aura', powerMult: 1.5, range: 0, manaCost: 20, levelReq: 1, desc: 'Restaura salud con luz divina.' },
    { name: 'Égida de Fe', type: 's', cooldown: 11, damage: 0, icon: 'shield', anim: 'shield_wall', powerMult: 1.0, range: 0, manaCost: 22, levelReq: 4, desc: 'Bendición protectora temporal.' },
    { name: 'Juicio Radiante', type: 'c', cooldown: 8.5, damage: 54, icon: 'slam', anim: 'slam', powerMult: 1.7, range: 5.5, manaCost: 24, levelReq: 8, desc: 'Descarga divina que aturde.' },
    { name: 'Llama Sagrada', type: 'o', cooldown: 10, damage: 59, icon: 'fire', anim: 'cast_beam', powerMult: 1.85, range: 7.2, manaCost: 26, levelReq: 14, desc: 'Quema con fuego bendito por 4 s.' },
    { name: 'Pilar del Alba', type: 'h', cooldown: 19, damage: 0, icon: 'nova', anim: 'heal_aura', powerMult: 2.4, range: 0, manaCost: 36, levelReq: 20, desc: 'Gran curación y aura luminosa.' },
  ],
};

export function pickIconForSkill(sk: SkillDef, idx: number): SkillIconKey {
  const n = sk.name.toLowerCase();
  if (n.includes('fuego') || n.includes('pirom') || n.includes('ígne') || n.includes('llama') || n.includes('ceniza')) return 'fire';
  if (n.includes('hielo') || n.includes('escarch') || n.includes('glaci') || n.includes('frost')) return 'ice';
  if (n.includes('rayo') || n.includes('torment') || n.includes('relámp')) return 'lightning';
  if (n.includes('meteor') || n.includes('astral') || n.includes('vacío')) return 'meteor';
  if (n.includes('venen') || n.includes('plaga') || n.includes('tóxic')) return 'poison';
  if (n.includes('sombr') || n.includes('noche') || n.includes('eclipse')) return 'shadow';
  if (n.includes('flech') || n.includes('arco') || n.includes('dispar') || n.includes('tiro')) return 'bow';
  if (n.includes('torbell') || n.includes('giro') || n.includes('danza')) return 'whirl';
  if (n.includes('salto') || n.includes('embest')) return 'leap';
  if (n.includes('paso') || n.includes('dash') || n.includes('brisa')) return 'dash';
  if (n.includes('escudo') || n.includes('égida') || n.includes('barrera') || n.includes('muro')) return 'shield';
  if (n.includes('cura') || n.includes('sana') || n.includes('pilar')) return 'heal';
  if (n.includes('luz') || n.includes('sagra') || n.includes('alba') || n.includes('sol')) return 'holy';
  if (n.includes('grito') || n.includes('ira') || n.includes('furia')) return 'roar';
  if (n.includes('daga') || n.includes('puñal')) return 'dagger';
  if (n.includes('nova') || n.includes('onda')) return 'nova';
  if (n.includes('martill') || n.includes('golpe') || n.includes('sísm')) return 'slam';
  if (n.includes('arcan') || n.includes('runa')) return 'arcane';
  const fallback: SkillIconKey[] = ['slash', 'shield', 'slam', 'whirl', 'fire', 'holy'];
  return fallback[idx % fallback.length];
}

export function buildBalancedSkills6(
  baseClass: BaseClassId,
  specialized: boolean,
  derivedSkills: SkillDef[]
): RichSkillDef[] {
  const base6 = BASE_CLASS_SKILLS_6[baseClass];
  if (!specialized) return base6;
  // Al especializarse en Nv. 30, mantiene una barra equilibrada de 6 habilidades combinando las de la clase derivada
  return base6.map((b, idx) => {
    const ov = derivedSkills[idx];
    if (!ov) return b;
    return {
      name: ov.name,
      type: ov.type,
      cooldown: Math.max(3.0, Math.min(24, ov.cooldown)),
      damage: ov.damage ?? Math.round(b.powerMult * 36),
      icon: pickIconForSkill(ov, idx),
      anim: b.anim,
      powerMult: b.powerMult * 1.12, // Mejora equilibrada al especializarse
      range: b.range,
      manaCost: Math.max(12, b.manaCost),
      levelReq: b.levelReq,
      desc: b.desc,
    };
  });
}

// ===== ÁRBOL DE TALENTOS DE 3 RAMAS BLOQUEABLES (SOLO TRAS ELEGIR CLASE DERIVADA EN NV. 30) =====
export interface TalentNodeDef {
  id: string;
  tier: 1 | 2 | 3;
  name: string;
  maxRank: number;
  desc: string;
  dmgPctPerRank?: number;
  hpPctPerRank?: number;
  defPctPerRank?: number;
  critPerRank?: number;
  cdrPctPerRank?: number;
  healPctPerRank?: number;
  aspdPerRank?: number;
}

export interface TalentBranchDef {
  index: 0 | 1 | 2;
  name: string;
  roleLabel: string;
  accent: string;
  desc: string;
  nodes: TalentNodeDef[];
}

export function getTalentTreeForClass(cls: ClassId): TalentBranchDef[] {
  return [
    {
      index: 0,
      name: `${cls} · Bastión`,
      roleLabel: 'Defensa y Supervivencia',
      accent: '#60A5FA',
      desc: 'Maximiza vitalidad, defensa y resistencia para sostener combates prolongados.',
      nodes: [
        { id: 'b0_t1', tier: 1, name: 'Coraza de Hierro', maxRank: 3, desc: '+6% defensa y +4% vida por rango.', defPctPerRank: 6, hpPctPerRank: 4 },
        { id: 'b0_t2', tier: 2, name: 'Vigor Inquebrantable', maxRank: 2, desc: '+8% vida máxima y +6% curación.', hpPctPerRank: 8, healPctPerRank: 6 },
        { id: 'b0_t3', tier: 3, name: 'Égida Maestra', maxRank: 1, desc: '+15% defensa, +12% vida y -10% enfriamientos.', defPctPerRank: 15, hpPctPerRank: 12, cdrPctPerRank: 10 },
      ],
    },
    {
      index: 1,
      name: `${cls} · Ejecución`,
      roleLabel: 'Daño y Críticos',
      accent: '#F87171',
      desc: 'Potencia el daño directo, la probabilidad crítica y la velocidad de ataque.',
      nodes: [
        { id: 'b1_t1', tier: 1, name: 'Filo Preciso', maxRank: 3, desc: '+6% daño total y +3% crítico por rango.', dmgPctPerRank: 6, critPerRank: 3 },
        { id: 'b1_t2', tier: 2, name: 'Frenesí de Combate', maxRank: 2, desc: '+8% vel. ataque y +5% crítico.', aspdPerRank: 8, critPerRank: 5 },
        { id: 'b1_t3', tier: 3, name: 'Golpe Legendario', maxRank: 1, desc: '+20% daño total y +8% crítico.', dmgPctPerRank: 20, critPerRank: 8 },
      ],
    },
    {
      index: 2,
      name: `${cls} · Maestría`,
      roleLabel: 'Apoyo, Control y Ritmo',
      accent: '#4ADE80',
      desc: 'Enfriamientos rápidos, curación mejorada y control fluido en combate.',
      nodes: [
        { id: 'b2_t1', tier: 1, name: 'Cadencia Fluida', maxRank: 3, desc: '-5% enfriamientos y +5% curación por rango.', cdrPctPerRank: 5, healPctPerRank: 5 },
        { id: 'b2_t2', tier: 2, name: 'Sabiduría Táctica', maxRank: 2, desc: '+6% daño y +8% curación por rango.', dmgPctPerRank: 6, healPctPerRank: 8 },
        { id: 'b2_t3', tier: 3, name: 'Maestro del Equilibrio', maxRank: 1, desc: '-14% enfriamientos, +12% daño y +12% defensa.', cdrPctPerRank: 14, dmgPctPerRank: 12, defPctPerRank: 12 },
      ],
    },
  ];
}

export interface TalentTotals {
  dmgPct: number;
  hpPct: number;
  defPct: number;
  crit: number;
  cdrPct: number;
  healPct: number;
  aspd: number;
}

export function computeTalentBonuses(
  cls: ClassId,
  lockedBranch: number | null,
  ranks: Record<string, number>
): TalentTotals {
  const totals: TalentTotals = { dmgPct: 0, hpPct: 0, defPct: 0, crit: 0, cdrPct: 0, healPct: 0, aspd: 0 };
  if (lockedBranch === null) return totals;
  const branch = getTalentTreeForClass(cls)[lockedBranch];
  if (!branch) return totals;
  for (const node of branch.nodes) {
    const r = Math.max(0, Math.min(node.maxRank, ranks[node.id] ?? 0));
    if (r <= 0) continue;
    totals.dmgPct += (node.dmgPctPerRank ?? 0) * r;
    totals.hpPct += (node.hpPctPerRank ?? 0) * r;
    totals.defPct += (node.defPctPerRank ?? 0) * r;
    totals.crit += (node.critPerRank ?? 0) * r;
    totals.cdrPct += (node.cdrPctPerRank ?? 0) * r;
    totals.healPct += (node.healPctPerRank ?? 0) * r;
    totals.aspd += (node.aspdPerRank ?? 0) * r;
  }
  return totals;
}
