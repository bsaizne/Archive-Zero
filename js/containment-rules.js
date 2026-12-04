import { OBJECT_SPECS, getCellDoors, getCellTiles } from './pa-world.js';
import { getAnomalyDomain } from './registries/facility-registry.js';
import {
  CONTAINMENT_RULE_CONFIG,
  CONTAINMENT_TRAITS,
  ANOMALY_TRAIT_PROFILES,
  CONTAINMENT_FACILITY_RULES,
  CONTAINMENT_INTERACTION_RULES,
  CONTAINMENT_MUTATIONS,
} from './registries/containment-registry.js';

function cellCenter(cell) {
  if (Array.isArray(cell.tiles) && cell.tiles.length > 0) {
    const sum = cell.tiles.reduce((acc, [x, y]) => ({ x: acc.x + x + 0.5, y: acc.y + y + 0.5 }), { x: 0, y: 0 });
    return { x: sum.x / cell.tiles.length, y: sum.y / cell.tiles.length };
  }
  return { x: (cell.x1 + cell.x2 + 1) / 2, y: (cell.y1 + cell.y2 + 1) / 2 };
}

export function getContainmentMutation(anomalyData) {
  return CONTAINMENT_MUTATIONS.find((mutation) => mutation.id === anomalyData?.containmentMutation) || null;
}

export function getAnomalyTraits(anomalyData) {
  if (!anomalyData) return [];
  const mutation = getContainmentMutation(anomalyData);
  const traits = [
    getAnomalyDomain(anomalyData),
    anomalyData.metaTrait,
    anomalyData.weather,
    ...(anomalyData.protocols || []),
    ...(ANOMALY_TRAIT_PROFILES[anomalyData.sprite] || []),
    ...(mutation?.addTraits || []),
  ].filter(Boolean);
  return [...new Set(traits)];
}

export function getContainmentTraitLabels(anomalyData) {
  return getAnomalyTraits(anomalyData).map((trait) => CONTAINMENT_TRAITS[trait]?.label || trait);
}

export function rollContainmentMutation(rng = Math.random, chance = CONTAINMENT_RULE_CONFIG.mutationChance) {
  if (rng() >= chance) return null;
  const totalWeight = CONTAINMENT_MUTATIONS.reduce((sum, mutation) => sum + (mutation.weight || 1), 0);
  let roll = rng() * totalWeight;
  for (const mutation of CONTAINMENT_MUTATIONS) {
    roll -= mutation.weight || 1;
    if (roll < 0) return mutation;
  }
  return CONTAINMENT_MUTATIONS.at(-1) || null;
}

export function prepareAnomalyContainment(anomalyData, rng = Math.random) {
  if (!anomalyData || anomalyData.containmentRolled) return getContainmentMutation(anomalyData);
  const mutation = rollContainmentMutation(rng);
  anomalyData.containmentRolled = true;
  anomalyData.containmentMutation = mutation?.id || null;
  return mutation;
}

function matchesTraits(traits, selector = {}) {
  if (selector.all && !selector.all.every((trait) => traits.has(trait))) return false;
  if (selector.any && !selector.any.some((trait) => traits.has(trait))) return false;
  if (selector.not && selector.not.some((trait) => traits.has(trait))) return false;
  return true;
}

function isCoveredBy(world, cell, objectType, sraRadiusMult) {
  const center = cellCenter(cell);
  const securityOnline = world.objects.some((object) => object.type === 'security' && object.powered && !object.damaged);
  const baseRadius = OBJECT_SPECS[objectType]?.radius || 0;
  const radius = objectType === 'sra'
    ? baseRadius * sraRadiusMult
    : objectType === 'camera' && securityOnline
      ? baseRadius + 1.5
      : baseRadius;
  return world.objects.some((object) => {
    if (object.type !== objectType || !object.powered || object.damaged) return false;
    return Math.hypot(object.tx + 0.5 - center.x, object.ty + 0.5 - center.y) <= radius;
  });
}

function buildEnvironment(world, cell, sraRadiusMult) {
  const doors = getCellDoors(world, cell);
  const intact = doors.length > 0 && doors.every((door) => !door.broken && door.hp > 0);
  return {
    coveredBySra: isCoveredBy(world, cell, 'sra', sraRadiusMult),
    coveredByFaraday: isCoveredBy(world, cell, 'faraday', 1),
    coveredByCamera: isCoveredBy(world, cell, 'camera', 1),
    coveredByDamper: isCoveredBy(world, cell, 'damper', 1),
    coveredByCryo: isCoveredBy(world, cell, 'cryo_vent', 1),
    lightOn: cell.lightOn !== false,
    isolated: Boolean(cell.isolated),
    sealed: intact && doors.every((door) => door.mode === 'locked'),
    poweredDoor: intact && doors.every((door) => door.powered),
    intactDoor: intact,
  };
}

function matchesEnvironment(environment, when = {}) {
  return Object.entries(when).every(([key, expected]) => environment[key] === expected);
}

function applyEffect(result, effect, factor) {
  result.pressureMult *= effect.pressureMult || 1;
  result.sanDrainMult *= effect.sanDrainMult || 1;
  result.humePerPulse += effect.humePerPulse || 0;
  result.cycleStabilityDelta += effect.cycleStabilityDelta || 0;
  result.recoveryChanceBonus += effect.recoveryChanceBonus || 0;
  result.factors.push({ ...factor, effect: { ...effect } });
}

export function evaluateContainment(world, cell, { sraRadiusMult = 1 } = {}) {
  const anomalyData = cell?.anomaly?.anomalyData;
  const traits = getAnomalyTraits(anomalyData);
  const traitSet = new Set(traits);
  const result = {
    traits,
    mutationId: anomalyData?.containmentMutation || null,
    pressureMult: 1,
    sanDrainMult: 1,
    humePerPulse: 0,
    cycleStabilityDelta: 0,
    recoveryChanceBonus: 0,
    environment: null,
    factors: [],
  };
  if (!cell?.anomaly || !anomalyData) return result;

  const mutation = getContainmentMutation(anomalyData);
  if (mutation) applyEffect(result, mutation.effect, { id: mutation.id, label: mutation.label, kind: 'mutation' });

  const environment = buildEnvironment(world, cell, sraRadiusMult);
  result.environment = environment;
  CONTAINMENT_FACILITY_RULES.forEach((rule) => {
    if (matchesTraits(traitSet, rule.target) && matchesEnvironment(environment, rule.when)) {
      applyEffect(result, rule.effect, { id: rule.id, label: rule.label, kind: 'facility' });
    }
  });

  const targetCenter = cellCenter(cell);
  const sources = world.cells
    .filter((candidate) => candidate.id !== cell.id && candidate.anomaly && !candidate.anomaly.anomalyData.breached)
    .map((candidate) => ({
      cell: candidate,
      traits: new Set(getAnomalyTraits(candidate.anomaly.anomalyData)),
      distance: Math.hypot(cellCenter(candidate).x - targetCenter.x, cellCenter(candidate).y - targetCenter.y),
    }))
    .sort((a, b) => a.distance - b.distance);

  CONTAINMENT_INTERACTION_RULES.forEach((rule) => {
    if (!matchesTraits(traitSet, rule.target)) return;
    const source = sources.find((candidate) =>
      candidate.distance <= (rule.maxDistance || CONTAINMENT_RULE_CONFIG.defaultInteractionRange) &&
      matchesTraits(candidate.traits, rule.source));
    if (source) {
      applyEffect(result, rule.effect, {
        id: rule.id,
        label: rule.label,
        kind: 'interaction',
        sourceCellId: source.cell.id,
      });
    }
  });

  if (environment.coveredByCryo && result.factors.some((f) => f.id === 'embers-aurora-runaway')) {
    result.cycleStabilityDelta = Math.max(0, result.cycleStabilityDelta);
    result.factors.push({
      id: 'cryo-neutralize-runaway',
      label: '低温喷淋中和余烬×圣光失控',
      kind: 'facility',
      effect: { cycleStabilityDelta: 0 },
    });
  }

  return result;
}

/* ---------- recurring protocol upkeep (#39) ----------
   Each anomaly declares in anomalyData.protocols the protocols required to hold it stable.
   While a required protocol is provided the cell holds; a missing protocol costs stability
   every containment pulse. This makes "keeping the anomaly contained" an ongoing cost, not
   just breach-day first aid. Pure function: depends only on world geometry + optional stock. */

const PROTOCOL_LABELS = {
  sra: '斯克兰顿稳定锚覆盖',
  faraday: '法拉第屏蔽笼覆盖',
  mirror: '持续观测/监控值守',
  amnestics: 'A级记忆删除剂库存',
  mnestics: 'W级记忆强化剂库存',
};

function protocolSatisfied(world, cell, protocol, inventory) {
  switch (protocol) {
    case 'sra':
      return isCoveredBy(world, cell, 'sra', 1);
    case 'faraday':
      return isCoveredBy(world, cell, 'faraday', 1) || Boolean(cell?.isolated);
    case 'mirror': {
      // Continuous observation: an intact camera within cover radius, or an intact security station.
      // Power is ideal but not required — a wired camera still records; lose it only if destroyed.
      const center = cellCenter(cell);
      const camCovered = (world?.objects || []).some((o) => {
        if (o.type !== 'camera' || o.damaged) return false;
        const radius = OBJECT_SPECS.camera?.radius || 0;
        return Math.hypot(o.tx + 0.5 - center.x, o.ty + 0.5 - center.y) <= radius;
      });
      const secOnline = (world?.objects || []).some((o) => o.type === 'security' && !o.damaged);
      return camCovered || secOnline;
    }
    case 'amnestics':
      return Number(inventory?.amnestics || 0) > 0;
    case 'mnestics':
      return Number(inventory?.mnestics || 0) > 0;
    default:
      return true;
  }
}

export function getMissingProtocols(world, cell, inventory) {
  const ad = cell?.anomaly?.anomalyData;
  const required = Array.isArray(ad?.protocols) ? ad.protocols : [];
  const missing = [];
  for (const protocol of required) {
    if (!protocolSatisfied(world, cell, protocol, inventory)) {
      missing.push({ id: protocol, label: PROTOCOL_LABELS[protocol] || protocol });
    }
  }
  return missing;
}
