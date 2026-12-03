/* SITE-09 Multi-Room Zoning Registry — Prison-Architect style functional rooms.
   Pure DOM-free definitions and operational evaluation. */

export const ROOM_TYPES = {
  power: {
    id: 'power',
    name: '发电室',
    short: '发电',
    codePrefix: 'PWR',
    minTiles: 6,
    requiredObjects: ['generator'],
    preferredObjects: ['capacitor'],
    fillColor: 'rgba(214, 152, 54, 0.14)',
    borderColor: '#b37a24',
    textColor: '#6b4712',
    desc: '放置站点主发电机与电网电容扩容模块，为全站电缆网络供电。',
  },
  security: {
    id: 'security',
    name: '安保值班室',
    short: '安保',
    codePrefix: 'SEC',
    minTiles: 6,
    requiredObjects: ['security'],
    preferredObjects: ['camera'],
    fillColor: 'rgba(56, 114, 168, 0.14)',
    borderColor: '#2f6599',
    textColor: '#1f4469',
    desc: '部署人员坐岗安保监控台后，扩展全站监控增益并开启自动出警响应。',
  },
  medical: {
    id: 'medical',
    name: '心理休养室',
    short: '休养',
    codePrefix: 'MED',
    minTiles: 6,
    requiredObjects: ['bed'],
    preferredObjects: [],
    fillColor: 'rgba(58, 148, 116, 0.14)',
    borderColor: '#2d7d60',
    textColor: '#1e5742',
    desc: '低 SAN 人员自动前来休养；合规休养室可额外提升 30% 理智恢复速率。',
  },
  research: {
    id: 'research',
    name: '研究分析室',
    short: '研究',
    codePrefix: 'LAB',
    minTiles: 6,
    requiredObjects: ['research_desk'],
    preferredObjects: [],
    fillColor: 'rgba(116, 86, 176, 0.14)',
    borderColor: '#6648a3',
    textColor: '#452e73',
    desc: '部署特工坐岗通电研究终端，持续产出领域洞察并加速异常研究。',
  },
  armory: {
    id: 'armory',
    name: '军械整备室',
    short: '军械',
    codePrefix: 'ARM',
    minTiles: 6,
    requiredObjects: ['armory_rack'],
    preferredObjects: [],
    fillColor: 'rgba(156, 68, 56, 0.14)',
    borderColor: '#8f392e',
    textColor: '#66241b',
    desc: '存放 E.G.O 武装架；驻守或空闲外勤自动配发库存 E.G.O 并提升防卫战力。',
  },
};

export function getRoomTypeDef(type) {
  return ROOM_TYPES[type] || null;
}

export function getRoomTiles(room) {
  if (!room) return [];
  if (Array.isArray(room.tiles) && room.tiles.length > 0) return room.tiles;
  const tiles = [];
  for (let y = room.y1; y <= room.y2; y++) {
    for (let x = room.x1; x <= room.x2; x++) tiles.push([x, y]);
  }
  return tiles;
}

export function getRoomCenter(room) {
  const tiles = getRoomTiles(room);
  if (!tiles.length) return { x: 0, y: 0 };
  let sx = 0;
  let sy = 0;
  for (const [tx, ty] of tiles) {
    sx += tx + 0.5;
    sy += ty + 0.5;
  }
  return { x: sx / tiles.length, y: sy / tiles.length };
}

export function isTileInRoom(room, tx, ty) {
  if (!room) return false;
  if (Array.isArray(room.tiles) && room.tiles.length > 0) {
    return room.tiles.some(([x, y]) => x === tx && y === ty);
  }
  return tx >= room.x1 && tx <= room.x2 && ty >= room.y1 && ty <= room.y2;
}

export function getRoomAt(world, tx, ty) {
  const rooms = Array.isArray(world?.rooms) ? world.rooms : [];
  return rooms.find((room) => isTileInRoom(room, tx, ty)) || null;
}

export function evaluateRoomStatus(world, room, staff = []) {
  const def = getRoomTypeDef(room?.type);
  if (!def) return { operational: false, missingObjects: [], objects: [], mannedCount: 0, poweredOk: false };
  const objects = (world?.objects || []).filter((obj) => !obj.damaged && isTileInRoom(room, obj.tx, obj.ty));
  const missingObjects = def.requiredObjects.filter((req) => !objects.some((obj) => obj.type === req));
  const poweredOk = def.requiredObjects.every((req) => {
    if (req === 'security' || req === 'research_desk') {
      return objects.some((obj) => obj.type === req && obj.powered);
    }
    return true;
  });
  const mannedCount = (Array.isArray(staff) ? staff : []).filter(
    (st) => st.state !== 'dead' && (st.state === 'manning' || st.state === 'researching') && st.targetRoomId === room.id,
  ).length;
  return {
    operational: missingObjects.length === 0 && poweredOk,
    missingObjects,
    objects,
    mannedCount,
    poweredOk,
  };
}
