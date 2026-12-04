/* ARCHIVE ZERO v0.20.0 — Run Difficulty Presets Registry (Phase C)
   DOM-free declarative presets. Every preset only scales numbers that already exist in
   SCP_ECONOMY / staff-rules / goi-events, so no new rule branches are introduced and the
   permanent node:test suite can verify them without a browser. */

export const DEFAULT_DIFFICULTY_ID = 'standard';

export const DIFFICULTY_PRESETS = {
  intern: {
    id: 'intern',
    order: 0,
    kicker: 'EASY',
    label: '实习主管',
    summary: '开局预算充裕、收容压力平缓，适合第一次熟悉 SITE-09 的建筑与调度循环。',
    initialFundsMult: 1.35,
    stipendMult: 1.15,
    upkeepMult: 0.85,
    pressureMult: 0.7,
    sanDrainMult: 0.8,
    raidHpMult: 0.85,
    raidExtraRoles: [],
  },
  standard: {
    id: 'standard',
    order: 1,
    kicker: 'NORMAL',
    label: '标准主管',
    summary: 'O5 议会核定的基准拨款与收容压力，推荐用于正式游玩与平衡验证。',
    initialFundsMult: 1,
    stipendMult: 1,
    upkeepMult: 1,
    pressureMult: 1,
    sanDrainMult: 1,
    raidHpMult: 1,
    raidExtraRoles: [],
  },
  hardened: {
    id: 'hardened',
    order: 2,
    kicker: 'HARD',
    label: '铁腕主管',
    summary: '拨款收紧、周期收容压迫更频繁，混沌分裂者小队获得增援与额外护甲。',
    initialFundsMult: 0.9,
    stipendMult: 0.92,
    upkeepMult: 1.12,
    pressureMult: 1.25,
    sanDrainMult: 1.15,
    raidHpMult: 1.15,
    raidExtraRoles: ['gunner'],
  },
  apocalypse: {
    id: 'apocalypse',
    order: 3,
    kicker: 'EXTREME',
    label: '末日主管',
    summary: '极限赤字开局与高压收容环境，每次入侵都伴随双重增援，仅适合熟练主管。',
    initialFundsMult: 0.75,
    stipendMult: 0.85,
    upkeepMult: 1.25,
    pressureMult: 1.5,
    sanDrainMult: 1.3,
    raidHpMult: 1.3,
    raidExtraRoles: ['gunner', 'saboteur'],
  },
};

export const DIFFICULTY_ORDER = ['intern', 'standard', 'hardened', 'apocalypse'];

function hasPreset(id) {
  return typeof id === 'string' && Object.prototype.hasOwnProperty.call(DIFFICULTY_PRESETS, id);
}

export function normalizeDifficultyId(value) {
  const id = value !== null && typeof value === 'object' ? value.id : value;
  return hasPreset(id) ? id : DEFAULT_DIFFICULTY_ID;
}

export function getDifficultyPreset(value) {
  return DIFFICULTY_PRESETS[normalizeDifficultyId(value)];
}

export function listDifficultyPresets() {
  return DIFFICULTY_ORDER.map((id) => DIFFICULTY_PRESETS[id]);
}

function scale(value, mult) {
  return Math.max(0, Math.round(Number(value || 0) * Number(mult || 1)));
}

export function applyDifficultyFunds(baseFunds, preset) {
  return scale(baseFunds, getDifficultyPreset(preset).initialFundsMult);
}

export function applyDifficultyStipend(baseStipend, preset) {
  return scale(baseStipend, getDifficultyPreset(preset).stipendMult);
}

export function applyDifficultyUpkeep(baseUpkeep, preset) {
  return scale(baseUpkeep, getDifficultyPreset(preset).upkeepMult);
}

/* Pressure stays a probability: harder presets may never turn a cycle roll into a certainty. */
export function applyDifficultyPressure(chance, preset) {
  const value = Math.max(0, Number(chance || 0)) * getDifficultyPreset(preset).pressureMult;
  return Math.min(0.97, value);
}

export function applyDifficultySanDrain(drain, preset) {
  return Math.max(0, Number(drain || 0)) * getDifficultyPreset(preset).sanDrainMult;
}

export function resolveRaidDifficulty(preset) {
  const resolved = getDifficultyPreset(preset);
  return { hpMult: resolved.raidHpMult, extraRoles: [...resolved.raidExtraRoles] };
}

export function describeDifficultyModifiers(preset) {
  const resolved = getDifficultyPreset(preset);
  const fmt = (mult) => `×${Number(mult).toFixed(2)}`;
  const parts = [
    `开局预算 ${fmt(resolved.initialFundsMult)}`,
    `津贴 ${fmt(resolved.stipendMult)}`,
    `维护 ${fmt(resolved.upkeepMult)}`,
    `收容压力 ${fmt(resolved.pressureMult)}`,
    `巡检精神损耗 ${fmt(resolved.sanDrainMult)}`,
    `入侵强度 ${fmt(resolved.raidHpMult)}`,
  ];
  if (resolved.raidExtraRoles.length > 0) parts.push(`入侵增援 +${resolved.raidExtraRoles.length}`);
  return parts.join(' · ');
}
