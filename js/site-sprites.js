/* ARCHIVE ZERO v0.8 — Procedural Underground Corridor Pixel Sprite & FX Renderer
   Style A (Risograph Archival Print × Concrete SCP Facility), ZERO external images, ZERO emojis */

const ANOMALY_PALETTES = {
  gramophone: { main: '#c9973b', accent: '#6298e8', dark: '#3d2a14' },
  clockwork: { main: '#b88832', accent: '#e5d093', dark: '#2d2116' },
  waxseraph: { main: '#f2e8d0', accent: '#e8683a', dark: '#543526' },
  mimic: { main: '#b5322e', accent: '#e88b88', dark: '#381318' },
  redshoes: { main: '#c92a35', accent: '#f5b8c2', dark: '#3a0e16' },
  stairwell: { main: '#241e2e', accent: '#e6e0f0', dark: '#0e0b14' },
  phonebooth: { main: '#287a74', accent: '#88e6de', dark: '#11302e' },
  cabinet: { main: '#54687a', accent: '#8adbd4', dark: '#1e2730' },
  ragdoll: { main: '#c8724e', accent: '#f5d2a8', dark: '#3b1d18' },
  statue: { main: '#b8ad9a', accent: '#b5322e', dark: '#463f36' },
};

function drawRect(ctx, x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

function drawCorridorArchitecture(ctx, W, H, floor, elevatorState, tick, hasFloorBreach, hasMemeticGlitch) {
  // Base archival concrete wall & floor slab
  const bgWall = hasFloorBreach ? '#2b2025' : '#262b33';
  drawRect(ctx, 0, 0, W, H, bgWall);

  // Subtle horizontal concrete panel seams
  ctx.fillStyle = hasFloorBreach ? 'rgba(181, 50, 46, 0.09)' : 'rgba(246, 241, 230, 0.045)';
  ctx.fillRect(0, 0, W, 14);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
  ctx.fillRect(0, H - 14, W, 14);
  ctx.fillStyle = hasFloorBreach ? 'rgba(181, 50, 46, 0.55)' : 'rgba(202, 169, 98, 0.28)';
  ctx.fillRect(0, H - 15, W, 1.5);

  // Blueprint vertical stanchions & overhead recessed lights
  const lightPositions = [8, 22, 35, 65, 78, 92];
  lightPositions.forEach((pct, i) => {
    const lx = (pct / 100) * W;
    // Vertical steel rib
    drawRect(ctx, lx - 1, 0, 2, H - 15, 'rgba(246, 241, 230, 0.06)');
    // Ceiling light bar
    const flicker = hasFloorBreach && ((tick + i * 3) % 9 < 3);
    const lightCol = hasFloorBreach
      ? (flicker ? '#ff4a4a' : '#7a2020')
      : (floor.damaged ? '#8c4438' : '#e7dfc8');
    drawRect(ctx, lx - 14, 2, 28, 3, lightCol);
    // Soft light cone
    const cone = ctx.createLinearGradient(lx, 5, lx, H - 14);
    cone.addColorStop(0, hasFloorBreach ? 'rgba(220, 56, 56, 0.14)' : 'rgba(246, 238, 214, 0.085)');
    cone.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = cone;
    ctx.beginPath();
    ctx.moveTo(lx - 14, 5);
    ctx.lineTo(lx + 14, 5);
    ctx.lineTo(lx + 34, H - 14);
    ctx.lineTo(lx - 34, H - 14);
    ctx.closePath();
    ctx.fill();
  });

  // Chamber doorway thresholds (aligning with L1=11, L2=30, R1=70, R2=89 on containment floors)
  if (floor.code !== 'G0' && floor.chambers) {
    floor.chambers.forEach((ch) => {
      const dx = (ch.doorX / 100) * W;
      const isAlarm = ch.anomaly && (ch.anomaly.breached || ch.anomaly.stability <= 1);
      // Door frame arch
      drawRect(ctx, dx - 13, 12, 26, H - 26, '#1a1e24');
      drawRect(ctx, dx - 11, 14, 22, H - 28, ch.doorBroken ? '#321418' : ch.doorSealed ? '#2c4c57' : '#21262e');
      // Sealed chamber door steel chevrons
      if (ch.doorSealed && !ch.doorBroken) {
        ctx.fillStyle = '#3d7c86';
        ctx.fillRect(dx - 9, 18, 18, 3);
        ctx.fillRect(dx - 9, 27, 18, 3);
        ctx.fillRect(dx - 9, 36, 18, 3);
      } else if (ch.doorBroken) {
        // Broken jagged sparks frame
        ctx.strokeStyle = '#e85d50';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(dx - 10, 16);
        ctx.lineTo(dx - 4, 26);
        ctx.lineTo(dx - 8, 38);
        ctx.moveTo(dx + 10, 18);
        ctx.lineTo(dx + 5, 29);
        ctx.lineTo(dx + 9, 41);
        ctx.stroke();
      }
      // Door status beacon above doorway
      const beaconCol = !ch.anomaly
        ? '#586270'
        : isAlarm
          ? (tick % 4 < 2 ? '#ff4242' : '#6e1919')
          : ch.doorSealed
            ? '#3cb4bd'
            : '#49a87c';
      drawRect(ctx, dx - 5, 8, 10, 3, beaconCol);
    });
  }

  // Mounted Wing Equipment (SRA / Faraday) visual pylons & blueprint field aura
  if (floor.equipment) {
    ['left', 'right'].forEach((side) => {
      const eq = floor.equipment[side];
      if (!eq) return;
      const ex = side === 'left' ? W * 0.205 : W * 0.795;
      const isSra = eq.protoId === 'sra';
      const fieldCol = eq.damaged
        ? 'rgba(181, 50, 46, 0.25)'
        : isSra
          ? 'rgba(72, 148, 232, 0.14)'
          : 'rgba(138, 92, 224, 0.14)';
      const strokeCol = eq.damaged ? '#e8504a' : isSra ? '#68b2ff' : '#b78cf5';

      // Coverage zone wash across that wing
      const wx = side === 'left' ? 8 : W * 0.61;
      const ww = W * 0.375;
      ctx.fillStyle = fieldCol;
      ctx.fillRect(wx, 10, ww, H - 25);

      // Pylon sprite
      drawRect(ctx, ex - 6, H - 34, 12, 19, '#1b2029');
      drawRect(ctx, ex - 4, H - 32, 8, 15, eq.damaged ? '#6b2222' : '#35485e');
      drawRect(ctx, ex - 2, H - 38, 4, 6, strokeCol);
      if (!eq.damaged) {
        const pulseR = 9 + (tick % 12) * 1.4;
        ctx.strokeStyle = strokeCol;
        ctx.globalAlpha = Math.max(0.08, 0.65 - (tick % 12) * 0.05);
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(ex, H - 34, pulseR, Math.PI, 0);
        ctx.stroke();
        ctx.globalAlpha = 1;
      } else if (tick % 4 < 2) {
        drawRect(ctx, ex - 5, H - 36, 3, 3, '#ffd26a');
        drawRect(ctx, ex + 3, H - 31, 2, 2, '#ff5959');
      }
    });
  }

  // Central Elevator Shaft (x = 50%)
  const shaftX = W * 0.5;
  const shaftW = 66;
  drawRect(ctx, shaftX - shaftW / 2, 0, shaftW, H, '#171a20');
  // Steel guide rails
  drawRect(ctx, shaftX - shaftW / 2 + 2, 0, 3, H, '#323a46');
  drawRect(ctx, shaftX + shaftW / 2 - 5, 0, 3, H, '#323a46');
  // Hoist cables
  drawRect(ctx, shaftX - 9, 0, 1.5, H, 'rgba(231, 201, 139, 0.35)');
  drawRect(ctx, shaftX + 8, 0, 1.5, H, 'rgba(231, 201, 139, 0.35)');

  // Elevator Cab visibility when passing or parked at this floor
  if (elevatorState) {
    const floorIdx = floor.index;
    const dist = Math.abs(elevatorState.currentFloorPos - floorIdx);
    if (dist < 0.85) {
      const offsetY = (elevatorState.currentFloorPos - floorIdx) * H;
      const cabY = 8 + offsetY;
      const cabH = H - 20;
      ctx.save();
      ctx.beginPath();
      ctx.rect(shaftX - shaftW / 2 + 5, 0, shaftW - 10, H - 2);
      ctx.clip();
      drawRect(ctx, shaftX - 24, cabY, 48, cabH, '#363d4a');
      drawRect(ctx, shaftX - 21, cabY + 4, 42, cabH - 8, '#ebe3cf');
      // Brass ceiling light inside cab
      drawRect(ctx, shaftX - 12, cabY + 5, 24, 3, '#d9a74a');
      // Cab frame trim
      ctx.strokeStyle = '#c49540';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(shaftX - 23.5, cabY + 0.5, 47, cabH - 1);
      // Passenger silhouettes inside cab
      const riders = elevatorState.riders || 0;
      for (let r = 0; r < Math.min(3, riders); r++) {
        const rx = shaftX - 10 + r * 10;
        drawRect(ctx, rx - 2, cabY + 14, 5, 5, '#2b3342');
        drawRect(ctx, rx - 3, cabY + 20, 7, 12, '#3a4a63');
      }
      ctx.restore();
    }
  }

  // Floor Elevator Lockdown Blast Shutter (Level 3 Lockdown!)
  if (floor.elevatorLockLeft > 0) {
    const sx = shaftX - shaftW / 2 + 1;
    const sw = shaftW - 2;
    drawRect(ctx, sx, 2, sw, H - 4, '#164d54');
    // Diagonal teal-ivory hazard crossbars
    ctx.save();
    ctx.beginPath();
    ctx.rect(sx, 2, sw, H - 4);
    ctx.clip();
    ctx.strokeStyle = 'rgba(210, 245, 245, 0.38)';
    ctx.lineWidth = 5;
    for (let k = -H; k < sw + H; k += 14) {
      ctx.beginPath();
      ctx.moveTo(sx + k, 2);
      ctx.lineTo(sx + k - H, H);
      ctx.stroke();
    }
    ctx.restore();
    ctx.strokeStyle = '#6fe8ee';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(sx + 1, 3, sw - 2, H - 6);
    ctx.fillStyle = '#e8ffff';
    ctx.font = 'bold 9px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`SEALED ${Math.ceil(floor.elevatorLockLeft)}s`, shaftX, H / 2 + 3);
  }

  // Corridor Bulkhead Blast Gates (Level 2 Lockdown: x=43.5% left, x=56.5% right)
  if (floor.bulkheads) {
    [
      { key: 'left', pct: 43.5 },
      { key: 'right', pct: 56.5 },
    ].forEach(({ key, pct }) => {
      const gate = floor.bulkheads[key];
      if (!gate) return;
      const gx = (pct / 100) * W;
      // Overhead steel gate housing
      drawRect(ctx, gx - 7, 0, 14, 8, '#3b424d');
      drawRect(ctx, gx - 4, 2, 8, 3, gate.broken ? '#ff4242' : gate.closed ? '#e8b648' : '#4ca688');

      if (gate.closed && !gate.broken) {
        // Heavy slammed blast bulkhead door
        drawRect(ctx, gx - 6, 8, 12, H - 22, '#2d3540');
        drawRect(ctx, gx - 4, 10, 8, H - 26, '#c79232');
        // Hazard stripes on door
        ctx.fillStyle = '#1d1c21';
        for (let sy = 12; sy < H - 18; sy += 8) {
          ctx.fillRect(gx - 4, sy, 8, 4);
        }
        // Steel bolts & rim
        ctx.strokeStyle = '#f2e8cf';
        ctx.lineWidth = 1;
        ctx.strokeRect(gx - 5.5, 8.5, 11, H - 23);

        // Gate HP bar if damaged
        if (gate.hp < gate.maxHp) {
          const pctHp = Math.max(0, gate.hp / gate.maxHp);
          drawRect(ctx, gx - 14, 2, 28, 4, 'rgba(0,0,0,0.75)');
          drawRect(ctx, gx - 13, 3, 26 * pctHp, 2, pctHp < 0.35 ? '#ff4a4a' : '#e7c98b');
        }
      } else if (gate.broken) {
        // Torn bulkhead wreckage
        drawRect(ctx, gx - 5, 8, 10, 10, '#5a2424');
        drawRect(ctx, gx - 6, H - 20, 12, 6, '#5a2424');
        if (tick % 5 < 2) {
          drawRect(ctx, gx - 2, 16, 3, 3, '#ffd26a');
        }
      }
    });
  }

  // Memetic Corridor Ink-Misregistration Glitch Overlay
  if (hasMemeticGlitch) {
    ctx.save();
    for (let g = 0; g < 4; g++) {
      const gy = ((tick * 13 + g * 17) % (H - 10));
      const gx = ((tick * 37 + g * 211) % (W - 90));
      ctx.fillStyle = g % 2 === 0 ? 'rgba(181, 50, 46, 0.24)' : 'rgba(138, 63, 192, 0.22)';
      ctx.fillRect(gx, gy, 70 + (g * 19), 3);
    }
    ctx.restore();
  }
}

function drawPersonnelSprite(ctx, px, py, actor, tick) {
  const moving = actor.state === 'moving';
  const bob = moving ? (tick % 4 < 2 ? -1.5 : 0.5) : 0;
  const y = py + bob;
  const isMtf = actor.kind === 'mtf';
  const isDclass = actor.kind === 'dclass';
  const hasEgo = Boolean(actor.equippedEgo);

  // Ground shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
  ctx.beginPath();
  ctx.ellipse(px, py + 15, 7, 2.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // E.G.O radiant aura behind armed agents
  if (hasEgo) {
    ctx.strokeStyle = 'rgba(241, 194, 83, 0.85)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(px, y + 3, 11, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Legs (animated stride)
  const legOff = moving ? (tick % 4 < 2 ? 2 : -2) : 0;
  const legCol = isMtf ? '#1d2430' : isDclass ? '#8c3d19' : '#1f2836';
  drawRect(ctx, px - 3 - legOff * 0.5, y + 8, 2.5, 6, legCol);
  drawRect(ctx, px + 0.5 + legOff * 0.5, y + 8, 2.5, 6, legCol);

  // Torso
  const bodyCol = isMtf ? '#263447' : isDclass ? '#d96b27' : '#32527a';
  drawRect(ctx, px - 4.5, y - 1, 9, 10, bodyCol);
  if (isMtf) {
    // Tactical vest + rifle
    drawRect(ctx, px - 3.5, y + 1, 7, 5, '#465d7a');
    const dir = actor.facing || 1;
    drawRect(ctx, px + dir * 3, y + 3, dir * 8, 2.5, '#d5dde8');
  } else if (isDclass) {
    // White jumpsuit stripe
    drawRect(ctx, px - 3, y + 2, 6, 2, '#f4efe4');
  } else {
    // Foundation lab/agent tie & badge
    drawRect(ctx, px - 1, y, 2, 6, '#e7dfc8');
    if (hasEgo) {
      const dir = actor.facing || 1;
      drawRect(ctx, px + dir * 4, y - 2, dir * 7, 3, '#f1c253');
    }
  }

  // Head / Helmet
  if (isMtf) {
    drawRect(ctx, px - 4, y - 8, 8, 7, '#1b2430');
    drawRect(ctx, px + (actor.facing < 0 ? -3 : 0), y - 6, 4, 2.5, '#68e8f5');
  } else {
    drawRect(ctx, px - 3.5, y - 8, 7, 7, '#f0d5b8');
    drawRect(ctx, px - 4, y - 9, 8, 2.5, isDclass ? '#423228' : '#231e2b');
  }

  // Compact overhead SAN micro-bar
  const sanPct = Math.max(0, Math.min(1, (actor.san ?? 100) / (actor.maxSan || 100)));
  drawRect(ctx, px - 9, y - 14, 18, 3, 'rgba(0,0,0,0.7)');
  drawRect(ctx, px - 8, y - 13, 16 * sanPct, 1.5, sanPct < 0.35 ? '#ff4d4d' : sanPct < 0.65 ? '#e7b54a' : '#4cc793');

  // Blocked by gate indicator
  if (actor.blockedByGate) {
    ctx.fillStyle = '#ff6b6b';
    ctx.font = 'bold 8px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText('BLOCKED', px, y - 17);
  }
}

function drawBreachEntitySprite(ctx, px, py, breach, tick) {
  const pal = ANOMALY_PALETTES[breach.sprite] || ANOMALY_PALETTES.statue;
  const cloaked = breach.domain === 'antimeme' && !breach.revealed;
  const hover = Math.sin(tick * 0.45) * 2;
  const y = py + hover;

  ctx.save();
  if (cloaked) {
    // Ghostly barely-perceptible antimeme static silhouette!
    ctx.globalAlpha = 0.14 + (tick % 6 === 0 ? 0.08 : 0);
  }

  // Menacing crimson ground ring
  ctx.strokeStyle = cloaked ? 'rgba(104, 224, 214, 0.45)' : 'rgba(235, 58, 58, 0.85)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.ellipse(px, py + 14, 12 + (tick % 4), 4, 0, 0, Math.PI * 2);
  ctx.stroke();

  // Memetic risograph double-vision offset
  if (breach.domain === 'memetic' && !cloaked) {
    ctx.globalAlpha = 0.45;
    drawRect(ctx, px - 9 + (tick % 3 - 1) * 3, y - 12, 16, 22, '#6298e8');
    drawRect(ctx, px - 5 - (tick % 3 - 1) * 3, y - 10, 16, 22, '#e5484d');
    ctx.globalAlpha = 1;
  }

  // Distinct pixel silhouette by domain/sprite
  if (breach.sprite === 'waxseraph') {
    // Winged fiery seraph
    drawRect(ctx, px - 14, y - 8, 8, 12, pal.main);
    drawRect(ctx, px + 6, y - 8, 8, 12, pal.main);
    drawRect(ctx, px - 5, y - 12, 10, 24, pal.main);
    drawRect(ctx, px - 3, y - 16, 6, 5, pal.accent);
  } else if (breach.sprite === 'gramophone' || breach.sprite === 'clockwork') {
    // Floating brass anomaly core + orbiting shards
    drawRect(ctx, px - 7, y - 8, 14, 14, pal.dark);
    drawRect(ctx, px - 5, y - 6, 10, 10, pal.main);
    drawRect(ctx, px - 2, y - 3, 4, 4, pal.accent);
    const orbitX = Math.cos(tick * 0.5) * 12;
    drawRect(ctx, px + orbitX - 2, y - 10, 4, 4, pal.accent);
  } else {
    // Humanoid/monstrous concrete/mimic/ragdoll stalker
    drawRect(ctx, px - 6, y - 12, 12, 10, pal.main);
    drawRect(ctx, px - 8, y - 2, 16, 14, pal.dark);
    drawRect(ctx, px - 5, y, 10, 10, pal.main);
    // Glowing eyes
    drawRect(ctx, px - 4, y - 9, 3, 3, pal.accent);
    drawRect(ctx, px + 1, y - 9, 3, 3, pal.accent);
  }

  ctx.restore();

  // Revealed Antimeme teal sonar lock reticle
  if (breach.domain === 'antimeme' && breach.revealed) {
    ctx.strokeStyle = '#5ee8dc';
    ctx.lineWidth = 1.4;
    ctx.strokeRect(px - 14, y - 16, 28, 32);
  }

  // Overhead Suppression Progress Bar & Name Tag
  if (!cloaked) {
    const supPct = Math.max(0, Math.min(1, (breach.suppressProgress || 0) / 100));
    drawRect(ctx, px - 18, y - 21, 36, 4.5, 'rgba(16, 10, 18, 0.88)');
    drawRect(ctx, px - 17, y - 20, 34 * (1 - supPct), 2.5, '#ff4747');
    if (supPct > 0) {
      drawRect(ctx, px - 17 + 34 * (1 - supPct), y - 20, 34 * supPct, 2.5, '#59d6a0');
    }
    ctx.fillStyle = '#fff3f0';
    ctx.font = 'bold 8.5px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(breach.shortName || 'BREACH', px, y - 24);
  } else {
    ctx.fillStyle = 'rgba(130, 232, 224, 0.72)';
    ctx.font = 'bold 8px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText('??? [隐身]', px, y - 18);
  }
}

function drawCorridorFx(ctx, W, H, fxList, now) {
  fxList.forEach((fx) => {
    const age = (now - fx.startAt) / fx.duration;
    if (age < 0 || age > 1) return;
    const alpha = 1 - age;

    if (fx.type === 'beam') {
      const x1 = (fx.x1 / 100) * W;
      const x2 = (fx.x2 / 100) * W;
      const y = H - 24;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = fx.color || '#f1c253';
      ctx.lineWidth = fx.width || 2.5;
      ctx.beginPath();
      ctx.moveTo(x1, y);
      ctx.lineTo(x2, y + (Math.random() - 0.5) * 4);
      ctx.stroke();
      ctx.restore();
    } else if (fx.type === 'sparks') {
      const sx = (fx.x / 100) * W;
      const sy = H - 24;
      ctx.save();
      ctx.globalAlpha = alpha;
      for (let i = 0; i < 6; i++) {
        const ang = (i / 6) * Math.PI * 2 + fx.seed;
        const r = age * 22;
        drawRect(ctx, sx + Math.cos(ang) * r, sy + Math.sin(ang) * r * 0.6, 3, 3, i % 2 === 0 ? '#ffd875' : '#ff5247');
      }
      ctx.restore();
    } else if (fx.type === 'shockwave') {
      const sx = (fx.x / 100) * W;
      const rx = age * W * 0.45;
      ctx.save();
      ctx.globalAlpha = alpha * 0.85;
      ctx.strokeStyle = fx.color || '#5da8ff';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(sx, H / 2, Math.max(6, rx), H * 0.46, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    } else if (fx.type === 'sonar') {
      const rx = age * W * 0.95;
      ctx.save();
      ctx.globalAlpha = alpha * 0.9;
      ctx.fillStyle = 'rgba(42, 198, 186, 0.14)';
      ctx.fillRect(W / 2 - rx / 2, 0, rx, H);
      ctx.strokeStyle = '#6cf2e4';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(W / 2 - rx / 2, 0);
      ctx.lineTo(W / 2 - rx / 2, H);
      ctx.moveTo(W / 2 + rx / 2, 0);
      ctx.lineTo(W / 2 + rx / 2, H);
      ctx.stroke();
      ctx.restore();
    }
  });
}

export function renderFloorCorridor(canvas, { floor, actors = [], breaches = [], elevatorState = null, fxList = [], tick = 0, now = performance.now() }) {
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const W = canvas.width;
  const H = canvas.height;

  const hasFloorBreach = breaches.length > 0;
  const hasMemeticGlitch = breaches.some((b) => b.domain === 'memetic');

  drawCorridorArchitecture(ctx, W, H, floor, elevatorState, tick, hasFloorBreach, hasMemeticGlitch);

  // Draw corridor personnel actors (skip those currently inside elevator or inside chamber fieldwork)
  actors.forEach((actor) => {
    if (actor.state === 'elevator_ride' || actor.state === 'fieldwork' || actor.state === 'resting' || actor.state === 'dead') return;
    const px = (actor.x / 100) * W;
    drawPersonnelSprite(ctx, px, H - 29, actor, tick);
  });

  // Draw roaming breached anomalies in corridor (only once they've broken out of their chamber!)
  breaches.forEach((b) => {
    if (b.phase !== 'corridor') return;
    const px = (b.x / 100) * W;
    drawBreachEntitySprite(ctx, px, H - 28, b, tick);
  });

  // Draw live corridor FX (combat beams, door sparks, shockwaves, sonar pulses)
  if (fxList.length > 0) {
    drawCorridorFx(ctx, W, H, fxList, now);
  }
}
