import test from 'node:test';
import assert from 'node:assert/strict';
import {
  quantizeOctant, octantVector, facingDepth, gaitPhase, limbSwing, breathe,
  paletteFor, ACTOR_PALETTES, anomalyIdleTransform, ANOMALY_IDLE_PROFILES, drawActorRig,
} from '../js/actor-rig.js';

test('quantizeOctant snaps free angles to 8 compass directions', () => {
  assert.equal(quantizeOctant(0), 0);
  assert.equal(quantizeOctant(Math.PI / 2), 2);   // down/south
  assert.equal(quantizeOctant(Math.PI), 4);       // left
  assert.equal(quantizeOctant(-Math.PI / 2), 6);  // up (normalised)
  assert.equal(quantizeOctant(Math.PI / 4), 1);
  // anything near a boundary still returns a legal index 0..7
  for (let a = -10; a < 10; a += 0.37) {
    const o = quantizeOctant(a);
    assert.ok(o >= 0 && o < 8 && Number.isInteger(o));
  }
});

test('octantVector returns unit vectors aligned to octants', () => {
  const east = octantVector(0);
  assert.ok(Math.abs(east.x - 1) < 1e-9 && Math.abs(east.y) < 1e-9);
  const south = octantVector(2);
  assert.ok(Math.abs(south.x) < 1e-9 && Math.abs(south.y - 1) < 1e-9);
});

test('facingDepth is 1 facing down (front) and 0 facing up (back)', () => {
  assert.ok(Math.abs(facingDepth(2) - 1) < 1e-9); // down -> front
  assert.ok(Math.abs(facingDepth(6) - 0) < 1e-9); // up -> back
});

test('gaitPhase loops 0..1 and guards bad stride', () => {
  for (const d of [0, 0.3, 1.7, 12.4]) {
    const p = gaitPhase(d);
    assert.ok(p >= 0 && p < 1);
  }
  const guarded = gaitPhase(2, 0);
  assert.ok(guarded >= 0 && guarded < 1);
});

test('limbSwing alternates legs and counter-swings arms', () => {
  const s = limbSwing(0.25);
  assert.ok(Math.abs(s.legA + s.legB) < 1e-9);
  assert.ok(s.legA > 0 && s.legB < 0);
  assert.ok(s.armA < 0 && s.armB > 0);
  // quarter-cycle gives maximal swing magnitude 1
  assert.ok(Math.abs(s.legA - 1) < 1e-9);
});

test('breathe stays within 0..1', () => {
  for (let t = 0; t < 10; t += 0.5) {
    const b = breathe(t);
    assert.ok(b >= 0 && b <= 1);
  }
});

test('every actor kind has a full palette; unknown falls back to agent', () => {
  for (const kind of ['agent', 'mtf', 'engineer', 'dclass', 'raider']) {
    const p = paletteFor(kind);
    for (const key of ['body', 'head', 'arm', 'leg', 'accent']) assert.ok(p[key], kind + ' missing ' + key);
  }
  assert.equal(paletteFor('nonsense'), ACTOR_PALETTES.agent);
});

test('anomalyIdleTransform gives finite motion and treats hover vs bob vs sway', () => {
  const hover = anomalyIdleTransform('waxseraph', 3.3);
  assert.ok(Number.isFinite(hover.bobY));
  const sway = anomalyIdleTransform('nullorchard', 1.1);
  assert.ok(Number.isFinite(sway.swayX));
  assert.ok(sway.swayX !== 0 || Math.abs(Math.sin(1.1 * 0.5)) < 1e-9);
  // every profiled sprite produces a finite transform at several ticks
  for (const sprite of Object.keys(ANOMALY_IDLE_PROFILES)) {
    for (const t of [0, 2.5, 9.9]) {
      const tr = anomalyIdleTransform(sprite, t);
      for (const k of ['bobY', 'swayX', 'scalePulse', 'spin']) assert.ok(Number.isFinite(tr[k]), sprite + '.' + k);
    }
  }
  // unknown sprite falls back without throwing
  assert.ok(Number.isFinite(anomalyIdleTransform('unknown', 1).bobY));
});

test('drawActorRig renders every kind in all 8 directions against a stub canvas', () => {
  // Minimal 2D-context stub that records calls; proves the painter runs for every path.
  const calls = [];
  const ctx = new Proxy({}, {
    get(_t, prop) {
      if (prop === 'measureText') return () => ({ width: 10 });
      if (prop === 'createRadialGradient') return () => ({ addColorStop() {} });
      if (prop === 'roundRect') return () => {};
      if (prop === 'canvas') return { width: 96, height: 52 };
      return (...args) => { calls.push([String(prop), args.length]); };
    },
    set() { return true; },
  });
  let total = 0;
  for (const kind of ['agent', 'mtf', 'engineer', 'dclass', 'raider']) {
    for (let o = 0; o < 8; o++) {
      const res = drawActorRig(ctx, 100, 100, { angle: o * Math.PI / 4, kind, tick: 5, moving: true });
      assert.equal(res.octant, o);
      assert.ok(res.palette && res.palette.body);
      total += 1;
    }
  }
  assert.equal(total, 40);
  assert.ok(calls.length > 0);
});
