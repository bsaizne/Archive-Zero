export const STAFF_BASE_HP = {
  dclass: 70,
  engineer: 80,
  agent: 110,
  mtf: 170,
};

export function ensureStaffVitals(staff) {
  if (!staff || typeof staff !== 'object') return staff;
  const baseHp = STAFF_BASE_HP[staff.kind] || 100;
  const maxHp = Number.isFinite(Number(staff.maxHp)) && Number(staff.maxHp) > 0 ? Number(staff.maxHp) : baseHp;
  const hp = Number.isFinite(Number(staff.hp)) ? Math.max(0, Math.min(maxHp, Number(staff.hp))) : maxHp;
  return Object.assign({}, staff, { hp, maxHp });
}

export function computeStaffMorale(staff) {
  const s = ensureStaffVitals(staff);
  const hpPct = s.maxHp > 0 ? s.hp / s.maxHp : 1;
  const maxSan = Math.max(1, Number(s.maxSan || 100));
  const sanPct = Math.max(0, Math.min(1, Number(s.san ?? maxSan) / maxSan));
  const ratio = Math.min(hpPct, sanPct);
  if (ratio >= 0.65) return { level: 'steady', label: '镇定', dpsMult: 1.0 };
  if (ratio >= 0.40) return { level: 'tense', label: '紧张', dpsMult: 0.95 };
  if (ratio >= 0.20) return { level: 'shaken', label: '动摇', dpsMult: 0.80 };
  return { level: 'breaking', label: '濒溃', dpsMult: 0.65 };
}

export function applyStaffPhysicalDamage(staff, amount, options) {
  const context = options || {};
  const next = ensureStaffVitals(staff);
  const raw = Math.max(0, Number(amount || 0));
  const egoMult = next.equippedEgo ? 0.55 : 1.0;
  const damage = raw * egoMult;
  next.hp = Math.max(0, Number(next.hp || 0) - damage);
  if (next.hp > 0 || next.state === 'dead') return { staff: next, outcome: 'active', damage };

  const dies = next.kind === 'dclass' ||
    (context.combat && context.highRisk && next.kind === 'agent' && !next.equippedEgo);
  next.path = [];
  next.targetCellId = null;
  next.targetBreachId = null;
  next.targetRaiderId = null;
  next.targetBedId = null;
  next.targetJobId = null;
  next.targetRoomId = null;
  next.targetStationId = null;
  next.patrolMoving = false;
  if (dies) {
    next.state = 'dead';
    return { staff: next, outcome: 'dead', damage };
  }
  next.state = 'idle';
  return { staff: next, outcome: 'withdrawn', damage };
}

export function applyStaffSanDamage(staff, amount, options) {
  const context = options || {};
  const next = Object.assign({}, staff);
  const damage = Math.max(0, Number(amount || 0));
  next.san = Math.max(0, Number(staff.san || 0) - damage);
  if (next.san > 0 || next.state === 'dead') return { staff: next, outcome: 'active', damage: damage };

  const dies = next.kind === 'dclass' ||
    (context.combat && context.highRisk && next.kind === 'agent' && !next.equippedEgo);
  next.path = [];
  next.targetCellId = null;
  next.targetBreachId = null;
  next.targetRaiderId = null;
  next.targetBedId = null;
  next.targetJobId = null;
  next.targetRoomId = null;
  next.targetStationId = null;
  next.patrolMoving = false;
  if (dies) {
    next.state = 'dead';
    return { staff: next, outcome: 'dead', damage: damage };
  }
  next.state = 'idle';
  return { staff: next, outcome: context.combat ? 'withdrawn' : 'collapsed', damage: damage };
}
