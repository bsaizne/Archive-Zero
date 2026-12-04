/* ARCHIVE ZERO — D-class handling rules (M9).
   D-class personnel are death-row inmates: they stay in their cell, only leave under escort and are
   locked down during a lockdown. The numbers follow the SCP documents — two guards for ordinary
   tasks, at least three staff for special tasks. */

export const DCLASS_KIND = 'dclass';
export const DCLASS_ESCORT_NORMAL = 2;
export const DCLASS_ESCORT_SPECIAL = 3;
export const DCLASS_CELL_RECOVERY = { hpPerSec: 1.2, sanPerSec: 1.6 };

export function isDclass(member) {
  return Boolean(member) && member.kind === DCLASS_KIND;
}

export function escortNeedFor(task) {
  return task === 'special' ? DCLASS_ESCORT_SPECIAL : DCLASS_ESCORT_NORMAL;
}

/* Escorts must be able to guard: agents and MTF only, alive, and not already busy with a task. */
export function isEscortEligible(member) {
  return Boolean(member)
    && (member.kind === 'agent' || member.kind === 'mtf')
    && member.state !== 'dead' && member.state !== 'evacuated'
    && !member.escortTargetId && !member.targetRaiderId && !member.targetBreachId
    && !member.targetCellId && !member.targetBedId && !member.targetJobId;
}

/* Nearest eligible guards first; ties keep their original order. */
export function pickEscorts(staff, count, from = null) {
  const eligible = (Array.isArray(staff) ? staff : []).filter(isEscortEligible);
  const distance = (member) => (from ? Math.hypot(member.x - from.x, member.y - from.y) : 0);
  return eligible
    .map((member, order) => ({ member, order, d: distance(member) }))
    .sort((a, b) => (a.d - b.d) || (a.order - b.order))
    .slice(0, Math.max(0, count))
    .map((entry) => entry.member);
}

export function nextFreeCellIndex(cells, staff) {
  const taken = new Set((Array.isArray(staff) ? staff : []).filter(isDclass).map((member) => member.cellIndex));
  const list = Array.isArray(cells) ? cells : [];
  for (let index = 0; index < list.length; index += 1) {
    if (!taken.has(index)) return index;
  }
  return -1;
}
