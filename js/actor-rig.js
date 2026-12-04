/* ARCHIVE ZERO — RimWorld-style 8-direction top-down actor rig.
   Zero dependencies, zero external images, zero emojis.
   Pure geometry helpers (exported, Node-testable) + a canvas painter.
   A humanoid is split into parts (head, torso, two arms, two legs) that are
   projected top-down and swung with a gait cycle while walking. */

/* ---------- pure math (unit-testable, no canvas) ---------- */

/* Quantize a free angle (radians) to one of 8 compass directions.
   0 = facing right/east, PI/2 = facing down/south (screen +y is down). */
export function quantizeOctant(angle) {
  const step = Math.PI / 4;
  let idx = Math.round((Number(angle) || 0) / step) % 8;
  if (idx < 0) idx += 8;
  return idx;
}

/* Unit facing vector for an octant (screen space: +x right, +y down). */
export function octantVector(octant) {
  const a = octant * (Math.PI / 4);
  return { x: Math.cos(a), y: Math.sin(a) };
}

/* How far the character is turned away from the camera (0 = facing down/front,
   1 = facing up/back). Used to flip head features and depth-order limbs. */
export function facingDepth(octant) {
  const a = octant * (Math.PI / 4);
  return (Math.sin(a) + 1) / 2; // sin: +1 at down(2), -1 at up(6)
}

/* Gait phase from distance travelled; returns 0..1 looping. Stride in tiles. */
export function gaitPhase(distance, stride = 0.6) {
  if (!Number.isFinite(stride) || stride <= 0) stride = 0.6;
  const p = (Number(distance) || 0) / stride;
  return p - Math.floor(p);
}

/* Leg/arm swing offsets in the walking cycle.
   Returns { legA, legB, armA, armB } in -1..1 (fore/aft). */
export function limbSwing(phase) {
  const s = Math.sin(phase * Math.PI * 2);
  return { legA: s, legB: -s, armA: -s * 0.8, armB: s * 0.8 };
}

/* Idle breathing offset 0..1. */
export function breathe(tick, rate = 1.6) {
  return (Math.sin(tick * rate) + 1) / 2;
}

/* Per-kind palette: flat risograph inks with a dark ink outline. */
export const ACTOR_PALETTES = {
  agent:    { body: '#315785', bodyHi: '#41689a', head: '#f2d6b6', accent: '#2a2333', hair: '#262130', arm: '#3a5e8a', leg: '#232a3a' },
  mtf:      { body: '#203047', bodyHi: '#2d425f', head: '#1c2633', accent: '#68e8f5', hair: '#141b26', arm: '#28394f', leg: '#161f2c' },
  engineer: { body: '#bd8a2f', bodyHi: '#d6a546', head: '#f2d6b6', accent: '#f1c253', hair: '#5a4324', arm: '#a97a29', leg: '#3a2f1d' },
  dclass:   { body: '#e06c28', bodyHi: '#f28542', head: '#f2d6b6', accent: '#4a382c', hair: '#4a382c', arm: '#c85e20', leg: '#5a3a22' },
  scientist:{ body: '#5a6b7a', bodyHi: '#6f8194', head: '#f2d6b6', accent: '#8fb0c4', hair: '#3a2f28', arm: '#4e5d6a', leg: '#2f3942' },
  raider:   { body: '#333d32', bodyHi: '#455040', head: '#252925', accent: '#b8322c', hair: '#121412', arm: '#3a4537', leg: '#1e241c' },
};

export function paletteFor(kind) {
  return ACTOR_PALETTES[kind] || ACTOR_PALETTES.agent;
}

/* ---------- canvas painter ---------- */

function torsoShape(ctx, w, h, r) {
  ctx.beginPath();
  if (ctx.roundRect) { ctx.roundRect(-w / 2, -h / 2, w, h, r); return; }
  ctx.rect(-w / 2, -h / 2, w, h);
}

/* Draw a humanoid actor at (px,py) in pixels. angle in radians.
   options: { angle, kind, state, tick, moving, scale } */
export function drawActorRig(ctx, px, py, options = {}) {
  const kind = options.kind || 'agent';
  const pal = paletteFor(kind);
  const angle = Number(options.angle) || 0;
  const tick = Number(options.tick) || 0;
  const moving = options.moving !== undefined
    ? Boolean(options.moving)
    : (options.state === 'moving' || options.state === 'building');
  const scale = options.scale || 1;
  const octant = quantizeOctant(angle);
  const depth = facingDepth(octant);
  const facing = octantVector(octant);

  const phase = moving ? gaitPhase(tick * 0.16) : 0;
  const swing = moving ? limbSwing(phase) : { legA: 0, legB: 0, armA: 0, armB: 0 };
  const breath = moving ? 0 : breathe(tick);

  ctx.save();
  ctx.translate(px, py);
  ctx.scale(scale, scale);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  const ink = '#1b1a20';

  // Proportions (in px at scale 1, tuned for a 36px tile): small head, wide shoulders,
  // narrow hips, legs hanging from the hips, arms from the shoulders. RimWorld read.
  const headR = 4.8;
  const shoulderW = 15;     // full shoulder span
  const hipW = 9;           // full hip span
  const torsoH = 11;
  const legLen = 7.5;
  const armLen = 8;
  const torsoTop = -torsoH * 0.5;      // torso top (shoulders) y
  const torsoBot = torsoH * 0.5;       // torso bottom (hips) y

  // Which screen-side reads as "front". Facing down => front visible; up => back.
  const front = depth <= 0.5;
  // Lateral axis (screen-space) across the body: when facing up/down the shoulders span x;
  // when facing left/right they span y. Use the perpendicular-to-facing axis.
  const perpX = -facing.y, perpY = facing.x;

  // ---- Legs ----
  const hipHalf = hipW * 0.5;
  const legs = [ { sw: swing.legA, side: 1 }, { sw: swing.legB, side: -1 } ];
  for (const leg of legs) {
    const hipX = perpX * hipHalf * leg.side;
    const hipY = torsoBot - 1 + perpY * hipHalf * leg.side * 0.3;
    // swing moves the foot along the facing axis (fore/aft); a lateral splay keeps legs apart
    const fore = leg.sw * legLen * 0.7;
    const footX = hipX + facing.x * fore + facing.x * legLen * 0.45;
    const footY = hipY + facing.y * fore + facing.y * legLen * 0.45;
    ctx.strokeStyle = ink; ctx.lineWidth = 5.2;
    ctx.beginPath(); ctx.moveTo(hipX, hipY); ctx.lineTo(footX, footY); ctx.stroke();
    ctx.strokeStyle = pal.leg; ctx.lineWidth = 3.2;
    ctx.beginPath(); ctx.moveTo(hipX, hipY); ctx.lineTo(footX, footY); ctx.stroke();
  }

  // ---- Arms ----
  const shoulderHalf = shoulderW * 0.5 - 1.5;
  const arms = [ { sw: swing.armA, side: 1 }, { sw: swing.armB, side: -1 } ];
  const drawArm = (arm) => {
    const shX = perpX * shoulderHalf * arm.side;
    const shY = torsoTop + 2 + perpY * shoulderHalf * arm.side * 0.3;
    const fore = arm.sw * armLen * 0.8;
    const handX = shX + facing.x * fore + facing.x * armLen * 0.35 + perpX * arm.side * 1.2;
    const handY = shY + facing.y * fore + facing.y * armLen * 0.35 + perpY * arm.side * 1.2;
    ctx.strokeStyle = ink; ctx.lineWidth = 4.6;
    ctx.beginPath(); ctx.moveTo(shX, shY); ctx.lineTo(handX, handY); ctx.stroke();
    ctx.strokeStyle = pal.arm; ctx.lineWidth = 2.8;
    ctx.beginPath(); ctx.moveTo(shX, shY); ctx.lineTo(handX, handY); ctx.stroke();
    // hand only visible on the near/fore side
    ctx.fillStyle = pal.head;
    ctx.beginPath(); ctx.arc(handX, handY, 1.9, 0, Math.PI * 2); ctx.fill();
  };
  const armsBehind = depth > 0.55;
  if (armsBehind) arms.forEach(drawArm);

  // ---- Torso (shoulder taper to hip) ----
  const breatheScale = moving ? 0 : breath;
  ctx.save();
  ctx.rotate(angle * 0.06);
  ctx.beginPath();
  const shTop = torsoTop - breatheScale * 0.6;
  ctx.moveTo(-shoulderW / 2, shTop);
  ctx.lineTo(shoulderW / 2, shTop);
  ctx.lineTo(hipW / 2, torsoBot);
  ctx.lineTo(-hipW / 2, torsoBot);
  ctx.closePath();
  ctx.fillStyle = pal.body; ctx.fill();
  ctx.strokeStyle = ink; ctx.lineWidth = 1.8; ctx.stroke();
  // collar / shoulder highlight
  ctx.fillStyle = pal.bodyHi; ctx.globalAlpha = 0.45;
  ctx.fillRect(-shoulderW / 2 + 1.5, shTop + 1, shoulderW - 3, 2.4);
  ctx.globalAlpha = 1;
  // per-kind chest marker (only visible when front-facing)
  if (front) {
    if (kind === 'mtf') { ctx.fillStyle = pal.accent; ctx.fillRect(-2, shTop + 3, 4, 5); }
    else if (kind === 'engineer') { ctx.fillStyle = '#d7dde0'; ctx.fillRect(-2.4, shTop + 3.5, 4.8, 3.6); }
    else if (kind === 'dclass') { ctx.fillStyle = '#f6efe0'; ctx.fillRect(-4, shTop + 3.5, 8, 1.6); }
    else if (kind === 'raider') { ctx.strokeStyle = pal.accent; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(-3, shTop + 4); ctx.lineTo(1, shTop + 7); ctx.lineTo(-3, shTop + 10); ctx.stroke(); }
  }
  ctx.restore();

  if (!armsBehind) arms.forEach(drawArm);

  // ---- Neck + Head ----
  const headX = facing.x * 1.2;
  const headY = torsoTop - headR + 0.5 + facing.y * 0.8;
  ctx.fillStyle = pal.head; ctx.strokeStyle = ink; ctx.lineWidth = 1.7;
  ctx.beginPath(); ctx.arc(headX, headY, headR, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

  if (kind === 'mtf') {
    ctx.fillStyle = '#1c2633';
    ctx.beginPath(); ctx.arc(headX, headY, headR, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    if (front) { ctx.fillStyle = pal.accent; ctx.fillRect(headX - headR * 0.7, headY - 1.1, headR * 1.4, 2.2); }
    else { ctx.fillStyle = '#10161f'; ctx.beginPath(); ctx.arc(headX, headY, headR * 0.5, 0, Math.PI * 2); ctx.fill(); }
  } else if (kind === 'raider') {
    ctx.fillStyle = '#252925';
    ctx.beginPath(); ctx.arc(headX, headY, headR, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    if (front) {
      ctx.fillStyle = '#e5534b';
      ctx.fillRect(headX - 2.2, headY - 1.8, 1.9, 1.7);
      ctx.fillRect(headX + 0.4, headY - 1.8, 1.9, 1.7);
    }
  } else if (kind === 'engineer') {
    ctx.fillStyle = pal.accent; // hard hat
    ctx.beginPath(); ctx.arc(headX, headY - 0.4, headR + 0.3, Math.PI, Math.PI * 2); ctx.fill();
    ctx.fillRect(headX - headR - 0.3, headY - 0.6, (headR + 0.3) * 2, 1.6);
  } else {
    // hair cap: front-facing shows a face below the cap; back-facing is all hair
    if (front) {
      ctx.fillStyle = pal.hair;
      ctx.beginPath(); ctx.arc(headX, headY - 0.8, headR, Math.PI, Math.PI * 2); ctx.fill();
    } else {
      ctx.fillStyle = pal.hair;
      ctx.beginPath(); ctx.arc(headX, headY, headR, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
  }

  ctx.restore();
  return { octant, depth, phase, palette: pal };
}

/* ---------- anomaly idle motion (world layer) ---------- */

/* Per-sprite idle profile for world-layer anomalies. */
export const ANOMALY_IDLE_PROFILES = {
  waxseraph:  { hover: 1, amp: 2.6, rate: 0.7,  spin: 0 },
  inkmoth:    { hover: 1, amp: 3.2, rate: 1.4,  spin: 0 },
  clockwork:  { bob: 1,  amp: 0.9, rate: 1.1,  spin: 0.6 },
  gramophone: { bob: 1,  amp: 0.6, rate: 0.9,  spin: 0.5 },
  statue:     { bob: 1,  amp: 0.5, rate: 0.6,  spin: 0 },
  wirewight:  { sway: 1, amp: 1.4, rate: 0.8,  spin: 0 },
  nullorchard:{ sway: 1, amp: 0.9, rate: 0.5,  spin: 0 },
  saintbell:  { bob: 1,  amp: 0.7, rate: 0.7,  spin: 0 },
  cindersaint:{ bob: 1,  amp: 1.0, rate: 0.9,  spin: 0 },
  mimic:      { sway: 1, amp: 0.7, rate: 1.6,  spin: 0 },
  redshoes:   { bob: 1,  amp: 0.5, rate: 1.0,  spin: 0 },
  phonebooth: { bob: 1,  amp: 0.4, rate: 0.6,  spin: 0 },
  cabinet:    { bob: 1,  amp: 0.35,rate: 0.5,  spin: 0 },
  ragdoll:    { sway: 1, amp: 1.2, rate: 0.7,  spin: 0 },
  stairwell:  { bob: 1,  amp: 0.3, rate: 0.4,  spin: 0 },
  reddocket:  { bob: 1,  amp: 0.5, rate: 0.8,  spin: 0 },
};

/* Compute idle transform for an anomaly silhouette at time tick. */
export function anomalyIdleTransform(sprite, tick) {
  const p = ANOMALY_IDLE_PROFILES[sprite] || { bob: 1, amp: 0.5, rate: 0.6, spin: 0 };
  const t = (Number(tick) || 0) * (p.rate || 0.6);
  const wave = Math.sin(t);
  const bobY = p.hover ? wave * (p.amp || 1) : (p.bob ? wave * (p.amp || 0.5) : 0);
  const swayX = p.sway ? wave * (p.amp || 1) : 0;
  const scalePulse = 1 + wave * 0.015;
  const spin = p.spin ? t * p.spin : 0;
  return { bobY, swayX, scalePulse, spin };
}
