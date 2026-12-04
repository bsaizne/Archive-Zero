import test from 'node:test';
import assert from 'node:assert/strict';
import {
  STAFF_BASE_HP,
  ensureStaffVitals,
  computeStaffMorale,
  applyStaffPhysicalDamage,
  applyStaffSanDamage,
} from '../js/staff-rules.js';

test('SAN damage clamps at zero without mutating the input', () => {
  const staff = { kind:'agent',san:10,state:'moving',path:[{tx:1,ty:1}] };
  const result = applyStaffSanDamage(staff, 4, {});
  assert.equal(result.outcome, 'active');
  assert.equal(result.staff.san, 6);
  assert.equal(staff.san, 10);
});

test('D-class and exposed high-risk combat agents die at zero SAN', () => {
  assert.equal(applyStaffSanDamage({kind:'dclass',san:5}, 5, {}).outcome, 'dead');
  assert.equal(applyStaffSanDamage({kind:'agent',san:5,equippedEgo:null}, 5, {combat:true,highRisk:true}).outcome, 'dead');
  assert.equal(applyStaffSanDamage({kind:'agent',san:5,equippedEgo:'护甲'}, 5, {combat:true,highRisk:true}).outcome, 'withdrawn');
});

test('collapse and withdrawal clear every active order', () => {
  const result = applyStaffSanDamage({kind:'agent',san:1,state:'fieldwork',path:[{}],targetCellId:'A',targetBreachId:'B',targetBedId:'C',targetJobId:'D'}, 1, {});
  assert.equal(result.outcome, 'collapsed');
  assert.equal(result.staff.state, 'idle');
  assert.deepEqual(result.staff.path, []);
  for (const key of ['targetCellId','targetBreachId','targetBedId','targetJobId']) assert.equal(result.staff[key], null);
});

test('physical vitals, morale scaling, and E.G.O physical damage reduction behave deterministically', () => {
  const legacyAgent = ensureStaffVitals({ id: 'a1', kind: 'agent', san: 100, maxSan: 100 });
  assert.equal(legacyAgent.maxHp, STAFF_BASE_HP.agent);
  assert.equal(legacyAgent.hp, STAFF_BASE_HP.agent);
  assert.equal(computeStaffMorale(legacyAgent).level, 'steady');

  const armored = applyStaffPhysicalDamage({ ...legacyAgent, equippedEgo: { name: '护甲' } }, 100, { combat: true });
  assert.equal(armored.outcome, 'active');
  assert.ok(Math.abs(armored.damage - 55) < 1e-9);
  assert.ok(Math.abs(armored.staff.hp - 55) < 1e-9);

  const shaken = computeStaffMorale({ kind: 'agent', hp: 30, maxHp: 110, san: 90, maxSan: 100 });
  assert.equal(shaken.level, 'shaken');
  assert.equal(shaken.dpsMult, 0.8);

  const mtfDown = applyStaffPhysicalDamage({ kind: 'mtf', hp: 10, maxHp: 170, san: 100, maxSan: 120, targetRaiderId: 'r1' }, 25, { combat: true, highRisk: true });
  assert.equal(mtfDown.outcome, 'withdrawn');
  assert.equal(mtfDown.staff.hp, 0);
  assert.equal(mtfDown.staff.targetRaiderId, null);

  const dclassDown = applyStaffPhysicalDamage({ kind: 'dclass', hp: 10, maxHp: 70 }, 15, { combat: true });
  assert.equal(dclassDown.outcome, 'dead');
  assert.equal(dclassDown.staff.state, 'dead');
});
