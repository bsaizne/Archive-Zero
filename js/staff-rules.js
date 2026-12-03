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
