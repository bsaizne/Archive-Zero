/* SITE-09 Power Load & Capacitor Grid Solver — Prison-Architect style capacity & overload trips.
   Pure DOM-free BFS connected-component electrical network calculator. */

export const POWER_GENERATOR_CAPACITY = 100;
export const POWER_CAPACITOR_BONUS = 45;

export const POWER_CONSUMER_LOAD = {
  remote: 15,
  sra: 25,
  faraday: 25,
  camera: 10,
  security: 20,
  research_desk: 20,
  damper: 15,
  cryo_vent: 15,
};

export function getConsumerLoad(type) {
  return POWER_CONSUMER_LOAD[type] || 0;
}

function inGrid(width, height, x, y) {
  return x >= 0 && y >= 0 && x < width && y < height;
}

export function computePowerNetworks(world) {
  const width = world.width || (world.tiles?.[0]?.length || 0);
  const height = world.height || (world.tiles?.length || 0);

  if (!Array.isArray(world.powered) || world.powered.length !== height) {
    world.powered = Array.from({ length: height }, () => new Uint8Array(width));
  } else {
    for (let y = 0; y < height; y++) world.powered[y].fill(0);
  }

  const objects = Array.isArray(world.objects) ? world.objects : [];
  const doors = Array.isArray(world.doors) ? world.doors : [];
  const cables = world.cables || [];

  const objByTile = new Map();
  objects.forEach((obj) => {
    obj.powered = false;
    obj.overloaded = false;
    objByTile.set(`${obj.tx},${obj.ty}`, obj);
  });
  const doorByTile = new Map();
  doors.forEach((door) => {
    door.powered = false;
    door.overloaded = false;
    doorByTile.set(`${door.tx},${door.ty}`, door);
  });

  const intactGenerators = objects.filter((obj) => obj.type === 'generator' && !obj.damaged);
  const tileOwner = new Int16Array(width * height).fill(-1);
  const networks = [];

  for (let gIndex = 0; gIndex < intactGenerators.length; gIndex++) {
    const startGen = intactGenerators[gIndex];
    const startIdx = startGen.ty * width + startGen.tx;
    if (tileOwner[startIdx] !== -1) continue;

    const netId = networks.length;
    const queue = [];
    const tiles = [];
    const seenGenIds = new Set();
    const seenCapIds = new Set();
    const seenConsumerObjs = new Set();
    const seenRemoteDoors = new Set();

    const claimTile = (nx, ny, shouldExpand) => {
      if (!inGrid(width, height, nx, ny)) return;
      const idx = ny * width + nx;
      if (tileOwner[idx] === netId) return;
      if (tileOwner[idx] !== -1) return;
      tileOwner[idx] = netId;
      tiles.push([nx, ny]);
      if (shouldExpand) queue.push([nx, ny]);
    };

    const seedGenerator = (gen) => {
      if (seenGenIds.has(gen.id)) return;
      seenGenIds.add(gen.id);
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const nx = gen.tx + dx;
          const ny = gen.ty + dy;
          if (!inGrid(width, height, nx, ny)) continue;
          const hasCable = Boolean(cables[ny]?.[nx]);
          const adjObj = objByTile.get(`${nx},${ny}`);
          const expand = hasCable || (dx === 0 && dy === 0) || (adjObj && !adjObj.damaged && (adjObj.type === 'capacitor' || adjObj.type === 'generator'));
          claimTile(nx, ny, expand);
        }
      }
    };

    seedGenerator(startGen);

    const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    let head = 0;
    while (head < queue.length) {
      const [cx, cy] = queue[head++];
      const hereObj = objByTile.get(`${cx},${cy}`);
      if (hereObj && !hereObj.damaged) {
        if (hereObj.type === 'generator') seedGenerator(hereObj);
        else if (hereObj.type === 'capacitor') seenCapIds.add(hereObj.id);
      }

      for (const [dx, dy] of dirs) {
        const nx = cx + dx;
        const ny = cy + dy;
        if (!inGrid(width, height, nx, ny)) continue;
        const nObj = objByTile.get(`${nx},${ny}`);
        const hasCable = Boolean(cables[ny]?.[nx]);
        const nIsGen = Boolean(nObj && !nObj.damaged && nObj.type === 'generator');
        const nIsCap = Boolean(nObj && !nObj.damaged && nObj.type === 'capacitor');
        if (hasCable || nIsGen || nIsCap) {
          claimTile(nx, ny, true);
        } else {
          // Non-cable adjacent tile receives terminal power (e.g., door or object next to cable)
          claimTile(nx, ny, false);
        }
      }
    }

    // Collect every object & remote door seated on this network's tiles
    for (const [tx, ty] of tiles) {
      const obj = objByTile.get(`${tx},${ty}`);
      if (obj && !obj.damaged) {
        if (obj.type === 'generator') seenGenIds.add(obj.id);
        else if (obj.type === 'capacitor') seenCapIds.add(obj.id);
        else if (getConsumerLoad(obj.type) > 0) seenConsumerObjs.add(obj);
      }
      const door = doorByTile.get(`${tx},${ty}`);
      if (door && !door.broken && door.type === 'remote') {
        seenRemoteDoors.add(door);
      }
    }

    const capacity = seenGenIds.size * POWER_GENERATOR_CAPACITY + seenCapIds.size * POWER_CAPACITOR_BONUS;
    let load = 0;
    seenConsumerObjs.forEach((obj) => { load += getConsumerLoad(obj.type); });
    seenRemoteDoors.forEach(() => { load += getConsumerLoad('remote'); });

    const overloaded = load > capacity;
    if (!overloaded) {
      for (const [tx, ty] of tiles) world.powered[ty][tx] = 1;
      for (const [tx, ty] of tiles) {
        const obj = objByTile.get(`${tx},${ty}`);
        if (obj && !obj.damaged) obj.powered = true;
        const door = doorByTile.get(`${tx},${ty}`);
        if (door && !door.broken) door.powered = true;
      }
    } else {
      for (const [tx, ty] of tiles) {
        const obj = objByTile.get(`${tx},${ty}`);
        if (obj && !obj.damaged) { obj.powered = false; obj.overloaded = true; }
        const door = doorByTile.get(`${tx},${ty}`);
        if (door && !door.broken) { door.powered = false; door.overloaded = true; }
      }
    }

    networks.push({
      id: netId,
      generators: seenGenIds.size,
      capacitors: seenCapIds.size,
      capacity,
      load,
      overloaded,
    });
  }

  // Non-powered static objects (beds, armory_rack) remain usable regardless of power grid
  objects.forEach((obj) => {
    if (!obj.damaged && (obj.type === 'bed' || obj.type === 'armory_rack')) {
      obj.powered = true;
    }
  });

  const totalCapacity = networks.reduce((sum, net) => sum + net.capacity, 0);
  const totalLoad = networks.reduce((sum, net) => sum + net.load, 0);
  const overloaded = networks.some((net) => net.overloaded);
  const summary = { totalCapacity, totalLoad, overloaded, networks };
  world.powerSummary = summary;
  return summary;
}
