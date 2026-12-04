/* SITE-09 GoI Periodic Events, Consequence State Machine, Blood Moon & Chaos Insurgency Raids.
   Pure DOM-free simulation helpers for runtime orchestration and permanent node:test verification. */

import { SITE_ANCHORS, getRaidAirlock } from './pa-world.js';

export function createInitialGoiState() {
  return {
    gocStanding: 0,
    gocBribeCount: 0,
    gocFailedCount: 0,
    gocUltimatumArmed: false,
    blackMarketDeals: 0,
    blackMarketHeat: 0,
    blackMarketLastItem: null,
    ciRaidsRepelled: 0,
    bloodMoonCount: 0,
    pendingFollowups: [],
  };
}

export function normalizeGoiState(raw) {
  const base = createInitialGoiState();
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return base;
  const toInt = (value, fallback = 0) => (Number.isFinite(Number(value)) ? Math.trunc(Number(value)) : fallback);
  const pendingFollowups = Array.isArray(raw.pendingFollowups)
    ? raw.pendingFollowups
        .filter((item) => item && typeof item === 'object' && typeof item.defId === 'string' && Number.isFinite(Number(item.dueCycle)))
        .map((item) => ({
          defId: item.defId,
          dueCycle: Math.max(1, Math.trunc(Number(item.dueCycle))),
          context: item.context && typeof item.context === 'object' && !Array.isArray(item.context)
            ? structuredClone(item.context)
            : {},
        }))
    : [];
  return {
    gocStanding: Math.max(-5, Math.min(5, toInt(raw.gocStanding, 0))),
    gocBribeCount: Math.max(0, toInt(raw.gocBribeCount, 0)),
    gocFailedCount: Math.max(0, toInt(raw.gocFailedCount, 0)),
    gocUltimatumArmed: Boolean(raw.gocUltimatumArmed),
    blackMarketDeals: Math.max(0, toInt(raw.blackMarketDeals, 0)),
    blackMarketHeat: Math.max(0, Math.min(5, toInt(raw.blackMarketHeat, 0))),
    blackMarketLastItem: typeof raw.blackMarketLastItem === 'string' ? raw.blackMarketLastItem : null,
    ciRaidsRepelled: Math.max(0, toInt(raw.ciRaidsRepelled, 0)),
    bloodMoonCount: Math.max(0, toInt(raw.bloodMoonCount, 0)),
    pendingFollowups,
  };
}

export function scheduleGoiFollowup(goiState, { defId, dueCycle, context = {} }) {
  const next = normalizeGoiState(goiState);
  if (!defId) return next;
  const targetCycle = Math.max(1, Math.trunc(Number(dueCycle || 1)));
  const existing = next.pendingFollowups.find((entry) => entry.defId === defId);
  if (existing) {
    existing.dueCycle = Math.min(existing.dueCycle, targetCycle);
    existing.context = { ...existing.context, ...context };
  } else {
    next.pendingFollowups.push({ defId, dueCycle: targetCycle, context: structuredClone(context) });
  }
  return next;
}

export function popDueGoiFollowup(goiState, cycle, excludedIds = []) {
  const next = normalizeGoiState(goiState);
  const currentCycle = Math.max(1, Math.trunc(Number(cycle || 1)));
  const index = next.pendingFollowups.findIndex(
    (entry) => entry.dueCycle <= currentCycle && !excludedIds.includes(entry.defId),
  );
  if (index === -1) return { goiState: next, followup: null };
  const [followup] = next.pendingFollowups.splice(index, 1);
  return { goiState: next, followup };
}

export function recordGoiDecision(goiState, defId, choiceId, cycle) {
  let next = normalizeGoiState(goiState);
  const currentCycle = Math.max(1, Math.trunc(Number(cycle || 1)));

  if (defId === 'goc_inspection' && choiceId === 'bribe') {
    next.gocBribeCount += 1;
    next.gocStanding = Math.max(-5, next.gocStanding - 1);
    next.gocUltimatumArmed = true;
    next = scheduleGoiFollowup(next, {
      defId: 'goc_ultimatum',
      dueCycle: currentCycle + 2,
      context: { reason: 'bribe', sourceCycle: currentCycle },
    });
  } else if (defId === 'goc_ultimatum') {
    next.gocUltimatumArmed = false;
    if (choiceId === 'formal_restitution') {
      next.gocStanding = Math.min(5, next.gocStanding + 1);
    } else if (choiceId === 'defy') {
      next.gocStanding = Math.max(-5, next.gocStanding - 2);
      next = scheduleGoiFollowup(next, {
        defId: 'ci_entrance_raid',
        dueCycle: currentCycle + 1,
        context: { reason: 'goc_isolation', sourceCycle: currentCycle },
      });
    }
  } else if (defId === 'black_market') {
    if (choiceId === 'protocols' || choiceId === 'ego') {
      next.blackMarketDeals += 1;
      next.blackMarketHeat = Math.min(5, next.blackMarketHeat + 1);
      next.blackMarketLastItem = choiceId;
      next = scheduleGoiFollowup(next, {
        defId: 'black_market_fallout',
        dueCycle: currentCycle + 2,
        context: { item: choiceId, deals: next.blackMarketDeals, sourceCycle: currentCycle },
      });
    } else if (choiceId === 'decline') {
      next.blackMarketHeat = Math.max(0, next.blackMarketHeat - 1);
    }
  } else if (defId === 'black_market_fallout') {
    if (choiceId === 'pay_settlement' || choiceId === 'surrender_asset') {
      next.blackMarketHeat = 0;
    } else if (choiceId === 'burn_channel') {
      next.blackMarketHeat = Math.max(0, next.blackMarketHeat - 1);
    }
  } else if (defId === 'blood_moon') {
    next.bloodMoonCount += 1;
  } else if (defId === 'anomaly_whisper' && choiceId === 'observe') {
    next = scheduleGoiFollowup(next, {
      defId: 'whisper_echo',
      dueCycle: currentCycle + 2,
      context: { sourceCycle: currentCycle },
    });
  } else if (defId === 'research_breakthrough' && choiceId === 'publish') {
    next = scheduleGoiFollowup(next, {
      defId: 'paper_repercussion',
      dueCycle: currentCycle + 2,
      context: { sourceCycle: currentCycle },
    });
  } else if (defId === 'paper_repercussion') {
    if (choiceId === 'secure_citation') {
      next.gocStanding = Math.min(5, next.gocStanding + 1);
    } else if (choiceId === 'open_symposium') {
      next = scheduleGoiFollowup(next, {
        defId: 'ci_entrance_raid',
        dueCycle: currentCycle + 1,
        context: { reason: 'paper_leak', sourceCycle: currentCycle },
      });
    }
  }

  return next;
}

export function recordGocInspectionOutcome(goiState, passed, cycle, { strict = false } = {}) {
  let next = normalizeGoiState(goiState);
  const currentCycle = Math.max(1, Math.trunc(Number(cycle || 1)));
  if (passed) {
    next.gocStanding = Math.min(5, next.gocStanding + (strict ? 2 : 1));
    next.gocUltimatumArmed = false;
    next.pendingFollowups = next.pendingFollowups.filter((entry) => entry.defId !== 'goc_ultimatum');
    return next;
  }
  next.gocFailedCount += 1;
  next.gocStanding = Math.max(-5, next.gocStanding - (strict ? 2 : 1));
  if (!strict) {
    next.gocUltimatumArmed = true;
    next = scheduleGoiFollowup(next, {
      defId: 'goc_ultimatum',
      dueCycle: currentCycle + 2,
      context: { reason: 'failed', sourceCycle: currentCycle },
    });
  } else {
    next.gocUltimatumArmed = false;
  }
  return next;
}

export function selectBlackMarketSurrenderAsset(inventory) {
  const inv = inventory || {};
  if (Array.isArray(inv.clues) && inv.clues.length > 0) {
    return { kind: 'clue', label: inv.clues[0].name || '机密线索' };
  }
  if ((inv.amnestics || 0) > 0) {
    return { kind: 'amnestics', label: 'A级记忆删除剂' };
  }
  if ((inv.mnestics || 0) > 0) {
    return { kind: 'mnestics', label: 'W级记忆强化剂' };
  }
  if (Array.isArray(inv.egos) && inv.egos.length > 0) {
    return { kind: 'ego', label: inv.egos[0].name || 'E.G.O 样本' };
  }
  return null;
}

export function getBloodMoonModifiers(timedEvents = []) {
  const active = (Array.isArray(timedEvents) ? timedEvents : []).find((timed) => timed && timed.type === 'blood_moon');
  if (!active) {
    return {
      active: false,
      mitigated: false,
      left: 0,
      pressureMult: 1,
      humeDrainPerPulse: 0,
      breachDoorDpsMult: 1,
      suppressBonusMult: 1,
    };
  }
  const mitigated = Boolean(active.mitigated);
  return {
    active: true,
    mitigated,
    left: Math.max(0, Number(active.left || 0)),
    pressureMult: mitigated ? 1.25 : 1.85,
    humeDrainPerPulse: mitigated ? 0.015 : 0.04,
    breachDoorDpsMult: mitigated ? 1.1 : 1.25,
    suppressBonusMult: mitigated ? 1.15 : 1.35,
  };
}

const RAIDER_ARCHETYPES = {
  breacher: { role: 'breacher', name: '分裂者 · 破门工兵', maxHp: 115, speed: 2.35, doorDps: 46, sanDps: 10 },
  gunner:   { role: 'gunner',   name: '分裂者 · 突袭枪手', maxHp: 95,  speed: 2.75, doorDps: 24, sanDps: 14 },
  saboteur: { role: 'saboteur', name: '分裂者 · 电网破坏员', maxHp: 100, speed: 2.6,  doorDps: 30, sanDps: 11 },
};

export function pickRaidAirlockId(rng = Math.random) {
  const airlocks = SITE_ANCHORS.raidAirlocks;
  const pick = airlocks[Math.floor(rng() * airlocks.length)];
  return pick?.id || 'south';
}

export function createCiRaidSquad({
  cycle = 3,
  strength = 'standard',
  hpRatio = 1,
  airlockId = 'south',
  waveId = 'raid',
  idFactory = (i) => `${waveId}-${i + 1}`,
  extraRoles = [],
  hpMult = 1,
} = {}) {
  let roles;
  if (strength === 'fortified') {
    roles = ['breacher', 'gunner'];
  } else if (strength === 'retaliation') {
    roles = ['gunner', 'saboteur'];
  } else {
    roles = cycle >= 6 ? ['breacher', 'gunner', 'saboteur'] : ['breacher', 'gunner'];
  }
  /* Phase C difficulty reinforcements: unknown roles are ignored so presets stay declarative. */
  const bonusRoles = (Array.isArray(extraRoles) ? extraRoles : []).filter((roleKey) => RAIDER_ARCHETYPES[roleKey]);
  const squadRoles = [...roles, ...bonusRoles];
  const airlock = getRaidAirlock(airlockId);
  const clampedRatio = Math.max(0.35, Math.min(1, Number(hpRatio || 1)));
  const scaledHpMult = Number.isFinite(Number(hpMult)) && Number(hpMult) > 0 ? Number(hpMult) : 1;
  return squadRoles.map((roleKey, index) => {
    const spec = RAIDER_ARCHETYPES[roleKey] || RAIDER_ARCHETYPES.gunner;
    const spawn = airlock.spawns[index % airlock.spawns.length];
    const maxHp = Math.max(25, Math.round(spec.maxHp * scaledHpMult));
    const hp = Math.max(25, Math.round(maxHp * clampedRatio));
    return {
      id: idFactory(index),
      waveId,
      airlockId: airlock.id,
      airlockLabel: airlock.label,
      faction: 'ci',
      role: spec.role,
      name: spec.name,
      hp,
      maxHp,
      speed: spec.speed,
      doorDps: spec.doorDps,
      sanDps: spec.sanDps,
      x: spawn.x,
      y: spawn.y,
      angle: airlock.angle,
      path: [],
      repathCd: 0,
      abilityCd: 3.0 + index * 0.8,
      attackCd: 0,
      sparkCd: 0,
      pinned: false,
    };
  });
}
