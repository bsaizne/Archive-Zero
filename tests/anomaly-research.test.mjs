import test from 'node:test';
import assert from 'node:assert/strict';
import { INITIAL_ANOMALIES } from '../js/data.js';
import { ensureAnomalyResearch, advanceAnomalyResearch, getAnomalyResearchView, getAnomalyCardView } from '../js/anomaly-research.js';

test('partial research saves hydrate every field without erasing progress', () => {
  const data = structuredClone(INITIAL_ANOMALIES[0]);
  data.containmentResearch = { level:2, traits:['reality','reality',7], factors:null };
  data.observation = undefined;
  data.rules[0].revealed = true;
  const research = ensureAnomalyResearch(data);
  assert.equal(research.level, 2);
  assert.deepEqual(research.traits, ['reality']);
  assert.deepEqual(research.factors, []);
  assert.deepEqual(research.logs, []);
  assert.equal(data.observation, 2);
  assert.equal(data.rules[0].revealed, true);
});

test('research view selector is pure and redacts exact measurements initially', () => {
  const data = structuredClone(INITIAL_ANOMALIES[0]);
  const before = JSON.stringify(data);
  const view = getAnomalyResearchView(data, { pressureMult:0.9, factors:[] });
  assert.equal(view.pressureText, '待测定');
  assert.equal(JSON.stringify(data), before);
});

test('card view hides all stats, protocols and talents before research', () => {
  const data = structuredClone(INITIAL_ANOMALIES[0]);
  ensureAnomalyResearch(data);
  const view = getAnomalyCardView(data);
  assert.ok(Object.values(view.stats).every((value) => value === null));
  assert.deepEqual(view.protocols, []);
  assert.deepEqual(view.talents, []);
  assert.equal(data.protocols.length > 0, true);
  assert.notEqual(view.stats, data.stats);
});

test('fieldwork records only discovered evidence with simulation timestamps', () => {
  const data = structuredClone(INITIAL_ANOMALIES[0]);
  ensureAnomalyResearch(data);
  const evaluation = { pressureMult:0.9, factors:[{id:'test-rule',label:'已验证反应',kind:'facility'}] };
  advanceAnomalyResearch(data, evaluation, {time:12.5,cellId:'B1-01'});
  const view = getAnomalyResearchView(data, evaluation);
  assert.equal(view.experiments.length, 2);
  assert.ok(view.experiments.some((entry) => entry.text === '已验证反应' && entry.time === 12.5));
});

test('mutation factor labels remain hidden until research level two', () => {
  const data = structuredClone(INITIAL_ANOMALIES[0]);
  ensureAnomalyResearch(data);
  data.containmentMutation = 'resonance';
  const evaluation = { pressureMult:1.12, factors:[{id:'resonance',label:'共振畸变',kind:'mutation'}] };
  advanceAnomalyResearch(data, evaluation, {time:1});
  let view = getAnomalyResearchView(data, evaluation);
  assert.equal(view.mutation, null);
  assert.equal(view.experiments.some((entry) => entry.text === '共振畸变'), false);
  advanceAnomalyResearch(data, evaluation, {time:2});
  view = getAnomalyResearchView(data, evaluation);
  assert.equal(view.mutation.id, 'resonance');
  assert.equal(view.experiments.some((entry) => entry.text === '共振畸变'), true);
});
