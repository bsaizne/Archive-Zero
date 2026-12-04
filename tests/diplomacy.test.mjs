import test from 'node:test';
import assert from 'node:assert/strict';
import { getFactionView, planGocGoodwill, planForecast } from '../js/diplomacy.js';

test('getFactionView derives labels from goiState', () => {
  const v = getFactionView({ gocStanding: 2, blackMarketHeat: 0, ciRaidsRepelled: 1 });
  assert.match(v.goc.label, /盟友|良好/);
  assert.equal(v.blackMarket.label, '无痕');
  assert.equal(v.chaosInsurgency.repelled, 1);
});

test('ultimatum armed shows a warning tone', () => {
  const v = getFactionView({ gocStanding: 0, gocUltimatumArmed: true });
  assert.equal(v.goc.ultimatumArmed, true);
  assert.equal(v.goc.tone, 'warn');
});

test('planGocGoodwill costs more when hostile and disarms ultimatum', () => {
  const calm = planGocGoodwill({ gocStanding: 0, gocUltimatumArmed: true }, 999);
  const hostile = planGocGoodwill({ gocStanding: -3, gocUltimatumArmed: false }, 999);
  assert.ok(hostile.cost > calm.cost);
  assert.equal(calm.disarmUltimatum, true);
  assert.equal(calm.ok, true);
});

test('planGocGoodwill rejects when unaffordable or unnecessary', () => {
  assert.equal(planGocGoodwill({ gocStanding: 0 }, 10).ok, false);         // too poor
  assert.equal(planGocGoodwill({ gocStanding: 3, gocUltimatumArmed: false }, 999).ok, false); // already good
});

test('planForecast needs insight and a pending threat', () => {
  const none = planForecast({ pendingFollowups: [] }, { reality: 5 });
  assert.equal(none.ok, false);
  const poor = planForecast({ pendingFollowups: [{ defId: 'ci_entrance_raid', dueCycle: 5 }] }, { reality: 0 });
  assert.equal(poor.ok, false);
  const good = planForecast({ pendingFollowups: [{ defId: 'goc_ultimatum', dueCycle: 7 }, { defId: 'ci_entrance_raid', dueCycle: 5 }] }, { reality: 1 });
  assert.equal(good.ok, true);
  assert.equal(good.threat.defId, 'ci_entrance_raid'); // earliest dueCycle
  assert.match(good.threat.label, /突袭|通牒|威胁|事件/);
});
