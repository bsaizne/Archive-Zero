import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_DIFFICULTY_ID,
  DIFFICULTY_ORDER,
  DIFFICULTY_PRESETS,
  applyDifficultyFunds,
  applyDifficultyPressure,
  applyDifficultySanDrain,
  applyDifficultyStipend,
  applyDifficultyUpkeep,
  describeDifficultyModifiers,
  getDifficultyPreset,
  listDifficultyPresets,
  normalizeDifficultyId,
  resolveRaidDifficulty,
} from '../js/difficulty-registry.js';

test('difficulty presets are complete, ordered and numerically safe', () => {
  assert.equal(DEFAULT_DIFFICULTY_ID, 'standard');
  assert.deepEqual(listDifficultyPresets().map((preset) => preset.id), DIFFICULTY_ORDER);
  DIFFICULTY_ORDER.forEach((id, index) => {
    const preset = DIFFICULTY_PRESETS[id];
    assert.equal(preset.id, id);
    assert.equal(preset.order, index);
    assert.ok(preset.label && preset.kicker && preset.summary);
    ['initialFundsMult', 'stipendMult', 'upkeepMult', 'pressureMult', 'sanDrainMult', 'raidHpMult'].forEach((key) => {
      assert.ok(Number.isFinite(preset[key]) && preset[key] > 0, `${id}.${key} must be a positive number`);
    });
    assert.ok(Array.isArray(preset.raidExtraRoles));
  });
});

test('unknown or malformed difficulty values fall back to the standard preset', () => {
  assert.equal(normalizeDifficultyId('hardened'), 'hardened');
  assert.equal(normalizeDifficultyId({ id: 'intern' }), 'intern');
  assert.equal(normalizeDifficultyId('nightmare'), DEFAULT_DIFFICULTY_ID);
  assert.equal(normalizeDifficultyId(null), DEFAULT_DIFFICULTY_ID);
  assert.equal(normalizeDifficultyId(42), DEFAULT_DIFFICULTY_ID);
  assert.equal(normalizeDifficultyId('toString'), DEFAULT_DIFFICULTY_ID);
  assert.equal(getDifficultyPreset('constructor').id, DEFAULT_DIFFICULTY_ID);
});

test('standard difficulty is an exact identity for every scaled value', () => {
  assert.equal(applyDifficultyFunds(220, 'standard'), 220);
  assert.equal(applyDifficultyStipend(145, 'standard'), 145);
  assert.equal(applyDifficultyUpkeep(48, 'standard'), 48);
  assert.equal(applyDifficultyPressure(0.42, 'standard'), 0.42);
  assert.equal(applyDifficultySanDrain(26, 'standard'), 26);
  assert.deepEqual(resolveRaidDifficulty('standard'), { hpMult: 1, extraRoles: [] });
});

test('harder presets never grant more budget and never reduce pressure', () => {
  const presets = listDifficultyPresets();
  for (let i = 1; i < presets.length; i += 1) {
    const easier = presets[i - 1];
    const harder = presets[i];
    assert.ok(harder.initialFundsMult <= easier.initialFundsMult, `${harder.id} initial funds`);
    assert.ok(harder.stipendMult <= easier.stipendMult, `${harder.id} stipend`);
    assert.ok(harder.upkeepMult >= easier.upkeepMult, `${harder.id} upkeep`);
    assert.ok(harder.pressureMult >= easier.pressureMult, `${harder.id} pressure`);
    assert.ok(harder.sanDrainMult >= easier.sanDrainMult, `${harder.id} san drain`);
    assert.ok(harder.raidHpMult >= easier.raidHpMult, `${harder.id} raid hp`);
    assert.ok(harder.raidExtraRoles.length >= easier.raidExtraRoles.length, `${harder.id} raid reinforcements`);
  }
});

test('cycle pressure stays a probability and raid modifiers are defensive copies', () => {
  assert.equal(applyDifficultyPressure(0.85, 'apocalypse'), 0.97);
  assert.equal(applyDifficultyPressure(-3, 'intern'), 0);
  const raid = resolveRaidDifficulty('apocalypse');
  assert.equal(raid.extraRoles.length, 2);
  raid.extraRoles.push('breacher');
  assert.equal(DIFFICULTY_PRESETS.apocalypse.raidExtraRoles.length, 2);
  assert.equal(applyDifficultyFunds(220, 'intern'), 297);
  assert.equal(applyDifficultyUpkeep(48, 'apocalypse'), 60);
  assert.match(describeDifficultyModifiers('hardened'), /入侵增援 \+1/);
  assert.doesNotMatch(describeDifficultyModifiers('standard'), /入侵增援/);
});
