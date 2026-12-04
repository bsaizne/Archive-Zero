import test from 'node:test';
import assert from 'node:assert/strict';

import { EVENT_DEFS, getEventDef, rollEventDef } from '../js/registries/events-registry.js';
import {
  createInitialGoiState,
  normalizeGoiState,
  popDueGoiFollowup,
  recordGoiDecision,
  recordGocInspectionOutcome,
  selectBlackMarketSurrenderAsset,
  getBloodMoonModifiers,
  createCiRaidSquad,
} from '../js/goi-events.js';
import { normalizeRunSnapshot } from '../js/save-game.js';
import { applyStaffSanDamage } from '../js/staff-rules.js';

function makeValidRunSnapshot(extra = {}) {
  return {
    version: 9,
    cycle: 4,
    cycleElapsed: 12,
    lastSettledCycle: 3,
    simulationTime: 100,
    funds: 240,
    hume: 0.92,
    staff: [{ id: 'st-1', kind: 'agent', x: 18.5, y: 5.5, san: 100 }],
    world: {
      tiles: Array.from({ length: 36 }, () => Array.from({ length: 56 }, () => 1)),
      cables: Array.from({ length: 36 }, () => Array.from({ length: 56 }, () => 0)),
      doors: [],
      cells: [],
      objects: [],
    },
    ...extra,
  };
}

test('GoI registry defines raid, blood moon, ultimatum and fallout with followup gating', () => {
  ['ci_entrance_raid', 'blood_moon', 'goc_ultimatum', 'black_market_fallout'].forEach((id) => {
    const def = getEventDef(id);
    assert.ok(def, `missing ${id}`);
    assert.ok(def.choices.length >= 3, `${id} should offer tactical choices`);
  });

  const neutral = createInitialGoiState();
  const excludedBase = Object.keys(EVENT_DEFS).filter((id) => !['goc_ultimatum', 'black_market_fallout'].includes(id));
  assert.equal(rollEventDef({ cycle: 5, excludedIds: excludedBase, goiState: neutral }), null);

  const armedGoc = { ...neutral, gocUltimatumArmed: true };
  const rolledGoc = rollEventDef({ cycle: 5, excludedIds: excludedBase, goiState: armedGoc, rng: () => 0.1 });
  assert.equal(rolledGoc?.id, 'goc_ultimatum');

  const hotMarket = { ...neutral, blackMarketHeat: 2 };
  const rolledMarket = rollEventDef({ cycle: 5, excludedIds: excludedBase, goiState: hotMarket, rng: () => 0.1 });
  assert.equal(rolledMarket?.id, 'black_market_fallout');
});

test('GOC bribe and failed inspection schedule repeat-inspection ultimatum and defy invites CI raid', () => {
  let goi = createInitialGoiState();
  goi = recordGoiDecision(goi, 'goc_inspection', 'bribe', 3);
  assert.equal(goi.gocBribeCount, 1);
  assert.equal(goi.gocUltimatumArmed, true);

  let due = popDueGoiFollowup(goi, 4);
  assert.equal(due.followup, null);

  due = popDueGoiFollowup(goi, 5);
  assert.equal(due.followup?.defId, 'goc_ultimatum');
  assert.equal(due.followup?.context.reason, 'bribe');
  goi = due.goiState;

  goi = recordGoiDecision(goi, 'goc_ultimatum', 'defy', 5);
  assert.equal(goi.gocUltimatumArmed, false);
  const raidDue = popDueGoiFollowup(goi, 6);
  assert.equal(raidDue.followup?.defId, 'ci_entrance_raid');

  let failed = recordGocInspectionOutcome(createInitialGoiState(), false, 4, { strict: false });
  assert.equal(failed.gocUltimatumArmed, true);
  assert.equal(failed.pendingFollowups[0]?.defId, 'goc_ultimatum');

  failed = recordGocInspectionOutcome(failed, true, 5, { strict: true });
  assert.equal(failed.gocUltimatumArmed, false);
  assert.equal(failed.pendingFollowups.length, 0);
  assert.equal(failed.gocStanding, 1);
});

test('Black Market purchases raise heat, schedule fallout and select deterministic surrender assets', () => {
  let goi = recordGoiDecision(createInitialGoiState(), 'black_market', 'protocols', 2);
  assert.equal(goi.blackMarketDeals, 1);
  assert.equal(goi.blackMarketHeat, 1);

  const due = popDueGoiFollowup(goi, 4);
  assert.equal(due.followup?.defId, 'black_market_fallout');

  assert.equal(
    selectBlackMarketSurrenderAsset({ clues: [{ name: '密档' }], amnestics: 2, mnestics: 1, egos: [{ name: 'E.G.O' }] })?.kind,
    'clue',
  );
  assert.equal(selectBlackMarketSurrenderAsset({ clues: [], amnestics: 1, mnestics: 2, egos: [] })?.kind, 'amnestics');
  assert.equal(selectBlackMarketSurrenderAsset({ clues: [], amnestics: 0, mnestics: 1, egos: [] })?.kind, 'mnestics');
  assert.equal(selectBlackMarketSurrenderAsset({ clues: [], amnestics: 0, mnestics: 0, egos: [{ name: 'E.G.O' }] })?.kind, 'ego');
  assert.equal(selectBlackMarketSurrenderAsset({ clues: [], amnestics: 0, mnestics: 0, egos: [] }), null);

  const cleared = recordGoiDecision(due.goiState, 'black_market_fallout', 'pay_settlement', 4);
  assert.equal(cleared.blackMarketHeat, 0);
});

test('Chaos Insurgency squad scales by cycle/strength and spawns at south, west and east raid airlocks', () => {
  const early = createCiRaidSquad({ cycle: 3, strength: 'standard', airlockId: 'south', waveId: 'w1' });
  assert.equal(early.length, 2);
  assert.deepEqual(early.map((r) => r.role), ['breacher', 'gunner']);

  const late = createCiRaidSquad({ cycle: 6, strength: 'standard', airlockId: 'south', waveId: 'w2' });
  assert.equal(late.length, 3);
  assert.ok(late.every((r) => r.x >= 26 && r.x <= 29 && r.y >= 28.5 && r.y <= 30.5));

  const west = createCiRaidSquad({ cycle: 4, strength: 'standard', airlockId: 'west', waveId: 'w-west' });
  assert.ok(west.every((r) => r.airlockId === 'west' && r.x < 3 && r.y >= 10 && r.y <= 13));

  const east = createCiRaidSquad({ cycle: 4, strength: 'standard', airlockId: 'east', waveId: 'w-east' });
  assert.ok(east.every((r) => r.airlockId === 'east' && r.x > 53 && r.y >= 10 && r.y <= 13));

  const fortified = createCiRaidSquad({ cycle: 7, strength: 'fortified', hpRatio: 0.65, airlockId: 'west', waveId: 'w3' });
  assert.equal(fortified.length, 2);
  assert.ok(fortified.every((r) => r.hp < r.maxHp && r.hp >= 25));
});

test('Blood Moon modifiers distinguish inactive, mitigated and full crimson resonance', () => {
  const none = getBloodMoonModifiers([]);
  assert.equal(none.active, false);
  assert.equal(none.pressureMult, 1);

  const full = getBloodMoonModifiers([{ type: 'blood_moon', left: 22, mitigated: false }]);
  assert.equal(full.active, true);
  assert.equal(full.pressureMult, 1.85);
  assert.equal(full.humeDrainPerPulse, 0.04);

  const shielded = getBloodMoonModifiers([{ type: 'blood_moon', left: 15, mitigated: true }]);
  assert.equal(shielded.active, true);
  assert.equal(shielded.mitigated, true);
  assert.ok(shielded.pressureMult < full.pressureMult);
  assert.ok(shielded.humeDrainPerPulse < full.humeDrainPerPulse);
});

test('Save normalization accepts raiders and goiState while rejecting malformed raider entries', () => {
  const legacySnap = normalizeRunSnapshot(makeValidRunSnapshot());
  assert.equal(legacySnap.version, 9);
  assert.deepEqual(normalizeGoiState(legacySnap.goiState), createInitialGoiState());

  const withRaid = normalizeRunSnapshot(makeValidRunSnapshot({
    raiders: createCiRaidSquad({ cycle: 4, waveId: 'save-wave' }),
    goiState: { gocStanding: -1, blackMarketHeat: 2, pendingFollowups: [{ defId: 'goc_ultimatum', dueCycle: 6 }] },
  }));
  assert.equal(withRaid.raiders.length, 2);
  assert.equal(normalizeGoiState(withRaid.goiState).pendingFollowups[0].defId, 'goc_ultimatum');

  assert.throws(() => normalizeRunSnapshot(makeValidRunSnapshot({
    raiders: [{ id: 'bad', role: 'gunner', x: NaN, y: 23, hp: 50, maxHp: 100 }],
  })), /Invalid raider position/);

  assert.throws(() => normalizeRunSnapshot(makeValidRunSnapshot({
    goiState: 'invalid',
  })), /Invalid goiState/);
});

test('Staff zero-SAN outcome clears active raider pursuit orders', () => {
  const res = applyStaffSanDamage(
    { id: 'st-lin', kind: 'agent', san: 5, state: 'moving', targetRaiderId: 'raid-1', path: [{ tx: 20, ty: 20 }] },
    12,
    { combat: true, highRisk: false },
  );
  assert.equal(res.outcome, 'withdrawn');
  assert.equal(res.staff.targetRaiderId, null);
  assert.deepEqual(res.staff.path, []);
});

test('standard whisper observe and paper publish decisions schedule traceable follow-up events', () => {
  let goi = createInitialGoiState();
  goi = recordGoiDecision(goi, 'anomaly_whisper', 'observe', 2);
  assert.equal(popDueGoiFollowup(goi, 3).followup, null);
  const whisperDue = popDueGoiFollowup(goi, 4);
  assert.equal(whisperDue.followup?.defId, 'whisper_echo');

  const paperGoi = recordGoiDecision(whisperDue.goiState, 'research_breakthrough', 'publish', 4);
  const paperDue = popDueGoiFollowup(paperGoi, 6);
  assert.equal(paperDue.followup?.defId, 'paper_repercussion');

  const exposed = recordGoiDecision(paperDue.goiState, 'paper_repercussion', 'open_symposium', 6);
  const raidDue = popDueGoiFollowup(exposed, 7);
  assert.equal(raidDue.followup?.defId, 'ci_entrance_raid');
});
