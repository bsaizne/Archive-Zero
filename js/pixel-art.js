/* Authentic SCP x Lobotomy Concrete Containment Cell & Hand-Crafted Abnormality Pixel Engine (96x52) */

import { drawOriginalAnomalySprite } from './original-pixel-art.js';
import { anomalyIdleTransform } from './actor-rig.js';

const W = 96;
const H = 52;

const BAYER2 = [
  [0, 2],
  [3, 1],
];

function px(ctx, x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.floor(x), Math.floor(y), Math.floor(w), Math.floor(h));
}

function ditherBand(ctx, x, y, w, h, c1, c2, ratio = 0.5) {
  for (let py = y; py < y + h; py++) {
    for (let px0 = x; px0 < x + w; px0++) {
      const thresh = (BAYER2[py & 1][px0 & 1] + 0.5) / 4;
      ctx.fillStyle = ratio > thresh ? c2 : c1;
      ctx.fillRect(px0, py, 1, 1);
    }
  }
}

function drawSpriteGrid(ctx, ox, oy, grid, palette) {
  for (let r = 0; r < grid.length; r++) {
    const row = grid[r];
    for (let c = 0; c < row.length; c++) {
      const ch = row[c];
      if (ch === '.' || ch === ' ') continue;
      const col = palette[ch];
      if (!col) continue;
      ctx.fillStyle = col;
      ctx.fillRect(Math.floor(ox + c), Math.floor(oy + r), 1, 1);
    }
  }
}

/* =========================================================
   10 AUTHENTIC SCP x LOBOTOMY CORP ABNORMALITY SPRITES
   ========================================================= */

// 1. O-01-04 空转的留声机 — Brass Horn Gramophone on steel table
const SPRITE_GRAMOPHONE = [
  '........OOOOOO......',
  '......OOBBBBBbO.....',
  '.....OBBbbbbBBbO....',
  '....OBBbbOObbBBbO...',
  '....OBBbbOObbBbO....',
  '.....OBBbbbbBbO.....',
  '......OOBbbbOO......',
  '........ObbO........',
  '........ObbO........',
  '....OOOOObbO........',
  '...OddddddddOO......',
  '..ObbbbbbbbbbbO.....',
  '..ObBBBBBBBBbbO.....',
  '..ObbbbbbbbbbbO.....',
  '.OOOOOOOOOOOOOOO....',
  '.OmmmmmmmmmmmmmO....',
  '..OmO.......OmO.....',
  '..OmO.......OmO.....',
  '..OmO.......OmO.....',
  '..OOO.......OOO.....',
];

// 2. F-02-17 微笑缝合偶 — Button-Eyed Stitched Red-Dress Ragdoll
const SPRITE_RAGDOLL = [
  '......OOOOOOOO......',
  '.....OwwwwwwwwO.....',
  '....OwWWwwwwWWwO....',
  '....OwOOwwwwOOwO....',
  '....OwOOwwwwOOwO....',
  '....OwwwwwwwwwO.....',
  '....OwOwwOOwwOwO....',
  '.....OwOOOOOOwO.....',
  '......OwwwwwwO......',
  '....OOrrrrrrrrOO....',
  '...OrrRRrrrrRRrrO...',
  '..OrrRrrOOOOrrRrrO..',
  '..OwOrrrrrrrrrrOwO..',
  '..OO.OrrrrrrrrO.OO..',
  '....OrrrRRRRrrrO....',
  '...OrrrrrrrrrrrrO...',
  '...OrrOOrrrrOOrrO...',
  '....OO..OwwO..OO....',
  '.......Oww.wO.......',
  '.......Orr.rO.......',
  '........OO.OO.......',
];

// 3. O-07-109 “经理，开门” — Elongated Pale Mimic pressed against observation glass with lanyard
const SPRITE_MIMIC = [
  '.......OOOOOO.......',
  '.....OOwwwwwwOO.....',
  '....OwwWWwwWWwwO....',
  '....OwOOwwwwOOwO....',
  '....OwwwwwwwwwwO....',
  '....OwOwwwwwwOwO....',
  '....OwOOOOOOOOwO....',
  '.....OwOrrOrrOwO....',
  '......OwwwwwwO......',
  '....OOOwwwwwwOOO....',
  '...OwwOwwBBwwOwwO...',
  '..OwwOwwwBBwwwOwwO..',
  '..OwO.OwwBBwwO.OwO..',
  '..OwO.OwwWWwwO.OwO..',
  '.OrrO.OwwwwwwO.OrrO.',
  '.OrrO.OwwOOwwO.OrrO.',
  '..OO..OwwOOwwO..OO..',
  '......Oww..wwO......',
  '......Oww..wwO......',
  '......Orr..rrO......',
  '.......OO..OO.......',
];

// 4. T-08-204 零号空白档案柜 — Mundane 4-drawer Steel Filing Cabinet wrapped in Redaction Glitch
const SPRITE_CABINET = [
  '....OOOOOOOOOOOO....',
  '...OmmmmmmmmmmmmO...',
  '...OmMMMMMMMMMMmO...',
  '...OmOOOOOOOOOOmO...',
  '...OmMmmmBBmmmMmO...',
  '...OmOOOOOOOOOOmO...',
  '...OmMmmmBBmmmMmO...',
  '...OmOOOOOOOOOOmO...',
  '...OmMmmmBBmmmMmO...',
  '...OmOOOOOOOOOOmO...',
  '...OmMmmmBBmmmMmO...',
  '...OmOOOOOOOOOOmO...',
  '...OmmmmmmmmmmmmO...',
  '...OmmO......OmmO...',
  '...OOOO......OOOO...',
];

// 5. T-05-91 黄铜四档转化炉 — Brass 4-Dial Converter (914)
const SPRITE_CLOCKWORK = [
  '.....OOOO..OOOO.....',
  '....ObbbbOObbbbO....',
  '..OObbbbBBBBbbbbOO..',
  '.ObBBBBBBBBBBBBBBbO.',
  '.ObBddOOOOOOddBBBbO.',
  '.ObBdOggggggOdBBBbO.',
  '.ObBdOgOggOgOdBBBbO.',
  '.ObBdOggOOggOdBBBbO.',
  '.ObBdOgOggOgOdBBBbO.',
  '.ObBdOggggggOdBBBbO.',
  '.ObBddOOOOOOddBBBbO.',
  '.ObBOddddOddddOBBbO.',
  '.ObBOdBBdOdBBdOBBbO.',
  '.ObBOdBBdOdBBdOBBbO.',
  '.ObBOddddOddddOBBbO.',
  '.ObbbbbbbbbbbbbbbbO.',
  '..OOOOOOOOOOOOOOOO..',
  '...OdddO....OdddO...',
];

// 6. T-03-42 永不下班的电话亭 — 1984 Crimson Telephone Booth with glowing interior
const SPRITE_PHONEBOOTH = [
  '....OOOOOOOOOOOO....',
  '...OrrrrrrrrrrrrO...',
  '..OrrRRRRRRRRRRrrO..',
  '..OrrOOOOOOOOOOrrO..',
  '..OrrOggGGGGggOrrO..',
  '..OrrOgGGggGGgOrrO..',
  '..OrrOggGddGggOrrO..',
  '..OrrOggGddGggOrrO..',
  '..OrrOggG..dggOrrO..',
  '..OrrOggG...dgOrrO..',
  '..OrrOggGGGGggOrrO..',
  '..OrrOOOOOOOOOOrrO..',
  '..OrrOrrrrrrrrOrrO..',
  '..OrrOrrRRRRrrOrrO..',
  '..OrrOrrrrrrrrOrrO..',
  '..OrrrrrrrrrrrrrrO..',
  '..OOOOOOOOOOOOOOOO..',
];

// 7. O-04-66 背对镜子的雕塑 — Plaster & Exposed Black Iron Rebar Faceless Statue
const SPRITE_STATUE = [
  '.......OOOOOO.......',
  '......OwwwwwwO......',
  '.....OwWWwwWWwO.....',
  '.....OwOwwwwOwO.....',
  '.....OwwrwwrwwO.....',
  '......OwwwwwwO......',
  '.....OdwWWWWwdO.....',
  '....OwdwWWWWwdwO....',
  '...OwwdwwwwwwdwwO...',
  '...OwwOwwddwwOwwO...',
  '...OwwOwwwwwwOwwO...',
  '...OwwOwwddwwOwwO...',
  '....OO.OwwwwO.OO....',
  '.......OwwdWO.......',
  '......Oww..wwO......',
  '......Odw..wdO......',
  '......Oww..wwO......',
  '......Omm..mmO......',
  '.......OO..OO.......',
];

// 8. F-06-88 无尽红舞鞋 — Twin Crimson Satin Ballet Shoes under stark spotlight
const SPRITE_REDSHOES = [
  '....................',
  '....OO........OO....',
  '...OrrO......OrrO...',
  '...OrRO......OrRO...',
  '..OrrRO......OrrRO..',
  '..OrrRO......OrrRO..',
  '..OrrRRO....OrrRRO..',
  '..OrrrRRO..OrrrRRO..',
  '.OrrrrrRROOrrrrrRRO.',
  '.OrrrrrrrrrrrrrrrrO.',
  '..OOOOOOOO.OOOOOOOO.',
  '....................',
];

// 9. F-09-333 十二翼白蜡圣像 — Towering Multi-Winged Pale Wax Seraph with candles
const SPRITE_WAXSERAPH = [
  '.OO......OO......OO.',
  'OwwO....OGGO....OwwO',
  '.OwwOO..OwwO..OOwwO.',
  '..OwwwOOwWWwOOwwwO..',
  'OO.OwwwOwOwwwOwww.OO',
  'OwwOwwwOwwwwOwwwOwwO',
  '.OwwwwwOwwwwOwwwwwO.',
  '..OOwwwOwBBwOwwwOO..',
  '....OwwOwwwwOwwO....',
  '..OO.OwOwwwwOwO.OO..',
  '.OwwO.OwwwwwwO.OwwO.',
  '..OO..OwwwwwwO..OO..',
  '......OwwWWwwO......',
  '..OO..OwwwwwwO..OO..',
  '..Gw..OwwwwwwO..wG..',
  '..ww..OwwwwwwO..ww..',
  '..OO...OOOOOO...OO..',
];

// 10. O-10-999 向下延伸的 404 阶梯 — Pitch-black Bottomless Concrete Stairwell Shaft in floor
const SPRITE_STAIRWELL = [
  '..OOOOOOOOOOOOOOOOOO..',
  '.OmmmmmmmmmmmmmmmmmmO.',
  '.OmOOOOOOOOOOOOOOOOmO.',
  '.OmOddddddddddddddOmO.',
  '.OmOvvvvvvvvvvvvddOmO.',
  '.OmOvvvvvvvvvvddvvOmO.',
  '.OmOvvvvvvvvddvvvvOmO.',
  '.OmOvvvvvvddvvvvvvOmO.',
  '.OmOvvvvddvvvvvvvvOmO.',
  '.OmOvvddvvvWWvWWvvOmO.',
  '.OmOvvvvvvvvvvvvvvOmO.',
  '.OmOOOOOOOOOOOOOOOOmO.',
  '.OmmmmmmmmmmmmmmmmmmO.',
  '..OOOOOOOOOOOOOOOOOO..',
];

// Bespoke Non-Anomaly Card Sprites (Personnel, Protocols, Energy, Pouch, Clue, E.G.O, Fear)
const SPRITE_AGENT = [
  '......OOOOOO......',
  '.....OhhhhhhO.....',
  '....OhHHHHhhho....',
  '....OssssssssO....',
  '....OsOssssOsO....',
  '....OssssssssO....',
  '.....OssssssO.....',
  '...OOccccccccOO...',
  '..OccCCccccCCccO..',
  '..OccCccWWccCccO..',
  '..OcccCcWWcCcccO..',
  '..OccccCWWCccccO..',
  '..OccccOOOOccccO..',
  '...OcccO..OcccO...',
  '...OdddO..OdddO...',
];

const SPRITE_MTF = [
  '.....OOOOOOOO.....',
  '....OmmmmmmmmO....',
  '...OmMMmmmmMMmO...',
  '...OmOrrrrrrOmO...',
  '...OmOggggggOmO...',
  '....OmmOOOOmmO....',
  '.....OmmOOmmO.....',
  '..OOmmmmmmmmmmOO..',
  '.OmmMMmmOOmmMMmmO.',
  '.OmmMmmmOOmmmMmmO.',
  '.OmmmmmmOOmmmmmmO.',
  '..OmmmmmmmmmmmmO..',
  '..OmmmOmmmmOmmmO..',
  '...OOO.OOOO.OOO...',
];

const SPRITE_SRA = [
  '.......OOOO.......',
  '......ObGGbO......',
  '.......ObbO.......',
  '....OOObBBbOOO....',
  '...ObbBBBBBBbbO...',
  '....OOObBBbOOO....',
  '.......ObbO.......',
  '......ObBBbO......',
  '.....ObbBBbbO.....',
  '....ObbObbObbO....',
  '...ObbO.ObbO.ObO..',
  '...ObbO.ObbO.ObO..',
  '....OO..ObbO..OO..',
  '....OOObbbbOOO....',
  '...ObbbbbbbbbbO...',
];

const SPRITE_FARADAY = [
  '..OOOOOOOOOOOOOO..',
  '.ObbbbbbbbbbbbbbO.',
  '.ObObbObbObbObbObO',
  '.ObbOObbOObbOObbbO',
  '.ObObbOggObbObbObO',
  '.ObbObgGGgbObbbbbO',
  '.ObObbOggObbObbObO',
  '.ObbOObbOObbOObbbO',
  '.ObObbObbObbObbObO',
  '.ObbbbbbbbbbbbbbO.',
  '..OOOOOOOOOOOOOO..',
];

const SPRITE_AMNESTICS = [
  '......OOOOOO......',
  '......ObbbbO......',
  '.......OggO.......',
  '.......OggO.......',
  '......OgGGgO......',
  '.....OgGggGgO.....',
  '....OgGggggGgO....',
  '...OgGggGGggGgO...',
  '...OggGGGGGGggO...',
  '...OggGGGGGGggO...',
  '...OgGGGGGGGGgO...',
  '....OggggggggO....',
  '.....OOOOOOOO.....',
];

const SPRITE_MNESTICS = [
  '......OOOOOO......',
  '......OBBBBO......',
  '.......ObbO.......',
  '......OgBBgO......',
  '.....OgBggBgO.....',
  '....OgBWWWWBgO....',
  '...OgBWgOOgWBgO...',
  '...OgBWOggOWBgO...',
  '...OgBWgOOgWBgO...',
  '....OgBWWWWBgO....',
  '.....OgBBBBgO.....',
  '......OggggO......',
  '.......OOOO.......',
];

const SPRITE_ENERGY = [
  '.....OOOOOOOO.....',
  '....OmmmmmmmmO....',
  '...OmOggggggOmO...',
  '...OmOgGGGGgOmO...',
  '...OmOgGGggGOmO...',
  '...OmOggGGggOmO...',
  '...OmOgGGGGgOmO...',
  '...OmOgGggGgOmO...',
  '...OmOggggggOmO...',
  '....OmmmmmmmmO....',
  '....OmmbbbbmmO....',
  '.....OOOOOOOO.....',
];

const SPRITE_POUCH = [
  '...OOOOOOOOOOOO...',
  '..OmMmMmMmMmMmMO..',
  '..OmmmmmmmmmmmmO..',
  '..OmmOOOOOOOOmmO..',
  '..OmObbbbbbbbOmO..',
  '..OmObBbbbbBbOmO..',
  '..OmObbbGGbbbOmO..',
  '..OmObBbbbbBbOmO..',
  '..OmObbbbbbbbOmO..',
  '..OmmOOOOOOOOmmO..',
  '..OmmmmmmmmmmmmO..',
  '..OmMmMmMmMmMmMO..',
  '...OOOOOOOOOOOO...',
];

const SPRITE_CLUE = [
  '...OOOOOOOOOO.....',
  '..OwwwwwwwwwwO....',
  '..OwOwwwwwwOwO....',
  '..OwOOOOOOwwwO....',
  '..OwwwwwwwwwwO....',
  '..OwOOOOOOrwwO....',
  '..OwwwwwwrrwwO....',
  '..OwOOOOwwwwwO....',
  '..OwwwwwwwwwwO....',
  '...OOOOOOOOOO.....',
];

const SPRITE_EGO = [
  '.......OO.......',
  '......OGGO......',
  '.....ObGGbO.....',
  '...OObBGGbBOO...',
  '..ObBGGGGGGbBO..',
  '...OObBGGbBOO...',
  '.....ObGGbO.....',
  '......ObBO......',
  '......ObBO......',
  '.....ObbbbO.....',
  '......OOOO......',
];

const SPRITE_FEAR = [
  '....OOOOOOOO....',
  '..OOvvvvvvvvOO..',
  '.OvvrrvvvvrrvvO.',
  '.OvrrrOvvOrrrvO.',
  'OvvvrrvvvvrrvvvO',
  'OvvvvvvrrvvvvvvO',
  '.OvvvrvvvvrvvvO.',
  '.OvvvrrrrrrvvvO.',
  '..OOvvvvvvvvOO..',
  '....OOOOOOOO....',
];

/* =========================================================
   CONCRETE CONTAINMENT CELL INTERIOR RENDERER (Style A Risograph)
   ========================================================= */
function getCellPalette(weather, tick) {
  const pulse = Math.floor(tick / 5) % 2 === 0;
  const wallTints = {
    clear: { wallTop: '#565961', wallMid: '#7d8087', wallLow: '#9ea0a3', floorA: '#6b6d73', floorB: '#5c5e63', light: '#ece9dc' },
    dusk: { wallTop: '#3d2226', wallMid: '#633238', wallLow: '#85464a', floorA: '#4d2b2e', floorB: '#3d2124', light: '#e3564c' },
    rain: { wallTop: '#2e3e45', wallMid: '#465d66', wallLow: '#667f87', floorA: '#3a4c54', floorB: '#2d3d45', light: '#99dce3' },
    aurora: { wallTop: '#31453e', wallMid: '#4d6b5f', wallLow: '#799989', floorA: '#465c52', floorB: '#394c44', light: '#d6f5de' },
    embers: { wallTop: '#381e1a', wallMid: '#5e2f24', wallLow: '#87452e', floorA: '#4a2922', floorB: '#3b1f1a', light: '#f09446' },
  };
  const wt = wallTints[weather] || wallTints.clear;
  return {
    ...wt,
    seam: 'rgba(20, 18, 22, 0.34)',
    hazardY: '#cca142',
    hazardB: '#262224',
    ink: '#1b181d',
    bone: '#ede6d8',
    brass: '#a87932',
    brassHi: '#e3be74',
    red: '#b53432',
    redHi: '#e05852',
    metal: '#4f5561',
    metalHi: '#858d9c',
    glow: pulse ? '#e8bd64' : '#c98e38',
    glowHi: '#faf0d7',
    accentCyan: '#5ea89b',
  };
}

function drawContainmentCell(ctx, cp, weather, tick, anomaly) {
  // 1. Concrete back wall with recessed ceiling shadow & Bayer dithered light falloff
  px(ctx, 0, 0, W, 6, cp.wallTop);
  ditherBand(ctx, 0, 6, W, 6, cp.wallTop, cp.wallMid, 0.5);
  px(ctx, 0, 12, W, 12, cp.wallMid);
  ditherBand(ctx, 0, 24, W, 8, cp.wallMid, cp.wallLow, 0.45);
  px(ctx, 0, 32, W, 4, cp.wallLow);

  // Side perspective concrete walls (trapezoid bunker depth!)
  for (let i = 0; i < 12; i++) {
    px(ctx, i, 0, 1, H - i * 0.8, 'rgba(20,18,24,0.22)');
    px(ctx, W - 1 - i, 0, 1, H - i * 0.8, 'rgba(20,18,24,0.22)');
  }

  // Concrete panel vertical seams & horizontal wainscot line
  px(ctx, 24, 5, 1, 30, cp.seam);
  px(ctx, 71, 5, 1, 30, cp.seam);
  px(ctx, 12, 34, W - 24, 1, cp.seam);

  // Overhead recessed containment ceiling lamp + soft spotlight cone
  const flickerOff = (anomaly.sprite === 'statue' || anomaly.breached) && (Math.floor(tick / 3) % 7 === 0);
  px(ctx, 36, 2, 24, 3, '#262329');
  if (!flickerOff) {
    px(ctx, 38, 3, 20, 2, cp.light);
    // Subtle dithered light beam down center
    ctx.fillStyle = 'rgba(255, 250, 235, 0.08)';
    ctx.fillRect(32, 5, 32, 31);
    ctx.fillRect(26, 18, 44, 24);
  }

  // Left wall ventilation grate + right blast-door observation slit
  px(ctx, 15, 10, 6, 8, '#2b292e');
  px(ctx, 16, 12, 4, 1, cp.wallMid);
  px(ctx, 16, 14, 4, 1, cp.wallMid);
  px(ctx, 16, 16, 4, 1, cp.wallMid);

  px(ctx, 75, 14, 7, 19, '#3a3c42');
  px(ctx, 76, 16, 5, 4, cp.light);

  // 2. Concrete floor + Yellow-Black SCP Hazard Warning Strip along front glass edge!
  px(ctx, 0, 35, W, H - 35, cp.floorA);
  for (let y = 36; y < H - 4; y += 2) {
    for (let x = (y % 4); x < W; x += 4) {
      px(ctx, x, y, 2, 1, cp.floorB);
    }
  }

  // Yellow/black diagonal hazard safety stripe at bottom of cell
  for (let x = 0; x < W; x += 6) {
    px(ctx, x, H - 3, 3, 3, cp.hazardY);
    px(ctx, x + 3, H - 3, 3, 3, cp.hazardB);
  }

  // Special per-abnormality environmental distortion inside the concrete cell!
  if (anomaly.sprite === 'ragdoll') {
    // Eerie elongated dark shadow stretching up the back concrete wall
    px(ctx, 45, 9, 10, 26, 'rgba(18, 14, 22, 0.34)');
    px(ctx, 41, 13, 3, 12, 'rgba(18, 14, 22, 0.25)');
    px(ctx, 56, 13, 3, 12, 'rgba(18, 14, 22, 0.25)');
  } else if (anomaly.sprite === 'mimic') {
    // Dark crimson handprints smeared on observation glass
    px(ctx, 20, 22, 4, 5, 'rgba(170, 38, 36, 0.55)');
    px(ctx, 71, 20, 4, 5, 'rgba(170, 38, 36, 0.55)');
  } else if (anomaly.sprite === 'redshoes') {
    // Crimson flecks & white feathers on concrete floor
    px(ctx, 30, 41, 3, 1, cp.red);
    px(ctx, 60, 42, 4, 1, cp.red);
    px(ctx, 35, 38, 2, 1, cp.bone);
    px(ctx, 58, 39, 2, 1, cp.bone);
  }
}

function drawCellAtmosphereFX(ctx, cp, weather, tick, anomaly) {
  if (weather === 'rain') {
    // Dripping ceiling pipe liquid
    ctx.fillStyle = cp.accentCyan;
    for (let i = 0; i < 16; i++) {
      const rx = 14 + ((i * 17) % (W - 28));
      const ry = (i * 9 + tick * 2) % (H - 5);
      ctx.fillRect(rx, ry, 1, 3);
    }
  } else if (weather === 'embers') {
    for (let i = 0; i < 18; i++) {
      const ex = 12 + ((i * 15 + Math.floor(Math.sin(tick * 0.12 + i) * 3) + W) % (W - 24));
      const ey = (H - 4) - ((i * 11 + tick) % (H - 8));
      px(ctx, ex, ey, 1, 1, i % 2 === 0 ? cp.glowHi : cp.redHi);
    }
  } else if (weather === 'aurora') {
    for (let i = 0; i < 10; i++) {
      const mx = 14 + ((i * 19 + Math.floor(tick * 0.4)) % (W - 28));
      const my = (H - 6) - ((i * 11 + Math.floor(tick * 0.5)) % (H - 12));
      px(ctx, mx, my, 1, 1, cp.glowHi);
    }
  } else if (weather === 'dusk') {
    ctx.fillStyle = 'rgba(155, 34, 34, 0.14)';
    ctx.fillRect(0, 0, W, H);
  }

  // Antimemetic Cabinet Zero flickering black redaction bars!
  if (anomaly.sprite === 'cabinet') {
    const g1 = (tick * 3) % 30;
    px(ctx, 32 + (tick % 5), 14 + (g1 % 16), 24, 3, '#141216');
    if (tick % 4 < 2) px(ctx, 40, 26, 18, 2, '#141216');
  }

  // Subtle CCTV Observation Monitor Frame & Blinking REC indicator
  px(ctx, 2, 2, 4, 1, 'rgba(255,255,255,0.45)');
  px(ctx, 2, 2, 1, 4, 'rgba(255,255,255,0.45)');
  px(ctx, W - 6, 2, 4, 1, 'rgba(255,255,255,0.45)');
  px(ctx, W - 3, 2, 1, 4, 'rgba(255,255,255,0.45)');

  // Blinking REC dot in top-left corner
  if (Math.floor(tick / 6) % 2 === 0) {
    px(ctx, 6, 5, 2, 2, '#d43b37');
  }

  // Containment Breach alarm strobe
  if (anomaly.breached) {
    const strobe = Math.floor(tick / 4) % 2 === 0;
    ctx.fillStyle = strobe ? 'rgba(185, 36, 36, 0.34)' : 'rgba(185, 36, 36, 0.1)';
    ctx.fillRect(0, 0, W, H);
    const gy = (tick * 6) % H;
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    ctx.fillRect(0, gy, W, 1);
  }
}

export function renderStyledDiorama(canvas, anomaly, tick = 0) {
  if (!canvas) return;
  if (canvas.width !== W) canvas.width = W;
  if (canvas.height !== H) canvas.height = H;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;

  const weather = anomaly.breached ? 'embers' : anomaly.weather;
  const cp = getCellPalette(weather, tick);

  drawContainmentCell(ctx, cp, weather, tick, anomaly);

  const map = {
    gramophone: SPRITE_GRAMOPHONE,
    ragdoll: SPRITE_RAGDOLL,
    mimic: SPRITE_MIMIC,
    cabinet: SPRITE_CABINET,
    clockwork: SPRITE_CLOCKWORK,
    phonebooth: SPRITE_PHONEBOOTH,
    statue: SPRITE_STATUE,
    redshoes: SPRITE_REDSHOES,
    waxseraph: SPRITE_WAXSERAPH,
    stairwell: SPRITE_STAIRWELL,
  };
  const grid = map[anomaly.sprite] || SPRITE_GRAMOPHONE;

  const isFloating = anomaly.sprite === 'waxseraph';
  const jitterX = anomaly.sprite === 'mimic' && Math.floor(tick / 5) % 4 === 0 ? 1 : 0;
  // Idle motion reused from the world layer, snapped to whole pixels (crisp pixel art).
  const idle = anomalyIdleTransform(anomaly.sprite, tick);
  const bob = Math.round(idle.bobY) + (isFloating ? 0 : 0);
  const swayPx = Math.round(idle.swayX);

  const ox = Math.floor((W - grid[0].length) / 2) + jitterX + swayPx;
  const oy = anomaly.sprite === 'stairwell'
    ? 33
    : Math.floor(43 - grid.length + bob);

  // Contact shadow under the sprite; shrinks slightly when the body lifts (hover).
  if (anomaly.sprite !== 'stairwell') {
    const lift = Math.max(0, bob);
    px(ctx, Math.floor(W / 2) - 11 + swayPx, 41 + lift, 22 - lift, 3, 'rgba(14, 12, 16, 0.30)');
  }

  const pal = {
    O: cp.ink,
    b: cp.brass,
    B: cp.brassHi,
    d: '#38343b',
    r: cp.red,
    R: cp.redHi,
    g: cp.accentCyan,
    G: cp.glowHi,
    w: cp.bone,
    W: '#f7f3ea',
    m: cp.metal,
    M: cp.metalHi,
    v: '#141117',
  };

  // Blinking abyss eyes in Stairwell 404
  if (anomaly.sprite === 'stairwell' && Math.floor(tick / 8) % 3 === 0) {
    pal.W = '#141117';
  }

  if (!drawOriginalAnomalySprite(ctx, anomaly.sprite, 38, 19, tick)) {
    drawSpriteGrid(ctx, ox, oy, grid, pal);
  }

  // Subtle floating musical notes for Gramophone
  if (anomaly.sprite === 'gramophone') {
    const ny = 15 - (Math.floor(tick / 3) % 6);
    px(ctx, 56, ny, 2, 2, cp.ink);
    px(ctx, 57, ny - 2, 1, 2, cp.ink);
  }

  drawCellAtmosphereFX(ctx, cp, weather, tick, anomaly);
}

/* Bespoke pixel illustration for Non-Anomaly Cards */
export function renderIconicCardArt(canvas, card) {
  if (!canvas) return;
  const cw = 72;
  const ch = 38;
  if (canvas.width !== cw) canvas.width = cw;
  if (canvas.height !== ch) canvas.height = ch;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;

  px(ctx, 0, 0, cw, ch, '#29242d');
  ditherBand(ctx, 0, 22, cw, 16, '#29242d', '#3c3542', 0.45);
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.fillRect(3, 3, cw - 6, 1);
  ctx.fillRect(3, ch - 4, cw - 6, 1);

  let grid = SPRITE_ENERGY;
  const pal = {
    O: '#141114',
    h: '#2a242b', H: '#544a57',
    s: '#ebd5be',
    c: card.id?.includes('dclass') ? '#b85b2c' : (card.id?.includes('ag-2') ? '#5d4a7d' : '#35567a'),
    C: card.id?.includes('dclass') ? '#de7f49' : (card.id?.includes('ag-2') ? '#876eb0' : '#5882ad'),
    W: '#f2eadc',
    w: '#e8e0cf',
    d: '#242024',
    m: '#424752', M: '#747c8c',
    r: '#b53432',
    g: '#5ea89b', G: '#faf0d7',
    b: '#a87932', B: '#e3be74',
    v: '#1a1520',
  };

  if (card.kind === 'personnel') {
    grid = card.id?.includes('mtf') ? SPRITE_MTF : SPRITE_AGENT;
  } else if (card.kind === 'protocol') {
    grid = card.protoId === 'amnestics'
      ? SPRITE_AMNESTICS
      : card.protoId === 'mnestics'
        ? SPRITE_MNESTICS
        : card.protoId === 'faraday'
          ? SPRITE_FARADAY
          : SPRITE_SRA;
  } else if (card.kind === 'pouch') {
    grid = SPRITE_POUCH;
  } else if (card.kind === 'clue') {
    grid = SPRITE_CLUE;
  } else if (card.kind === 'ego') {
    grid = SPRITE_EGO;
  } else if (card.kind === 'fear') {
    grid = SPRITE_FEAR;
  } else {
    grid = SPRITE_ENERGY;
  }

  const ox = Math.floor((cw - grid[0].length) / 2);
  const oy = Math.floor((ch - grid.length) / 2);
  drawSpriteGrid(ctx, ox, oy, grid, pal);
}
