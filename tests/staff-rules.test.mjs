import test from 'node:test';
import assert from 'node:assert/strict';
import { applyStaffSanDamage } from '../js/staff-rules.js';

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
