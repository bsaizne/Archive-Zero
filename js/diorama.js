/* Procedural 84x44 Multiverse Pixel-Art Containment Diorama + 5 Dynamic Weather FX */

const W = 84;
const H = 44;

function seededRand(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function hashStr(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

const SKY_PALETTES = {
  clear: ['#5b86c5', '#8fb6e2', '#c8dff2', '#e7d8c5'],
  dusk: ['#24122b', '#4d1a34', '#8f2934', '#c94c38'],
  rain: ['#172133', '#23354c', '#304c63', '#43697a'],
  aurora: ['#121d2d', '#193545', '#255c5f', '#428c74'],
  embers: ['#1d0e14', '#3b1518', '#6e211b', '#a83c1c'],
};

const GROUND_PALETTES = {
  old: { base: '#9e907c', alt: '#8d7f6c', road: '#6d6255', edge: '#b5a793', lamp: '#ffd470' },
  arcane: { base: '#5f7e63', alt: '#506e54', road: '#7b7467', edge: '#89a888', lamp: '#8ef5d4' },
  cyber: { base: '#343647', alt: '#2a2c3b', road: '#222431', edge: '#4a4e68', lamp: '#54f0ff' },
  void: { base: '#484357', alt: '#3d384b', road: '#2e2a3b', edge: '#696080', lamp: '#df9eff' },
};

function px(ctx, x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.floor(x), Math.floor(y), Math.floor(w), Math.floor(h));
}

function drawSky(ctx, weather, tick) {
  const pal = SKY_PALETTES[weather] || SKY_PALETTES.clear;
  px(ctx, 0, 0, W, 3, pal[0]);
  px(ctx, 0, 3, W, 3, pal[1]);
  px(ctx, 0, 6, W, 3, pal[2]);
  px(ctx, 0, 9, W, 2, pal[3]);

  if (weather === 'clear') {
    const cx = Math.floor((tick * 0.25) % (W + 18)) - 12;
    px(ctx, cx, 2, 9, 2, '#f5f2ea');
    px(ctx, cx + 2, 1, 5, 1, '#ffffff');
    const cx2 = Math.floor((tick * 0.16 + 44) % (W + 16)) - 10;
    px(ctx, cx2, 4, 7, 2, '#eef1f6');
  } else if (weather === 'dusk') {
    // Crimson Blood Moon
    px(ctx, 64, 1, 7, 7, '#d93d3d');
    px(ctx, 65, 2, 5, 5, '#ff6a5c');
    px(ctx, 66, 2, 2, 2, '#ffb4a2');
    // Stars
    const starCoords = [[8, 2], [20, 4], [34, 1], [50, 3], [77, 2]];
    starCoords.forEach(([sx, sy], i) => {
      if ((Math.floor(tick / 8) + i) % 3 !== 0) px(ctx, sx, sy, 1, 1, '#ffd9cc');
    });
  } else if (weather === 'aurora') {
    // Shimmering pixel aurora ribbons
    for (let x = 0; x < W; x += 2) {
      const wave = Math.sin(x * 0.14 + tick * 0.12) * 2.2;
      const y = Math.floor(3 + wave);
      px(ctx, x, y, 2, 2, (x + Math.floor(tick / 2)) % 6 === 0 ? '#a7ffdf' : '#4ee6b8');
      px(ctx, x, y + 2, 2, 1, '#8c7aff');
    }
  } else if (weather === 'embers') {
    // Smoky red sky flicker
    for (let i = 0; i < 6; i++) {
      const sx = (i * 15 + Math.floor(tick * 0.3)) % W;
      px(ctx, sx, 2 + (i % 3), 5, 2, '#2d0f13');
    }
  }
}

function drawGround(ctx, realm, seed, weather) {
  const gp = GROUND_PALETTES[realm] || GROUND_PALETTES.old;
  const rand = seededRand(seed);
  px(ctx, 0, 11, W, H - 11, gp.base);

  // Subtle dithered ground tiles
  for (let y = 12; y < H; y += 2) {
    for (let x = 0; x < W; x += 3) {
      const r = rand();
      if (r > 0.62) px(ctx, x, y, 2, 1, gp.alt);
      else if (r < 0.08) px(ctx, x, y, 1, 1, gp.edge);
    }
  }

  // 45-degree diagonal path (signature depth trick from 100bcards)
  for (let i = 0; i < 36; i++) {
    const rx = i * 1.4 - 6;
    const ry = 24 + i * 0.65;
    px(ctx, rx, ry, 10, 4, gp.road);
    if (i % 3 === 0) px(ctx, rx + 2, ry + 1, 2, 1, gp.edge);
  }

  // Wet neon reflection in rain
  if (weather === 'rain') {
    px(ctx, 18, 35, 7, 1, '#58e1ff');
    px(ctx, 56, 38, 6, 1, '#c37dff');
  }
}

function drawArchitecture(ctx, realm, weather, tick) {
  const lit = weather === 'dusk' || weather === 'rain' || weather === 'embers' || weather === 'aurora';
  const winColor = realm === 'cyber'
    ? ((Math.floor(tick / 6) % 2 === 0) ? '#55f2ff' : '#ff6ec7')
    : (lit ? '#ffbe55' : '#433845');

  if (realm === 'old') {
    // Stone castle keep on left + iron lantern posts + round trees
    px(ctx, 6, 8, 16, 15, '#7c6f65');
    px(ctx, 6, 6, 3, 2, '#7c6f65');
    px(ctx, 12, 6, 4, 2, '#7c6f65');
    px(ctx, 19, 6, 3, 2, '#7c6f65');
    px(ctx, 18, 9, 4, 14, '#5e534b'); // side shadow
    px(ctx, 9, 12, 3, 4, winColor);
    px(ctx, 14, 12, 2, 3, winColor);
    px(ctx, 6, 23, 17, 2, 'rgba(20,14,22,0.32)');

    // Bell tower / chapel on right
    px(ctx, 61, 7, 15, 16, '#87786a');
    px(ctx, 65, 3, 7, 4, '#6a5b4e');
    px(ctx, 68, 1, 1, 2, '#d8b46a');
    px(ctx, 67, 11, 3, 5, winColor);
    px(ctx, 61, 23, 16, 2, 'rgba(20,14,22,0.32)');

    // Trees in midground
    [28, 36, 51].forEach((tx) => {
      px(ctx, tx, 13, 6, 5, '#4c7a49');
      px(ctx, tx + 1, 12, 4, 2, '#6ea264');
      px(ctx, tx + 2, 18, 2, 3, '#5c4636');
    });
  } else if (realm === 'arcane') {
    // Mossy crystal spire left
    px(ctx, 8, 5, 10, 18, '#5b6673');
    px(ctx, 10, 2, 6, 3, '#728091');
    px(ctx, 12, 8, 2, 7, '#7cf7d4'); // glowing rune strip
    px(ctx, 8, 23, 11, 2, 'rgba(15,24,20,0.34)');

    // Giant glowing mushroom / crystal tree right
    px(ctx, 60, 11, 16, 6, '#3c8577');
    px(ctx, 63, 9, 10, 3, '#62ba9f');
    px(ctx, 66, 17, 4, 7, '#877564');
    px(ctx, 64, 13, 2, 1, '#c8fff0');
    px(ctx, 71, 12, 2, 1, '#c8fff0');

    // Floating crystals
    const bob = Math.round(Math.sin(tick * 0.18));
    px(ctx, 30, 10 + bob, 3, 5, '#89f5dc');
    px(ctx, 52, 9 - bob, 3, 5, '#b694ff');
  } else if (realm === 'cyber') {
    // Brutalist cyber towers + neon billboards + utility poles
    px(ctx, 5, 4, 17, 19, '#2b2d42');
    px(ctx, 19, 4, 3, 19, '#1b1d2e');
    for (let wy = 7; wy <= 19; wy += 4) {
      px(ctx, 8, wy, 3, 2, winColor);
      px(ctx, 13, wy, 3, 2, '#ff6ec7');
    }
    // Holo billboard
    px(ctx, 25, 8, 11, 7, '#19293d');
    px(ctx, 26, 9, 9, 5, (Math.floor(tick / 8) % 2 === 0) ? '#3de4f7' : '#a46bff');
    px(ctx, 29, 15, 2, 7, '#454a63');

    // Server rack right
    px(ctx, 59, 6, 18, 17, '#272a3c');
    px(ctx, 61, 9, 14, 2, '#53f3ff');
    px(ctx, 61, 13, 10, 2, '#ff5992');
    px(ctx, 61, 17, 12, 2, '#53f3ff');

    // Utility poles foreground
    [13, 66, 73].forEach((ux) => {
      px(ctx, ux, 25, 1, 11, '#584c4b');
      px(ctx, ux - 2, 26, 5, 1, '#584c4b');
    });
  } else {
    // Deep Void: Star monoliths & containment dome
    px(ctx, 9, 4, 9, 19, '#252035');
    px(ctx, 12, 6, 3, 14, '#c084ff');
    px(ctx, 13, 8, 1, 10, '#f5d9ff');

    // Bio-containment dome right
    px(ctx, 57, 13, 20, 10, '#5a637d');
    px(ctx, 60, 10, 14, 4, '#7989ab');
    px(ctx, 62, 14, 10, 5, '#9ee6ff');
    px(ctx, 64, 15, 4, 2, '#e3fbff');

    // Crater rings
    px(ctx, 26, 21, 7, 3, '#342f45');
    px(ctx, 49, 25, 6, 2, '#342f45');
  }
}

function drawEntity(ctx, sprite, tick, breached) {
  const bob = Math.round(Math.sin(tick * 0.22) * 0.6);
  const cx = 38;
  const cy = 20 + bob;

  // Ground shadow
  px(ctx, cx - 1, 33, 10, 2, 'rgba(18, 14, 22, 0.38)');

  if (sprite === 'bellkeeper') {
    // Hooded cloak + brass lantern
    px(ctx, cx, cy, 8, 7, '#342b38');
    px(ctx, cx + 1, cy + 2, 6, 4, '#f0d8be');
    px(ctx, cx + 2, cy + 3, 1, 1, '#221b25');
    px(ctx, cx + 5, cy + 3, 1, 1, '#221b25');
    px(ctx, cx, cy + 7, 8, 6, '#5c4938');
    px(ctx, cx + 2, cy + 8, 4, 4, '#8a6b49');
    // Brass lantern glowing
    px(ctx, cx + 9, cy + 6, 3, 4, '#f2c14e');
    px(ctx, cx + 10, cy + 7, 1, 2, '#fff9d6');
  } else if (sprite === 'stagpriest') {
    // Antlers + emerald robe
    px(ctx, cx - 1, cy - 3, 2, 3, '#d7c29e');
    px(ctx, cx + 7, cy - 3, 2, 3, '#d7c29e');
    px(ctx, cx - 2, cy - 4, 2, 1, '#92f7d4');
    px(ctx, cx + 8, cy - 4, 2, 1, '#92f7d4');
    px(ctx, cx + 1, cy, 6, 6, '#f4e6d2');
    px(ctx, cx + 2, cy + 3, 1, 1, '#1d5c4c');
    px(ctx, cx + 5, cy + 3, 1, 1, '#1d5c4c');
    px(ctx, cx, cy + 6, 8, 7, '#2f7a63');
    px(ctx, cx + 3, cy + 7, 2, 5, '#8ef5d4');
  } else if (sprite === 'cyberbrain') {
    // Floating visor cyborg with pulsing red/cyan core
    px(ctx, cx, cy - 1, 8, 7, '#2a2f45');
    px(ctx, cx + 1, cy + 2, 6, 2, breached ? '#ff384c' : '#53f3ff');
    px(ctx, cx - 1, cy + 6, 10, 6, '#3c4361');
    px(ctx, cx + 2, cy + 7, 4, 3, '#ff5992');
    // Orbiting data bit
    const ox = Math.round(Math.cos(tick * 0.25) * 7);
    px(ctx, cx + 4 + ox, cy - 2, 2, 2, '#53f3ff');
  } else if (sprite === 'voidwalker') {
    // Floating astral helmet silhouette (antimemetic flicker)
    const flicker = (Math.floor(tick / 4) % 9 === 0) ? 0.45 : 1;
    ctx.save();
    ctx.globalAlpha = flicker;
    px(ctx, cx, cy - 2, 8, 7, '#e8e4f5');
    px(ctx, cx + 1, cy, 6, 4, '#1b1429');
    px(ctx, cx + 2, cy + 1, 1, 1, '#ff9fe0');
    px(ctx, cx + 5, cy + 2, 1, 1, '#90d5ff');
    px(ctx, cx + 1, cy + 5, 6, 7, '#4f3a78');
    px(ctx, cx + 2, cy + 6, 4, 3, '#c89eff');
    ctx.restore();
  } else if (sprite === 'clockwork') {
    // 914 Brass gearwork cube machine
    px(ctx, cx - 3, cy, 14, 12, '#9e7030');
    px(ctx, cx - 2, cy + 1, 12, 10, '#c89545');
    px(ctx, cx, cy + 3, 4, 4, '#3d2a14');
    px(ctx, cx + 5, cy + 3, 4, 4, '#3d2a14');
    const gearColor = (Math.floor(tick / 4) % 2 === 0) ? '#ffe285' : '#ff9b3d';
    px(ctx, cx + 1, cy + 4, 2, 2, gearColor);
    px(ctx, cx + 6, cy + 4, 2, 2, gearColor);
  } else if (sprite === 'crimsonframe') {
    // Gilded cursed frame with smiling silhouette
    px(ctx, cx - 1, cy - 2, 10, 13, '#d9a43b');
    px(ctx, cx + 1, cy, 6, 9, '#241019');
    px(ctx, cx + 2, cy + 2, 1, 1, '#ff4d5a');
    px(ctx, cx + 5, cy + 2, 1, 1, '#ff4d5a');
    px(ctx, cx + 2, cy + 5, 4, 1, '#f7d7d9');
  } else {
    // Neon Koi hologram
    const sw = Math.round(Math.sin(tick * 0.3) * 2);
    px(ctx, cx - 2 + sw, cy + 3, 10, 5, '#54f0ff');
    px(ctx, cx + sw, cy + 4, 6, 3, '#ff73b9');
    px(ctx, cx - 4 + sw, cy + 2, 3, 7, '#8ef7e4');
  }
}

function drawWorkingAgent(ctx, tick, agentColor) {
  // Small pixel agent standing near the anomaly taking notes / suppressing
  const ax = 19;
  const ay = 23 + (Math.floor(tick / 6) % 2);
  px(ctx, ax, ay + 10, 6, 2, 'rgba(18,14,22,0.35)');
  px(ctx, ax + 1, ay, 4, 4, '#f2d9c2');
  px(ctx, ax + 1, ay, 4, 1, '#261f29');
  px(ctx, ax + 2, ay + 2, 1, 1, '#221b25');
  px(ctx, ax, ay + 4, 6, 5, agentColor || '#2b5db2');
  px(ctx, ax + 5, ay + 5, 2, 2, '#f5eee1'); // clipboard
}

function drawWeatherOverlay(ctx, weather, tick, breached) {
  if (weather === 'rain') {
    ctx.fillStyle = 'rgba(116, 232, 255, 0.72)';
    for (let i = 0; i < 20; i++) {
      const rx = (i * 11 + tick * 2) % W;
      const ry = (i * 7 + tick * 3) % H;
      ctx.fillRect(rx, ry, 1, 3);
    }
  } else if (weather === 'embers') {
    for (let i = 0; i < 16; i++) {
      const ex = (i * 13 + Math.floor(Math.sin(tick * 0.1 + i) * 3) + W) % W;
      const ey = (H - ((i * 9 + tick) % H));
      px(ctx, ex, ey, 1, 1, i % 2 === 0 ? '#ffb94a' : '#ff5630');
    }
  } else if (weather === 'aurora') {
    for (let i = 0; i < 9; i++) {
      const mx = (i * 17 + Math.floor(tick * 0.4)) % W;
      const my = (H - ((i * 11 + Math.floor(tick * 0.5)) % (H - 8)));
      px(ctx, mx, my, 1, 1, '#c9fff0');
    }
  } else if (weather === 'dusk') {
    ctx.fillStyle = 'rgba(165, 34, 48, 0.16)';
    ctx.fillRect(0, 0, W, H);
  }

  // Containment Breach red alarm strobe & static scanlines
  if (breached) {
    const strobe = Math.floor(tick / 4) % 2 === 0;
    ctx.fillStyle = strobe ? 'rgba(220, 38, 38, 0.28)' : 'rgba(220, 38, 38, 0.08)';
    ctx.fillRect(0, 0, W, H);
    // Corner red beacon lamp
    px(ctx, 2, 2, 4, 3, strobe ? '#ff3b3b' : '#7a1515');
    px(ctx, 3, 3, 2, 1, strobe ? '#ffd6d6' : '#a82020');
    // Glitch bars
    const gy = (tick * 5) % H;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
    ctx.fillRect(0, gy, W, 1);
  }
}

export function renderDiorama(canvas, anomaly, tick = 0, workingAgent = null) {
  if (!canvas) return;
  if (canvas.width !== W) canvas.width = W;
  if (canvas.height !== H) canvas.height = H;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;

  const weather = anomaly.breached ? 'embers' : anomaly.weather;
  const seed = hashStr(anomaly.uid + anomaly.realm);

  drawSky(ctx, weather, tick);
  drawGround(ctx, anomaly.realm, seed, weather);
  drawArchitecture(ctx, anomaly.realm, weather, tick);
  drawEntity(ctx, anomaly.sprite, tick, anomaly.breached);
  if (workingAgent) {
    drawWorkingAgent(ctx, tick, workingAgent.color);
  }
  drawWeatherOverlay(ctx, weather, tick, anomaly.breached);
}
