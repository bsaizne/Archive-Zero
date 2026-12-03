/* SITE-09 Deployment Sectors, Autonomous Staff Scheduling & Danger Thermometer.
   Pure DOM-free Prison-Architect deployment & autonomy planner. */

import { getRoomCenter, isTileInRoom, evaluateRoomStatus } from './registries/rooms-registry.js';

export const BASE_DEPLOYMENT_SECTORS = [
  { id: 'b1',              label: 'B1 观测翼',   bounds: { x1: 5,  y1: 9,  x2: 20, y2: 23 }, post: { tx: 12, ty: 11 }, kind: 'wing' },
  { id: 'b2',              label: 'B2 隔离翼',   bounds: { x1: 35, y1: 9,  x2: 50, y2: 23 }, post: { tx: 42, ty: 11 }, kind: 'wing' },
  { id: 'hub',             label: '中央整备区',  bounds: { x1: 21, y1: 9,  x2: 34, y2: 22 }, post: { tx: 27, ty: 12 }, kind: 'hub' },
  { id: 'south_airlock',   label: '南侧主气闸',  bounds: { x1: 25, y1: 23, x2: 30, y2: 30 }, post: { tx: 27, ty: 22 }, kind: 'airlock' },
  { id: 'west_airlock',    label: '西侧突袭气闸', bounds: { x1: 1,  y1: 9,  x2: 5,  y2: 13 }, post: { tx: 6,  ty: 11 }, kind: 'airlock' },
  { id: 'east_airlock',    label: '东侧突袭气闸', bounds: { x1: 50, y1: 9,  x2: 54, y2: 13 }, post: { tx: 49, ty: 11 }, kind: 'airlock' },
  { id: 'south_expansion', label: '南部扩建区',  bounds: { x1: 2,  y1: 24, x2: 53, y2: 34 }, post: { tx: 27, ty: 24 }, kind: 'wing' },
];

export function getDeploymentSectors(world) {
  const sectors = BASE_DEPLOYMENT_SECTORS.map((s) => ({ ...s }));
  const rooms = Array.isArray(world?.rooms) ? world.rooms : [];
  rooms.forEach((room) => {
    if (!['security', 'research', 'armory'].includes(room.type)) return;
    const center = getRoomCenter(room);
    sectors.push({
      id: `room:${room.id}`,
      roomId: room.id,
      roomType: room.type,
      label: `${room.id} ${room.type === 'security' ? '安保室' : room.type === 'research' ? '研究室' : '军械室'}`,
      bounds: { x1: room.x1, y1: room.y1, x2: room.x2, y2: room.y2 },
      post: { tx: Math.floor(center.x), ty: Math.floor(center.y) },
      kind: 'room',
    });
  });
  return sectors;
}

export function createInitialDeployment() {
  return {};
}

export function normalizeDeployment(raw) {
  const out = {};
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
  Object.entries(raw).forEach(([id, entry]) => {
    if (!entry || typeof entry !== 'object') return;
    const agents = Math.max(0, Math.min(8, Math.trunc(Number(entry.agents || 0))));
    const mtf = Math.max(0, Math.min(8, Math.trunc(Number(entry.mtf || 0))));
    if (agents > 0 || mtf > 0) out[id] = { agents, mtf };
  });
  return out;
}

export function adjustSectorDeployment(deployment, sectorId, role, delta) {
  const next = normalizeDeployment(deployment);
  const current = next[sectorId] || { agents: 0, mtf: 0 };
  const key = role === 'mtf' ? 'mtf' : 'agents';
  const updated = Math.max(0, Math.min(6, current[key] + Math.trunc(Number(delta || 0))));
  const entry = { ...current, [key]: updated };
  if (entry.agents === 0 && entry.mtf === 0) delete next[sectorId];
  else next[sectorId] = entry;
  return next;
}

export function isPointInSector(world, sector, x, y) {
  if (!sector) return false;
  if (sector.roomId) {
    const room = (world?.rooms || []).find((r) => r.id === sector.roomId);
    return room ? isTileInRoom(room, Math.floor(x), Math.floor(y)) : false;
  }
  const b = sector.bounds;
  return x >= b.x1 && x <= b.x2 + 1 && y >= b.y1 && y <= b.y2 + 1;
}

export function getSectorAtTile(world, tx, ty) {
  const sectors = getDeploymentSectors(world);
  // Room sectors take priority over broader base sectors
  const roomSector = sectors.find((s) => s.kind === 'room' && isPointInSector(world, s, tx + 0.5, ty + 0.5));
  if (roomSector) return roomSector;
  const airlock = sectors.find((s) => s.kind === 'airlock' && isPointInSector(world, s, tx + 0.5, ty + 0.5));
  if (airlock) return airlock;
  return sectors.find((s) => isPointInSector(world, s, tx + 0.5, ty + 0.5)) || null;
}

export function assignStaffToDeploymentSectors(world, staff, deployment) {
  const sectors = getDeploymentSectors(world);
  const norm = normalizeDeployment(deployment);
  const assignments = new Map(); // staffId -> sector

  const eligibleAgents = staff.filter((s) => s.state !== 'dead' && s.kind === 'agent');
  const eligibleMtf = staff.filter((s) => s.state !== 'dead' && s.kind === 'mtf');
  const usedStaff = new Set();

  // Priority: functional rooms (security/research/armory) -> airlocks -> wings -> hub
  const priority = { room: 0, airlock: 1, wing: 2, hub: 3 };
  const ordered = [...sectors].sort((a, b) => (priority[a.kind] ?? 9) - (priority[b.kind] ?? 9));

  const allocate = (pool, roleKey) => {
    for (const sector of ordered) {
      const want = norm[sector.id]?.[roleKey] || 0;
      if (want <= 0) continue;
      // Prefer staff already assigned to this sector, then closest free staff
      const candidates = pool
        .filter((s) => !usedStaff.has(s.id))
        .sort((a, b) => {
          const aMatch = a.deployedSectorId === sector.id ? 0 : 1;
          const bMatch = b.deployedSectorId === sector.id ? 0 : 1;
          if (aMatch !== bMatch) return aMatch - bMatch;
          const da = Math.hypot(a.x - sector.post.tx, a.y - sector.post.ty);
          const db = Math.hypot(b.x - sector.post.tx, b.y - sector.post.ty);
          return da - db;
        });
      for (let i = 0; i < Math.min(want, candidates.length); i++) {
        usedStaff.add(candidates[i].id);
        assignments.set(candidates[i].id, sector);
      }
    }
  };

  allocate(eligibleAgents, 'agents');
  allocate(eligibleMtf, 'mtf');
  return assignments;
}

export function isSecurityManned(world, staff) {
  const rooms = (world?.rooms || []).filter((r) => r.type === 'security');
  if (rooms.length === 0) return false;
  return rooms.some((room) => {
    const status = evaluateRoomStatus(world, room, staff);
    return status.operational && status.mannedCount > 0;
  });
}

export function getMannedResearchRooms(world, staff) {
  return (world?.rooms || []).filter((room) => {
    if (room.type !== 'research') return false;
    const status = evaluateRoomStatus(world, room, staff);
    return status.operational && status.mannedCount > 0;
  });
}

export function planAutonomousStaffOrder({
  staffMember,
  sector,
  world,
  allStaff = [],
  breaches = [],
  raiders = [],
  inventory = {},
  cycle = 1,
  securityManned = false,
  findAnomalyById = () => null,
  isCellCloaked = () => false,
}) {
  if (!staffMember || staffMember.state === 'dead' || staffMember.kind === 'engineer') return null;
  if (staffMember.san <= staffMember.maxSan * 0.35) return null;

  const isCombatRole = staffMember.kind === 'mtf' || staffMember.kind === 'agent';

  // 1. Armory auto-equip idle combat staff with unassigned E.G.O
  if (isCombatRole && !staffMember.equippedEgo && Array.isArray(inventory.egos) && inventory.egos.length > 0) {
    const armory = (world?.rooms || []).find((room) => room.type === 'armory' && evaluateRoomStatus(world, room, allStaff).operational);
    if (armory) {
      const rack = (world.objects || []).find((o) => o.type === 'armory_rack' && !o.damaged && isTileInRoom(armory, o.tx, o.ty));
      if (rack) return { kind: 'equip_ego', roomId: armory.id, tx: rack.tx, ty: rack.ty };
    }
  }

  // 2. Auto-intercept Raiders & Breaches (sector threat, OR site-wide if MTF / manned Security!)
  if (isCombatRole && staffMember.san > staffMember.maxSan * 0.4) {
    const canRespondSiteWide = staffMember.kind === 'mtf' || securityManned;
    const targetRaider = raiders.find((r) => canRespondSiteWide || (sector && isPointInSector(world, sector, r.x, r.y)) || Math.hypot(r.x - staffMember.x, r.y - staffMember.y) <= 7);
    if (targetRaider) {
      return { kind: 'combat_raider', raiderId: targetRaider.id };
    }
    const targetBreach = breaches.find((b) => {
      if (b.domain === 'antimeme' && !b.revealed) return false;
      const anom = findAnomalyById(b.anomalyId);
      if (!anom) return false;
      return canRespondSiteWide || (sector && isPointInSector(world, sector, anom.x, anom.y)) || Math.hypot(anom.x - staffMember.x, anom.y - staffMember.y) <= 7;
    });
    if (targetBreach) {
      return { kind: 'combat_breach', breachId: targetBreach.id };
    }
  }

  if (!sector) return null;

  // 3. Functional room station manning (Security console / Research desk)
  if (sector.kind === 'room' && (sector.roomType === 'security' || sector.roomType === 'research')) {
    const room = (world?.rooms || []).find((r) => r.id === sector.roomId);
    if (room) {
      const neededType = sector.roomType === 'security' ? 'security' : 'research_desk';
      const station = (world.objects || []).find((o) => o.type === neededType && !o.damaged && o.powered && isTileInRoom(room, o.tx, o.ty));
      if (station) {
        return { kind: 'man_station', roomId: room.id, objectId: station.id, role: sector.roomType, tx: station.tx, ty: station.ty };
      }
    }
  }

  // 4. Auto-fieldwork for Agents assigned to containment wings
  if (staffMember.kind === 'agent' && sector.kind === 'wing' && staffMember.san > staffMember.maxSan * 0.45) {
    const cells = (world?.cells || []).filter((cell) => {
      if (!cell.anomaly || cell.anomaly.anomalyData?.breached) return false;
      if (isCellCloaked(cell)) return false;
      const center = { x: (cell.x1 + cell.x2 + 1) / 2, y: (cell.y1 + cell.y2 + 1) / 2 };
      if (!isPointInSector(world, sector, center.x, center.y)) return false;
      const alreadyAssigned = allStaff.some((other) => other.id !== staffMember.id && other.state !== 'dead' && other.targetCellId === cell.id);
      if (alreadyAssigned) return false;
      const ad = cell.anomaly.anomalyData;
      const needsCare = ad.stability < ad.maxStability;
      const needsCycleCheck = (ad.lastMaintenanceCycle || 0) < cycle || !ad.decrypted;
      return needsCare || needsCycleCheck;
    });
    if (cells.length > 0) {
      cells.sort((a, b) => a.anomaly.anomalyData.stability - b.anomaly.anomalyData.stability);
      return { kind: 'fieldwork', cellId: cells[0].id };
    }
  }

  // 5. Move to assigned sector post if currently outside sector
  if (!isPointInSector(world, sector, staffMember.x, staffMember.y)) {
    return { kind: 'guard_post', sectorId: sector.id, tx: sector.post.tx, ty: sector.post.ty };
  }

  return null;
}

export function computeSiteDangerLevel({
  world,
  breaches = [],
  raiders = [],
  timedEvents = [],
  powerSummary = null,
  securityManned = false,
}) {
  let score = 0;
  const reasons = [];

  if (breaches.length > 0) {
    score += breaches.length * 32;
    reasons.push(`${breaches.length} 处收容突破`);
  }
  if (raiders.length > 0) {
    score += raiders.length * 18;
    reasons.push(`${raiders.length} 名分裂者入侵`);
  }
  if (powerSummary?.overloaded) {
    score += 24;
    reasons.push('电网过载跳闸');
  } else if (powerSummary && powerSummary.totalCapacity > 0 && powerSummary.totalLoad / powerSummary.totalCapacity >= 0.9) {
    score += 10;
    reasons.push('电网接近满载');
  }
  const hasBloodMoon = (timedEvents || []).some((t) => t.type === 'blood_moon');
  if (hasBloodMoon) {
    score += 20;
    reasons.push('血月共振');
  }
  const lowCells = (world?.cells || []).filter((c) => c.anomaly && !c.anomaly.anomalyData?.breached && c.anomaly.anomalyData.stability <= 1).length;
  if (lowCells > 0) {
    score += lowCells * 14;
    reasons.push(`${lowCells} 间稳度危急`);
  }
  if (securityManned && score > 0) {
    score = Math.max(0, score - 8);
  }

  score = Math.max(0, Math.min(100, score));
  const level = score >= 65 ? 'critical' : score >= 35 ? 'high' : score >= 15 ? 'guarded' : 'low';
  const label = level === 'critical' ? '临界' : level === 'high' ? '高危' : level === 'guarded' ? '警戒' : '稳定';
  return { score, level, label, reasons };
}
