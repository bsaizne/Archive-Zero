/* Archive Zero v0.3 — Extensible Registry-Driven Cultist Tabletop Engine
   Locked Art Direction: Style A (Risograph Archival Print)
   Registries: packs-registry.js | recipes-registry.js | spatial-rules.js */

import { INITIAL_ANOMALIES, PACK_POOL, WEATHERS, PROTOCOLS } from './data.js';
import { ASPECT_META, createInitialDeskCards, createInitialVerbs } from './tabletop-data.js';
import { PACK_DEFS, ALL_ANOMALIES, getPackDef, generateThreeChoiceOffers } from './registries/packs-registry.js';
import { matchAndExecuteRecipe, getTotalRecipeCount, getRandomProtocol } from './registries/recipes-registry.js';
import { CONDUIT_PIPES, cardCenter, getCardSector, evaluateSpatialGraph } from './registries/spatial-rules.js';
import {
  FACILITY_ECONOMY,
  ROOM_UPGRADES,
  REST_BAY_UPGRADES,
  getRoomUpgradeDef,
  createInitialRooms,
  computeRoomWorkDuration,
  computeRoomYield,
  computeRoomSanDrain,
} from './registries/facility-registry.js';
import {
  ANTIMEME_CONFIG,
  getMemeticCorruptedDisplay,
  getMemeticWhisper,
  ensureAntimemeState,
  touchAntimemeCard,
  computeAntimemeStage,
} from './registries/meta-ui-registry.js';
import { renderStyledDiorama, renderIconicCardArt } from './pixel-art.js';
import { sigil } from './sigils.js';
import { renderFoilPack, PackRevealFX, TIER_FX_PALETTES } from './pack.js';
import { createFullCardElement } from './card.js';
import { sound } from './audio.js';

const $ = (id) => document.getElementById(id);
const WEATHER_ORDER = ['clear', 'dusk', 'rain', 'aurora', 'embers'];
const RING_CIRC = 2 * Math.PI * 56;
const META_KEY = 'archive_zero_meta_v3';

/* Lightweight Extensible Event Bus for Future Mod/GoI/Event Plugins */
export const eventBus = {
  listeners: {},
  on(event, fn) {
    (this.listeners[event] ||= []).push(fn);
  },
  emit(event, payload) {
    (this.listeners[event] || []).forEach((fn) => fn(payload));
  },
};

function loadMeta() {
  try {
    const raw = localStorage.getItem(META_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        discoveredAnomalies: Array.isArray(parsed.discoveredAnomalies) ? parsed.discoveredAnomalies : [INITIAL_ANOMALIES[0].code],
        discoveredRecipes: Array.isArray(parsed.discoveredRecipes) ? parsed.discoveredRecipes : [],
        bestCycle: Number(parsed.bestCycle || 1),
        totalBreachesSuppressed: Number(parsed.totalBreachesSuppressed || 0),
      };
    }
  } catch {}
  return {
    discoveredAnomalies: [INITIAL_ANOMALIES[0].code],
    discoveredRecipes: [],
    bestCycle: 1,
    totalBreachesSuppressed: 0,
  };
}

function saveMeta() {
  try {
    localStorage.setItem(META_KEY, JSON.stringify(state.meta));
  } catch {}
}

const state = {
  artStyle: 'styleA',
  meta: loadMeta(),
  cards: createInitialDeskCards(),
  verbs: createInitialVerbs(),
  rooms: createInitialRooms(),
  restBay: { level: 1, agentCard: null },
  funds: FACILITY_ECONOMY.initialFunds,
  recruitCounter: 0,
  speed: 1,
  cycle: 1,
  cycleDuration: 28,
  cycleElapsed: 6,
  hume: 0.96,
  kclassLeft: null,
  gameOver: false,
  breachesSuppressedThisRun: 0,
  hazardAccum: 0,
  metaPhase: 0,
  metaPhaseAccum: 0,
  whisperAccum: 0,
  whisperIdx: 0,
  lastCloakHintAt: 0,
  tick: 0,
  zCounter: 20,
  camera: { x: -120, y: -115, scale: 0.92 },
  mobileViewMode: 'focus',
  lastTapAt: 0,
  lastTapCardId: null,
  openVerbId: null,
  focusedSlotKey: null,
  selectedCardId: null,
  dragging: null,
  panning: null,
  // Pack opening session state & per-cycle shelf inventory
  activePackSession: null,
  shelfStock: {},
  tickers: [],
  spatial: {
    links: [],
    auroraBoosted: new Set(),
    humeShielded: new Set(),
    faradayShielded: new Set(),
    mnesticRevealed: new Set(),
    memeticInfected: new Map(),
    unshieldedMemeticSources: [],
    redHazardCardIds: new Set(),
    redHazardCount: 0,
    blueShieldCount: 0,
  },
};

const cardDioramaCanvases = new Map();
const roomDioramaCanvases = new Map();
let inspectorDioramaCanvas = null;

function findCardAnywhere(cardId) {
  const desk = state.cards.find((c) => c.id === cardId);
  if (desk) return desk;
  for (const r of state.rooms) {
    if (r.anomalyCard?.id === cardId) return r.anomalyCard;
    if (r.agentCard?.id === cardId) return r.agentCard;
    if (r.deviceCard?.id === cardId) return r.deviceCard;
  }
  if (state.restBay.agentCard?.id === cardId) return state.restBay.agentCard;
  return null;
}

function updateEconomyHUD() {
  const fEl = $('fundsVal');
  if (fEl) fEl.textContent = `₵${state.funds}`;
  const eEl = $('energyVal');
  if (eEl) eEl.textContent = String(getDeskTotalEnergy());
}

function uid(prefix = 'id') {
  return `${prefix}-${Math.random().toString(36).slice(2, 8)}`;
}

function currentUpkeepNeed() {
  return Math.min(5, 1 + Math.floor((state.cycle - 1) / 3));
}

function getDeskTotalEnergy() {
  return state.cards
    .filter((c) => c.aspects.includes('energy'))
    .reduce((sum, c) => sum + c.count * (c.energyValue || 1), 0);
}

function recordDiscovery(recipeKey, label) {
  if (!state.meta.discoveredRecipes.includes(recipeKey)) {
    state.meta.discoveredRecipes.push(recipeKey);
    saveMeta();
    updateArchiveHUD();
    pushTicker(`[隐秘发现 ${state.meta.discoveredRecipes.length}/${getTotalRecipeCount()}] 触发未记载实验：${label}`, 'good');
  }
}

function recordAnomalyCodex(code) {
  if (!state.meta.discoveredAnomalies.includes(code)) {
    state.meta.discoveredAnomalies.push(code);
    saveMeta();
    updateArchiveHUD();
  }
}

function updateArchiveHUD() {
  $('codexCount').textContent = `${state.meta.discoveredAnomalies.length}/${ALL_ANOMALIES.length}`;
  $('recipeCount').textContent = `${state.meta.discoveredRecipes.length}/${getTotalRecipeCount()}`;
  $('upkeepNeed').textContent = `${currentUpkeepNeed()} 能源`;
  $('cycleNum').textContent = String(state.cycle).padStart(2, '0');
}

function pushTicker(text, type = 'info') {
  state.tickers.unshift({ id: uid('tk'), text, type });
  if (state.tickers.length > 2) state.tickers.pop();
  $('deskTicker').innerHTML = state.tickers
    .map((t) => `<div class="ticker-item ${t.type}">${t.text}</div>`)
    .join('');
}

/* =========================================================
   CAMERA (PAN & ZOOM)
   ========================================================= */
function applyCamera() {
  const { x, y, scale } = state.camera;
  $('deskWorld').style.transform = `translate(${x}px, ${y}px) scale(${scale})`;
}

function isMobileViewport() {
  return window.innerWidth <= 900 || window.innerHeight <= 520;
}

function updateMobileZoomToggleLabel() {
  const btn = $('btnZoomToggle');
  if (!btn) return;
  btn.textContent = state.mobileViewMode === 'overview' ? '聚焦' : '全览';
}

function zoomCameraBy(factor, clientX = window.innerWidth / 2, clientY = window.innerHeight / 2) {
  const oldScale = state.camera.scale;
  const minScale = isMobileViewport() ? 0.30 : 0.62;
  const newScale = Math.max(minScale, Math.min(1.45, oldScale * factor));
  const wx = (clientX - state.camera.x) / oldScale;
  const wy = (clientY - state.camera.y) / oldScale;
  state.camera.scale = newScale;
  state.camera.x = clientX - wx * newScale;
  state.camera.y = clientY - wy * newScale;
  applyCamera();
}

function centerCamera(mode = 'auto') {
  const vw = window.innerWidth;
  const vh = window.innerHeight;

  if (!isMobileViewport()) {
    const scale = Math.min(0.90, Math.max(0.68, Math.min(vw / 1260, (vh - 106) / 820)));
    state.camera.scale = scale;
    state.camera.x = Math.round(vw / 2 - 752 * scale);
    state.camera.y = Math.round(64 + (vh - 106 - 820 * scale) / 2 - 44 * scale);
    applyCamera();
    return;
  }

  const hudEl = document.querySelector('.hud-bar');
  const hudBottom = hudEl ? Math.ceil(hudEl.getBoundingClientRect().bottom) : 84;
  const topSafe = hudBottom + 10;
  const bottomSafe = 46;
  const availH = Math.max(180, vh - topSafe - bottomSafe);

  const effectiveMode = mode === 'auto' ? (state.mobileViewMode || 'focus') : mode;
  state.mobileViewMode = effectiveMode;

  if (effectiveMode === 'overview') {
    const scale = Math.max(0.30, Math.min(0.75, Math.min((vw - 16) / 1148, availH / 836)));
    state.camera.scale = scale;
    state.camera.x = Math.round(vw / 2 - 752 * scale);
    state.camera.y = Math.round(topSafe + (availH - 820 * scale) / 2 - 44 * scale);
  } else {
    const isPortrait = vw <= 600;
    const scale = isPortrait
      ? Math.max(0.46, Math.min(0.60, vw / 720))
      : Math.max(0.48, Math.min(0.74, Math.min(vw / 1080, availH / 540)));
    const focusWorldX = isPortrait ? 555 : 740;
    state.camera.scale = scale;
    state.camera.x = Math.round(vw / 2 - focusWorldX * scale);
    state.camera.y = Math.round(topSafe - 44 * scale);
  }
  updateMobileZoomToggleLabel();
  applyCamera();
}

function screenToWorld(clientX, clientY) {
  return {
    x: (clientX - state.camera.x) / state.camera.scale,
    y: (clientY - state.camera.y) / state.camera.scale,
  };
}

function snapGrid(val) {
  return Math.round(val / 18) * 18;
}

/* =========================================================
   CARD FACTORIES (Reusable by Packs & Recipes Registries)
   ========================================================= */
function makeEnergySpec(count = 1, subtitle = '站点核心能源 · 调拨/征收') {
  return {
    kind: 'energy',
    tier: 'WAW',
    name: 'PE-能源箱',
    subtitle,
    sigil: 'energy',
    energyValue: 1,
    desc: '核心站点能源：用于支付周期征收，或点击顶栏【战术调拨卡包】撕开补给与高危袋。',
    aspects: ['energy'],
    count,
    stackable: true,
    stackKey: 'energy',
  };
}

function makeSingularitySpec() {
  return {
    kind: 'energy',
    tier: 'ALEPH',
    name: '高纯度奇点核',
    subtitle: '914/黑市珍品 · 抵 3 能源',
    sigil: 'energy',
    energyValue: 3,
    desc: '高密度能量奇点，一次可抵 3 份普通 PE-能源箱！',
    aspects: ['energy'],
    count: 1,
    stackable: true,
    stackKey: 'singularity',
  };
}

function makeProtocolSpec(proto) {
  return {
    kind: 'protocol',
    tier: proto.id === 'mnestics' ? 'HE' : 'TETH',
    name: proto.name,
    subtitle: proto.id === 'sra'
      ? '半径 260px · 休谟稳定场'
      : proto.id === 'faraday'
        ? '半径 250px · 模因屏蔽场'
        : proto.id === 'mnestics'
          ? '半径 260px · 双击显影脉冲'
          : 'SCP 定制收容协议',
    sigil: proto.icon,
    desc: proto.desc,
    aspects: ['protocol', ...(proto.id === 'amnestics' ? ['suppression'] : [])],
    radius: proto.id === 'sra'
      ? 260
      : proto.id === 'faraday'
        ? 250
        : proto.id === 'mnestics'
          ? ANTIMEME_CONFIG.mnesticRadius
          : null,
    radiusKind: proto.id === 'mnestics' ? 'teal' : 'blue',
    count: 1,
    stackable: true,
    stackKey: `proto-${proto.id}`,
    protoId: proto.id,
  };
}

function makePouchSpec(packId = 'standard') {
  const def = getPackDef(packId);
  return {
    kind: 'pouch',
    tier: def.tier,
    packId: def.id,
    name: def.name,
    subtitle: `${def.badge} · 双击撕开`,
    sigil: 'pouch',
    desc: def.desc,
    aspects: ['pouch'],
    count: 1,
    stackable: true,
    stackKey: `pouch-${def.id}`,
  };
}

function makeFearSpec() {
  return {
    kind: 'fear',
    tier: 'WAW',
    name: '精神污染 · 恐惧',
    subtitle: '45秒后侵蚀休谟 · 可用记忆删清洗',
    sigil: 'fear',
    desc: '直面异常残留的认知伤痕。放任消散会拉低休谟——试试用记忆删除剂或空转留声机净化它！',
    aspects: ['fear', 'danger'],
    count: 1,
    stackable: false,
    decayMax: 45,
    decayLeft: 45,
  };
}

function makeAgentSpec() {
  const roster = FACILITY_ECONOMY.agentRoster;
  const pick = roster[state.recruitCounter % roster.length];
  state.recruitCounter += 1;
  return {
    kind: 'personnel',
    tier: 'TETH',
    name: pick.name,
    subtitle: pick.subtitle,
    sigil: 'personnel',
    desc: '新招募的站点收容特工。可派驻收容室自动循环产电产钱，或在突破时出警镇压。',
    aspects: ['personnel', 'suppression'],
    san: 100,
    maxSan: 100,
    count: 1,
    stackable: false,
  };
}

function makeMtfSpec(name = 'MTF 九尾狐支援') {
  return {
    kind: 'personnel',
    tier: 'WAW',
    name,
    subtitle: '机动特遣队 · 专精镇压',
    sigil: 'suppression',
    desc: '全副武装的快速反应小队，高理智上限，可驻守高危室或在【收容突破】时瞬间镇压！',
    aspects: ['personnel', 'suppression'],
    san: 120,
    maxSan: 120,
    count: 1,
    stackable: false,
  };
}

function makeDClassSpec(count = 2) {
  return {
    kind: 'personnel',
    tier: 'ZAYIN',
    name: 'D 级消耗人员',
    subtitle: '高危探雷 · 可堆叠',
    sigil: 'personnel',
    desc: '廉价消耗型实验人员。可派驻收容室自动产电，或投入黄铜四档转化炉试验。',
    aspects: ['personnel'],
    san: 60,
    maxSan: 60,
    count,
    stackable: true,
    stackKey: 'dclass',
  };
}

function makeClueSpec(name = '机密交叉实验报告', subtitle = '限时线索 · 60秒后归档', tier = 'HE') {
  return {
    kind: 'clue',
    tier,
    name,
    subtitle,
    sigil: 'clue',
    desc: '珍贵的异常密文：可两份拼合为高危禁闭袋，或拖入【组织交涉】征召 MTF！',
    aspects: ['clue'],
    count: 1,
    stackable: false,
    decayMax: 65,
    decayLeft: 65,
  };
}

function makeAnomalyCardSpec(anom) {
  return {
    kind: 'anomaly',
    tier: anom.tier,
    level: 1,
    name: anom.name,
    subtitle: `${anom.code} · ${anom.scpClass}`,
    aspects: [
      'anomaly',
      ...(anom.metaTrait === 'memetic' ? ['memetic'] : []),
      ...(anom.tier === 'WAW' || anom.tier === 'ALEPH' ? ['danger'] : []),
    ],
    radius: anom.metaTrait === 'memetic' ? 265 : anom.metaTrait === 'weather-spread' ? 260 : anom.weather === 'embers' ? 255 : null,
    radiusKind: anom.metaTrait === 'memetic' || anom.weather === 'embers' ? 'danger' : 'gold',
    count: 1,
    stackable: false,
    anomalyData: anom,
  };
}

/* =========================================================
   ASPECT & SLOT MATCHING + SPAWNING
   ========================================================= */
function isCardCloakedAntimeme(card) {
  if (card?.kind !== 'anomaly' || card.anomalyData?.metaTrait !== 'antimeme') return false;
  return computeAntimemeStage(card, state.spatial.mnesticRevealed?.has(card.id)) === 'cloaked';
}

function cardMatchesSlot(card, slot) {
  if (!card || !slot) return false;
  if (isCardCloakedAntimeme(card)) return false;
  return slot.req.some((reqAspect) => card.aspects.includes(reqAspect));
}

function verbCanAcceptCard(verb, card) {
  if (verb.status === 'complete') return false;
  if (verb.status === 'running' && verb.kind !== 'breach') return false;
  return verb.slots.some((s) => !s.card && cardMatchesSlot(card, s));
}

function findOpenSpotNear(cx, cy) {
  for (let ring = 0; ring < 18; ring++) {
    const angle = ring * 1.15;
    const dist = 142 + ring * 26;
    const tx = snapGrid(Math.max(200, Math.min(2600, cx + Math.cos(angle) * dist)));
    const ty = snapGrid(Math.max(200, Math.min(1700, cy + Math.sin(angle) * dist)));
    const overlapsCard = state.cards.some((c) => Math.abs(c.x - tx) < 126 && Math.abs(c.y - ty) < 156);
    const overlapsVerb = state.verbs.some((v) => Math.abs(v.x - tx) < 126 && Math.abs(v.y - ty) < 126);
    if (!overlapsCard && !overlapsVerb) return { x: tx, y: ty };
  }
  return { x: snapGrid(cx + 150), y: snapGrid(cy) };
}

function spawnOrStackCard(cardSpec, nearX, nearY) {
  if (cardSpec.stackable && cardSpec.stackKey) {
    const existing = state.cards.find((c) => c.stackable && c.stackKey === cardSpec.stackKey);
    if (existing) {
      existing.count += cardSpec.count || 1;
      renderCards();
      return existing;
    }
  }
  const pos = findOpenSpotNear(nearX, nearY);
  const created = {
    id: uid('card'),
    count: 1,
    decayMax: null,
    decayLeft: null,
    ...cardSpec,
    x: pos.x,
    y: pos.y,
  };
  state.cards.push(created);
  renderCards();
  return created;
}

/* Deploy Anomaly or Ascend Existing Duplicate (Lv.2+), Auto-Housing into Open Containment Room! */
function deployOrAscendAnomaly(anom, nearX = 560, nearY = 502) {
  recordAnomalyCodex(anom.code);

  // 1. Check housed rooms first for duplicate ascension
  const housedRoom = state.rooms.find((r) => r.anomalyCard?.anomalyData?.code === anom.code);
  if (housedRoom?.anomalyCard) {
    const existing = housedRoom.anomalyCard;
    existing.level = (existing.level || 1) + 1;
    existing.anomalyData.energyYield = Math.round(existing.anomalyData.energyYield * 1.3);
    existing.anomalyData.maxStability += 1;
    existing.anomalyData.stability = existing.anomalyData.maxStability;
    existing.subtitle = `${existing.anomalyData.code} · Lv.${existing.level} 升阶`;
    renderFacilityRooms();
    spawnRoomFloatPop(housedRoom.id, `Lv.${existing.level} 升阶!`);
    pushTicker(`[收容升阶] ${housedRoom.code} 内的 ${existing.name} 重复启封升格为 Lv.${existing.level}（产能 +30%、稳度上限 +1）！`, 'good');
    return { ascended: true, card: existing, room: housedRoom };
  }

  // 2. Check loose desk anomalies for duplicate ascension
  const existing = state.cards.find((c) => c.kind === 'anomaly' && c.anomalyData?.code === anom.code);
  if (existing) {
    existing.level = (existing.level || 1) + 1;
    existing.anomalyData.energyYield = Math.round(existing.anomalyData.energyYield * 1.3);
    existing.anomalyData.maxStability += 1;
    existing.anomalyData.stability = existing.anomalyData.maxStability;
    existing.subtitle = `${existing.anomalyData.code} · Lv.${existing.level} 升阶`;
    touchAntimemeCard(existing);
    renderCards();
    pushTicker(`[收容升阶] 重复启封 ${existing.name}！已升格为 Lv.${existing.level}（基础产能 +30%、稳定上限 +1）！`, 'good');
    return { ascended: true, card: existing };
  }

  // 3. Brand-new anomaly: auto-house into the best open undamaged Containment Room!
  const spec = {
    id: uid('card'),
    count: 1,
    decayMax: null,
    decayLeft: null,
    ...makeAnomalyCardSpec(anom),
    x: nearX,
    y: nearY,
  };
  const preferIsolated = anom.metaTrait === 'memetic' || anom.tier === 'WAW' || anom.tier === 'ALEPH';
  const openRooms = state.rooms.filter((r) => r.built && !r.damaged && !r.anomalyCard);
  const chosenRoom =
    (preferIsolated ? openRooms.find((r) => r.isolated) : openRooms.find((r) => !r.isolated)) ||
    openRooms[0];

  if (chosenRoom) {
    chosenRoom.anomalyCard = spec;
    chosenRoom.progress = 0;
    renderFacilityRooms();
    spawnRoomFloatPop(chosenRoom.id, '已收容入室');
    pushTicker(`[自动入室] ${spec.name} 已关押进 ${chosenRoom.code}！派驻特工即可自动产电产钱！`, 'good');
    return { ascended: false, card: spec, room: chosenRoom };
  }

  const card = spawnOrStackCard(makeAnomalyCardSpec(anom), nearX, nearY);
  pushTicker(`[收容室已满] ${card.name} 暂落中枢桌面——请花经费 ₵ 扩建新的收容室！`, 'warn');
  return { ascended: false, card };
}

/* =========================================================
   SCHEME D SPATIAL RENDERER (Driven by spatial-rules.js)
   ========================================================= */
function renderSpatialLayer() {
  const svg = $('tetherSvg');
  const lblSvg = $('linkLabelsSvg');
  let out = '';
  let labelsOut = '';

  const hasBreach = state.verbs.some((v) => v.kind === 'breach');
  const pipeCls = `conduit-pipe ${hasBreach ? 'alarm' : ''}`;
  CONDUIT_PIPES.forEach((d) => {
    out += `<path class="${pipeCls}" d="${d}" />`;
  });

  $('sectorB1')?.classList.toggle('sector-alarm', hasBreach);
  $('sectorB2')?.classList.toggle('sector-alarm', hasBreach);

  // Engineering Compass Radius Rings
  const focusId = state.dragging?.cardId || state.selectedCardId;
  state.cards.forEach((card) => {
    if (!card.radius) return;
    const isFocused = card.id === focusId;
    if (!isFocused && card.kind !== 'protocol') return;
    const c = cardCenter(card);
    const rCls = card.radiusKind === 'gold'
      ? 'gold'
      : card.radiusKind === 'danger'
        ? 'danger'
        : card.radiusKind === 'teal'
          ? 'teal'
          : '';
    const op = isFocused ? 0.95 : 0.4;
    out += `<circle class="compass-ring ${rCls}" cx="${c.x}" cy="${c.y}" r="${card.radius}" style="opacity:${op};" />`;
    if (isFocused) {
      const labelColor = card.radiusKind === 'teal' ? 'rgba(31,122,115,0.85)' : 'rgba(54,87,120,0.75)';
      out += `<line x1="${c.x}" y1="${c.y}" x2="${c.x + card.radius}" y2="${c.y}" stroke="${labelColor}" stroke-dasharray="3 3" />`;
      out += `<text x="${c.x + card.radius - 36}" y="${c.y - 6}" font-family="JetBrains Mono, monospace" font-size="9.5" font-weight="700" fill="${labelColor}">R=${card.radius}</text>`;
    }
  });

  // Declarative Spatial Graph Evaluation
  state.spatial = evaluateSpatialGraph(state.cards);

  state.spatial.links.forEach((lk) => {
    const mx = (lk.from.x + lk.to.x) / 2;
    const my = (lk.from.y + lk.to.y) / 2;
    const strokeCol = lk.color === 'red'
      ? '#a63432'
      : lk.color === 'gold'
        ? '#9e6f2c'
        : lk.color === 'teal'
          ? '#1f7a73'
          : '#365778';
    out += `<path class="rel-line ${lk.color}" d="M ${lk.from.x} ${lk.from.y} Q ${mx} ${my - 12} ${lk.to.x} ${lk.to.y}" />`;
    const bw = Math.max(60, lk.label.length * 10 + 12);
    labelsOut += `
      <rect class="rel-label-bg" x="${mx - bw / 2}" y="${my - 9}" width="${bw}" height="18" rx="9" stroke="${strokeCol}" />
      <text class="rel-label-text" x="${mx}" y="${my}" fill="${strokeCol}">${lk.label}</text>
    `;
  });

  // Magnetic Verb Tethers
  state.verbs.forEach((verb) => {
    if (!verb.magnetic || verb.status !== 'running') return;
    const magSlot = verb.slots.find((s) => s.magnetic && !s.card);
    if (!magSlot) return;
    const rem = verb.duration - verb.elapsed;
    if (verb.kind === 'time' && rem > 12) return;
    const candidate = state.cards.find((c) => cardMatchesSlot(c, magSlot));
    if (!candidate) return;
    const x1 = verb.x + 59;
    const y1 = verb.y + 59;
    const x2 = candidate.x + 68;
    const y2 = candidate.y + 89;
    const cls = verb.kind === 'breach' ? 'tether-line' : 'tether-line gold-tether';
    out += `<path class="${cls}" d="M ${x1} ${y1} Q ${(x1 + x2) / 2} ${Math.min(y1, y2) - 44} ${x2} ${y2}" />`;
  });

  svg.innerHTML = out;
  if (lblSvg) lblSvg.innerHTML = labelsOut;
  syncMetaUiDom();
}

/* =========================================================
   SCP META UI ANOMALIES SYNC & MNESTIC PULSE (v0.4)
   ========================================================= */
function syncMetaUiDom() {
  const infectedMap = state.spatial.memeticInfected || new Map();
  const revealedSet = state.spatial.mnesticRevealed || new Set();
  let cloakedCount = 0;

  document.querySelectorAll('#cardsLayer .desk-card').forEach((el) => {
    const card = state.cards.find((c) => c.id === el.dataset.cardId);
    if (!card) return;
    const nameEl = el.querySelector('.dc-name');
    const subEl = el.querySelector('.dc-sub');
    const isAntimeme = card.kind === 'anomaly' && card.anomalyData?.metaTrait === 'antimeme';
    const isRevealedByField = revealedSet.has(card.id);
    const stage = isAntimeme ? computeAntimemeStage(card, isRevealedByField) : 'clear';

    if (isAntimeme) {
      const st = ensureAntimemeState(card);
      st.stage = stage;
      if (stage === 'cloaked') cloakedCount += 1;
      const locked = isRevealedByField || (st.mnesticLockCycles || 0) > 0;
      el.classList.toggle('is-antimeme-fading', stage === 'fading');
      el.classList.toggle('is-antimeme-cloaked', stage === 'cloaked');
      el.classList.toggle('is-mnestic-locked', locked);
    }

    const memInfo = infectedMap.get(card.id);
    const showMemetic = Boolean(memInfo) && stage !== 'cloaked';
    el.classList.toggle('is-memetic-corrupted', showMemetic);

    if (!nameEl || !subEl) return;
    if (stage === 'cloaked') {
      nameEl.textContent = ANTIMEME_CONFIG.cloakedMask.name;
      subEl.textContent = ANTIMEME_CONFIG.cloakedMask.subtitle;
    } else if (stage === 'fading') {
      nameEl.textContent = ANTIMEME_CONFIG.fadingMask.name;
      subEl.textContent = ANTIMEME_CONFIG.fadingMask.subtitle;
    } else if (showMemetic) {
      const glitch = getMemeticCorruptedDisplay(card, memInfo.sourceSprite, state.metaPhase);
      nameEl.textContent = glitch.name;
      subEl.textContent = glitch.subtitle;
    } else {
      nameEl.textContent = card.name;
      if (isAntimeme) {
        const lock = card.antimemeState?.mnesticLockCycles || 0;
        subEl.textContent = lock > 0
          ? `${card.anomalyData.code} · 记忆显影锁定 (${lock}周期)`
          : isRevealedByField
            ? `${card.anomalyData.code} · W级显影场锚定`
            : card.subtitle;
      } else {
        subEl.textContent = card.subtitle;
      }
    }
  });

  const humeStat = $('humeVal')?.closest('.hud-stat');
  if (humeStat) {
    humeStat.classList.toggle('hume-unregistered', cloakedCount > 0);
    humeStat.title = cloakedCount > 0
      ? `警告：检测到 ${cloakedCount} 处未登记休谟损耗（桌上存在隐身逆模因异常，需 W级记忆强化剂显影）`
      : '站点休谟现实稳定指数';
  }
}

function triggerMnesticPulse(card) {
  if (!card || card.protoId !== 'mnestics') return;
  const center = cardCenter(card);
  const stillExists = card.count > 1;
  if (stillExists) card.count -= 1;
  else {
    state.cards = state.cards.filter((c) => c.id !== card.id);
    if (state.selectedCardId === card.id) closeInspectorDrawer();
  }

  sound.playMnesticPulse();
  const world = $('deskWorld');
  if (world) {
    const wave = document.createElement('div');
    wave.className = 'mnestic-pulse-wave';
    wave.style.left = `${center.x}px`;
    wave.style.top = `${center.y}px`;
    world.appendChild(wave);
    setTimeout(() => wave.remove(), 1100);
  }

  let revealedCount = 0;
  let totalAntimeme = 0;
  state.cards.forEach((c) => {
    if (c.kind === 'anomaly' && c.anomalyData?.metaTrait === 'antimeme') {
      totalAntimeme += 1;
      const prevStage = computeAntimemeStage(c, state.spatial.mnesticRevealed?.has(c.id));
      if (prevStage !== 'clear') revealedCount += 1;
      touchAntimemeCard(c);
      c.antimemeState.mnesticLockCycles = ANTIMEME_CONFIG.mnesticPulseLockCycles;
    }
  });

  if (revealedCount > 0) {
    pushTicker(
      `[W级显影脉冲] 记忆扫描波掠过全站！强制显形 ${revealedCount} 份隐身逆模因档案并锁定 ${ANTIMEME_CONFIG.mnesticPulseLockCycles} 周期抗遗忘！`,
      'good',
    );
  } else if (totalAntimeme > 0) {
    pushTicker(
      `[W级显影脉冲] 已为桌上 ${totalAntimeme} 份逆模因档案注入抗遗忘锚定（维持 ${ANTIMEME_CONFIG.mnesticPulseLockCycles} 周期）。`,
      'good',
    );
  } else {
    pushTicker('[W级显影脉冲] 全站记忆扫描完毕，当前未发现隐身逆模因目标。', 'info');
  }

  renderCards();
  renderSpatialLayer();
  if (stillExists && state.selectedCardId === card.id) openInspectorDrawer(card.id);
}

/* =========================================================
   RENDER VERBS & CARDS
   ========================================================= */
function renderVerbs() {
  const layer = $('verbsLayer');
  layer.innerHTML = '';
  const dragCard = state.dragging ? state.cards.find((c) => c.id === state.dragging.cardId) : null;

  state.verbs.forEach((verb) => {
    const el = document.createElement('div');
    const glows = dragCard && verbCanAcceptCard(verb, dragCard);
    el.className = `verb-tile verb-${verb.kind} ${glows ? 'accept-glow' : ''}`;
    el.dataset.verbId = verb.id;
    el.style.left = `${verb.x}px`;
    el.style.top = `${verb.y}px`;

    const pct = verb.status === 'running' ? Math.min(1, verb.elapsed / verb.duration) : verb.status === 'complete' ? 1 : 0;
    const offset = RING_CIRC * (1 - pct);
    const rem = Math.max(0, verb.duration - verb.elapsed).toFixed(1);
    const subText = verb.kind === 'time' ? `需 ${currentUpkeepNeed()} 能源` : verb.en;

    el.innerHTML = `
      <svg class="verb-ring-svg" viewBox="0 0 124 124">
        <circle class="verb-ring-bg" cx="62" cy="62" r="56" />
        <circle class="verb-ring-fg" cx="62" cy="62" r="56" stroke-dasharray="${RING_CIRC.toFixed(1)}" stroke-dashoffset="${offset.toFixed(1)}" />
      </svg>
      ${verb.magnetic ? `<span class="verb-magnet-badge" title="磁力吸槽">${sigil('magnet')}</span>` : ''}
      ${verb.status === 'complete' ? '<span class="verb-ready-badge">点击收集</span>' : ''}
      <div class="verb-icon">${sigil(verb.sigil || verb.kind)}</div>
      <div class="verb-name">${verb.name}</div>
      <div class="verb-sub">${subText}</div>
      ${verb.status === 'running' ? `<span class="verb-timer-badge">${rem}s</span>` : ''}
    `;

    el.addEventListener('click', (e) => {
      e.stopPropagation();
      sound.playClick();
      if (verb.status === 'complete') collectVerbOutputs(verb);
      else openVerbDrawer(verb.id);
    });
    layer.appendChild(el);
  });

  renderSpatialLayer();
}

function restockPackShelf() {
  Object.values(PACK_DEFS).forEach((def) => {
    const unlocked = state.cycle >= (def.unlockCycle || 1);
    state.shelfStock[def.id] = unlocked ? (def.stockPerCycle || 1) : 0;
  });
  renderPackShelf();
}

function shelfSlotCanAccept(packId, card) {
  const def = getPackDef(packId);
  if (!card?.aspects?.includes('energy')) return false;
  if (state.cycle < (def.unlockCycle || 1)) return false;
  if ((state.shelfStock[packId] || 0) <= 0) return false;
  return getDeskTotalEnergy() >= def.costEnergy;
}

function buyPackFromShelf(packId, spawnX = null) {
  const def = getPackDef(packId);
  if (state.cycle < (def.unlockCycle || 1)) {
    pushTicker(`【${def.short}】将于第 ${def.unlockCycle} 周期解锁补货。`, 'info');
    return false;
  }
  if ((state.shelfStock[packId] || 0) <= 0) {
    pushTicker(`【${def.short}】本周期库存已售罄，下一周期将自动补货！`, 'warn');
    return false;
  }
  if (!consumeEnergyFromDesk(def.costEnergy)) {
    pushTicker(`桌面能源不足：调拨【${def.short}】需要 ${def.costEnergy} 能源。`, 'warn');
    return false;
  }
  state.shelfStock[packId] -= 1;
  sound.playStamp();
  pushTicker(`[购包启封] 消耗 ${def.costEnergy} 能源，已取出【${def.short}】—— 滑动或点击即可撕开！`, 'good');
  renderPackShelf();
  renderCards();
  closeInspectorDrawer();
  openPackTearModal(packId);
  return true;
}

function renderPackShelf() {
  const container = $('packShelfSlots');
  if (!container) return;
  container.innerHTML = '';

  const dragCard = state.dragging ? state.cards.find((c) => c.id === state.dragging.cardId) : null;

  Object.values(PACK_DEFS).forEach((def) => {
    const unlocked = state.cycle >= (def.unlockCycle || 1);
    const stock = state.shelfStock[def.id] || 0;
    const glows = Boolean(dragCard && shelfSlotCanAccept(def.id, dragCard));

    const el = document.createElement('div');
    el.className = `shelf-slot ${!unlocked ? 'is-locked' : stock <= 0 ? 'is-empty' : ''} ${glows ? 'accept-glow' : ''}`;
    el.dataset.packId = def.id;
    el.innerHTML = `
      <canvas width="260" height="375"></canvas>
      <div class="shelf-meta">
        <div class="shelf-name-row">
          <span class="shelf-name">${def.short}</span>
          <span class="shelf-cost">${def.costEnergy} 能源</span>
        </div>
        <div class="shelf-sub">${def.badge} · ${def.id === 'logistics' ? '专出协议/MTF' : def.id === 'highrisk' ? 'WAW/ALEPH 必出' : def.id === 'blackmarket' ? '914/奇点/密文' : '稳健收容异常'}</div>
        <div class="shelf-stock-row">
          <span>${!unlocked ? `第 ${def.unlockCycle} 周期解锁` : stock > 0 ? `本周期余 ${stock}/${def.stockPerCycle}` : '本周期已售罄'}</span>
          <span>${unlocked && stock > 0 ? '拖能源 / 点击' : '等待补货'}</span>
        </div>
      </div>
    `;
    renderFoilPack(el.querySelector('canvas'), { theme: def.foilTheme, tear: 0, title: def.short });
    el.addEventListener('click', (e) => {
      e.stopPropagation();
      const rect = el.getBoundingClientRect();
      const wp = screenToWorld(rect.left + rect.width / 2, rect.bottom + 40);
      buyPackFromShelf(def.id, wp.x);
    });
    container.appendChild(el);
  });
}

function updateCycleHudBar() {
  const pct = Math.min(1, state.cycleElapsed / state.cycleDuration);
  const fill = $('cycleBarFill');
  const sec = $('cycleSecLeft');
  if (fill) fill.style.width = `${(pct * 100).toFixed(1)}%`;
  if (sec) sec.textContent = `${Math.max(0, state.cycleDuration - state.cycleElapsed).toFixed(0)}s`;
}

/* =========================================================
   v0.6 BLUEPRINT FACILITY MANAGEMENT ENGINE (Rooms, SAN, Recruitment, Auto-Work)
   ========================================================= */
function ensureCardSan(card) {
  if (!card || card.kind !== 'personnel') return;
  if (typeof card.maxSan !== 'number') {
    card.maxSan = card.tier === 'WAW' ? 120 : card.tier === 'ZAYIN' ? 60 : 100;
  }
  if (typeof card.san !== 'number') card.san = card.maxSan;
}

function sanLevelClass(card) {
  ensureCardSan(card);
  const pct = card.maxSan > 0 ? card.san / card.maxSan : 1;
  if (pct <= 0.3) return 'low';
  if (pct <= 0.6) return 'mid';
  return '';
}

function roomCanAcceptCard(room, card) {
  if (!room || !card || !room.built || room.damaged) return null;
  if (card.kind === 'anomaly' && !card.anomalyData?.breached && !room.anomalyCard) return 'anomaly';
  if (card.kind === 'personnel' && !room.agentCard) return 'agent';
  if ((card.kind === 'protocol' || card.kind === 'ego') && !room.deviceCard) return 'device';
  return null;
}

function restBayCanAcceptCard(card) {
  return Boolean(card && card.kind === 'personnel' && !state.restBay.agentCard);
}

function extractOneFromDesk(card) {
  if (card.count > 1) {
    card.count -= 1;
    const copy = structuredClone(card);
    copy.id = uid('card');
    copy.count = 1;
    ensureCardSan(copy);
    return copy;
  }
  state.cards = state.cards.filter((c) => c.id !== card.id);
  ensureCardSan(card);
  return card;
}

function slotCardIntoRoom(card, room, slotKind) {
  if (!card || !room || !slotKind) return false;
  const unit = extractOneFromDesk(card);
  if (slotKind === 'anomaly') {
    room.anomalyCard = unit;
    room.progress = 0;
    recordAnomalyCodex(unit.anomalyData?.code);
  } else if (slotKind === 'agent') {
    room.agentCard = unit;
  } else if (slotKind === 'device') {
    room.deviceCard = unit;
  }
  if (state.selectedCardId === unit.id && slotKind !== 'anomaly') closeInspectorDrawer();
  sound.playStamp();
  renderFacilityRooms();
  renderB3SupportBay();
  renderCards();
  updateEconomyHUD();
  return true;
}

function ejectFromRoom(room, slotKind) {
  if (!room) return;
  const key = slotKind === 'anomaly' ? 'anomalyCard' : slotKind === 'agent' ? 'agentCard' : 'deviceCard';
  const unit = room[key];
  if (!unit) return;
  room[key] = null;
  if (slotKind === 'anomaly' || slotKind === 'agent') room.progress = 0;
  const targetX = slotKind === 'anomaly' ? 560 : 620;
  const targetY = slotKind === 'anomaly' ? 502 : 694;
  spawnOrStackCard(unit, targetX, targetY);
  sound.playClick();
  renderFacilityRooms();
  renderB3SupportBay();
  renderCards();
  updateEconomyHUD();
}

function slotCardIntoRestBay(card) {
  if (!restBayCanAcceptCard(card)) return false;
  const unit = extractOneFromDesk(card);
  state.restBay.agentCard = unit;
  sound.playStamp();
  pushTicker(`[休养轮休] ${unit.name} 已进入心理休养室恢复理智。`, 'info');
  renderB3SupportBay();
  renderCards();
  return true;
}

function ejectFromRestBay() {
  const unit = state.restBay.agentCard;
  if (!unit) return;
  state.restBay.agentCard = null;
  spawnOrStackCard(unit, 560, 694);
  sound.playClick();
  renderB3SupportBay();
  renderCards();
}

function buildRoom(roomId) {
  const room = state.rooms.find((r) => r.id === roomId);
  if (!room || room.built) return;
  if (state.funds < room.buildCost) {
    pushTicker(`运营经费不足：扩建 ${room.code} 需要 ₵${room.buildCost}。`, 'warn');
    return;
  }
  state.funds -= room.buildCost;
  room.built = true;
  room.level = 1;
  room.damaged = false;
  sound.playUnlock();
  pushTicker(`[设施扩建] 已建成 ${room.code}（${room.isolated ? '双层铅壁隔离室' : '常规观测收容室'}），可拖入怪物关押！`, 'good');
  updateEconomyHUD();
  renderFacilityRooms();
  renderB3SupportBay();
}

function upgradeRoom(roomId) {
  const room = state.rooms.find((r) => r.id === roomId);
  if (!room || !room.built || room.level >= 3) return;
  const upg = getRoomUpgradeDef(room.level);
  if (state.funds < upg.upgradeCost) {
    pushTicker(`经费不足：升级 ${room.code} 至 Lv.${room.level + 1} 需要 ₵${upg.upgradeCost}。`, 'warn');
    return;
  }
  state.funds -= upg.upgradeCost;
  room.level += 1;
  const nextDef = getRoomUpgradeDef(room.level);
  sound.playUnlock();
  spawnRoomFloatPop(room.id, `升级 ${nextDef.label}`);
  pushTicker(`[设施升级] ${room.code} 已强化为【${nextDef.label}】，产能提升且更耐突破！`, 'good');
  updateEconomyHUD();
  renderFacilityRooms();
  renderB3SupportBay();
}

function repairRoom(roomId) {
  const room = state.rooms.find((r) => r.id === roomId);
  if (!room || !room.damaged) return;
  const cost = FACILITY_ECONOMY.repairDoorCost;
  if (state.funds < cost) {
    pushTicker(`经费不足：修复 ${room.code} 防爆门需要 ₵${cost}。`, 'warn');
    return;
  }
  state.funds -= cost;
  room.damaged = false;
  room.progress = 0;
  sound.playStamp();
  spawnRoomFloatPop(room.id, '防爆门已修复');
  pushTicker(`[设施抢修] ${room.code} 防爆门修复完毕，已恢复自动收容运转！`, 'good');
  updateEconomyHUD();
  renderFacilityRooms();
  renderB3SupportBay();
}

function upgradeRestBay() {
  const cur = REST_BAY_UPGRADES[state.restBay.level];
  if (!cur || !cur.upgradeCost) return;
  if (state.funds < cur.upgradeCost) {
    pushTicker(`经费不足：升级心理休养室需要 ₵${cur.upgradeCost}。`, 'warn');
    return;
  }
  state.funds -= cur.upgradeCost;
  state.restBay.level += 1;
  sound.playUnlock();
  pushTicker('[设施升级] 心理休养室已升级为 Lv.2 深度安神舱，理智恢复速度大幅提升！', 'good');
  updateEconomyHUD();
  renderB3SupportBay();
}

function recruitPersonnel(kind) {
  const cost = FACILITY_ECONOMY.recruitCosts[kind];
  if (!cost || state.funds < cost) {
    pushTicker(`经费不足：招募该单位需要 ₵${cost || 0}。`, 'warn');
    return;
  }
  state.funds -= cost;
  let created = null;
  if (kind === 'dclass') created = spawnOrStackCard(makeDClassSpec(2), 704, 694);
  else if (kind === 'agent') created = spawnOrStackCard(makeAgentSpec(), 560, 694);
  else if (kind === 'mtf') created = spawnOrStackCard(makeMtfSpec(), 620, 694);
  sound.playStamp();
  updateEconomyHUD();
  renderB3SupportBay();
  renderFacilityRooms();
  if (created?.id) {
    pushTicker(`[人员招募] 花费 ₵${cost}，【${created.name}】已抵达 B3 整备区待命！`, 'good');
    const el = document.querySelector(`.desk-card[data-card-id="${created.id}"]`);
    if (el) {
      el.classList.add('just-deployed');
      setTimeout(() => el.classList.remove('just-deployed'), 850);
    }
  }
}

function dispatchBreachResponse() {
  const breachVerb = state.verbs.find((v) => v.kind === 'breach');
  if (!breachVerb) return;
  const slot = breachVerb.slots[0];
  if (!slot || slot.card) return;

  // Prefer MTF > Agent > Amnestics > D-Class on desk first, then stationed rooms
  const rankCard = (c) => {
    if (!c) return -1;
    if (c.tier === 'WAW' && c.kind === 'personnel') return 4;
    if (c.kind === 'personnel' && c.aspects.includes('suppression')) return 3;
    if (c.protoId === 'amnestics') return 2;
    if (c.kind === 'personnel') return 1;
    return -1;
  };

  const deskCandidates = state.cards.filter((c) => cardMatchesSlot(c, slot)).sort((a, b) => rankCard(b) - rankCard(a));
  if (deskCandidates.length > 0) {
    slotCardIntoVerb(deskCandidates[0], breachVerb, slot);
    renderVerbs();
    renderCards();
    renderB3SupportBay();
    return;
  }

  // Pull an on-duty agent from an undamaged room if desk has no responders
  const roomWithAgent = state.rooms
    .filter((r) => r.agentCard && cardMatchesSlot(r.agentCard, slot))
    .sort((a, b) => rankCard(b.agentCard) - rankCard(a.agentCard))[0];
  if (roomWithAgent) {
    const responder = roomWithAgent.agentCard;
    roomWithAgent.agentCard = null;
    roomWithAgent.progress = 0;
    slot.card = responder;
    sound.playStamp();
    pushTicker(`[紧急出警] 已从 ${roomWithAgent.code} 抽调【${responder.name}】紧急镇压收容突破！`, 'warn');
    renderFacilityRooms();
    resolveBreachSuppressed(breachVerb);
    renderB3SupportBay();
    return;
  }

  pushTicker('当前没有可用镇压人员或记忆删除剂！请立即在安保处招募或开后勤补给袋！', 'warn');
}

function spawnRoomFloatPop(roomId, text, isWarn = false) {
  const el = document.querySelector(`.facility-room[data-room-id="${roomId}"]`);
  if (!el) return;
  const pop = document.createElement('div');
  pop.className = `room-float-pop ${isWarn ? 'warn' : ''}`;
  pop.textContent = text;
  el.appendChild(pop);
  setTimeout(() => pop.remove(), 1200);
}

function triggerRoomBreach(room, reason = '稳定度归零') {
  if (!room || !room.anomalyCard) return;
  const anomCard = room.anomalyCard;
  room.anomalyCard = null;
  room.damaged = true;
  room.progress = 0;

  if (room.agentCard) {
    const hurtAgent = room.agentCard;
    room.agentCard = null;
    ensureCardSan(hurtAgent);
    hurtAgent.san = Math.max(0, hurtAgent.san - 25);
    spawnOrStackCard(hurtAgent, 580, 694);
  }

  anomCard.originRoomId = room.id;
  anomCard.x = 520;
  anomCard.y = 502;
  state.cards.push(anomCard);
  spawnRoomFloatPop(room.id, '破门突破!', true);
  renderFacilityRooms();
  renderB3SupportBay();
  spawnBreachVerb(anomCard, `${room.code} ${reason}`);
}

function adjustRoomAnomalyStability(room, delta, reason = '') {
  if (!room?.anomalyCard?.anomalyData) return;
  const a = room.anomalyCard.anomalyData;
  const prev = a.stability;
  a.stability = Math.max(0, Math.min(a.maxStability, a.stability + delta));
  if (a.stability === prev) return;
  if (delta < 0 && a.stability === 1) {
    sound.playMemeticGlitch();
    spawnRoomFloatPop(room.id, '稳度危急 1!', true);
    pushTicker(`[收容预警] ${room.code} 内 ${room.anomalyCard.name} 稳定度降至 1/${a.maxStability}（${reason}）！`, 'warn');
  } else if (a.stability <= 0) {
    triggerRoomBreach(room, reason || '稳定度归零');
    return;
  }
  renderFacilityRooms();
}

function renderFacilityRooms() {
  const g1 = $('roomsGridB1');
  const g2 = $('roomsGridB2');
  if (!g1 || !g2) return;
  g1.innerHTML = '';
  g2.innerHTML = '';
  roomDioramaCanvases.clear();

  const dragCard = state.dragging ? state.cards.find((c) => c.id === state.dragging.cardId) : null;

  state.rooms.forEach((room) => {
    const mount = room.wing === 'B1' ? g1 : g2;
    const el = document.createElement('div');
    const acceptKind = dragCard ? roomCanAcceptCard(room, dragCard) : null;
    const isWorking = Boolean(room.built && !room.damaged && room.anomalyCard && room.agentCard);

    el.className = `facility-room ${room.isolated ? 'is-isolated' : ''} ${!room.built ? 'room-unbuilt' : ''} ${room.damaged ? 'room-damaged' : ''} ${isWorking ? 'room-working' : ''} ${acceptKind ? 'room-accept' : ''}`;
    el.dataset.roomId = room.id;

    if (!room.built) {
      const canAfford = state.funds >= room.buildCost;
      el.innerHTML = `
        <div class="room-unbuilt-code">${room.code} · 空置蓝图位</div>
        <div class="room-unbuilt-desc">${room.isolated ? '双层铅壁隔离舱<br/>阻断模因 · 抗高危' : '常规观测收容舱<br/>自动产电速度 +20%'}</div>
        <button class="room-build-btn" ${canAfford ? '' : 'disabled'}>+ 扩建收容室 ₵${room.buildCost}</button>
      `;
      el.querySelector('.room-build-btn').addEventListener('click', (e) => {
        e.stopPropagation();
        buildRoom(room.id);
      });
      mount.appendChild(el);
      return;
    }

    const upg = getRoomUpgradeDef(room.level);
    const canUpgrade = room.level < 3 && state.funds >= upg.upgradeCost;
    const headActionHtml = room.damaged
      ? `<button class="room-mini-btn danger" data-act="repair" ${state.funds >= FACILITY_ECONOMY.repairDoorCost ? '' : 'disabled'}>修门 ₵${FACILITY_ECONOMY.repairDoorCost}</button>`
      : room.level < 3
        ? `<button class="room-mini-btn" data-act="upgrade" ${canUpgrade ? '' : 'disabled'} title="升级防爆门与收容力场">升Lv${room.level + 1} ₵${upg.upgradeCost}</button>`
        : `<span class="room-lv-tag">MAX</span>`;

    if (room.damaged) {
      const anomNote = room.anomalyCard ? `已押回：${room.anomalyCard.name}` : '防爆门已被突破撞毁';
      el.innerHTML = `
        <div class="room-head">
          <span class="room-code-pill">${room.code} <span class="room-lv-tag">Lv.${room.level}</span></span>
          ${headActionHtml}
        </div>
        <div class="room-damaged-banner">
          <div>BREACHED · 门锁损毁</div>
          <div style="font-weight:600;font-size:9.5px;color:var(--ink-soft);">${anomNote}</div>
          <button class="room-mini-btn danger" data-act="repair" ${state.funds >= FACILITY_ECONOMY.repairDoorCost ? '' : 'disabled'}>立即抢修 ₵${FACILITY_ECONOMY.repairDoorCost}</button>
        </div>
      `;
      el.querySelectorAll('[data-act="repair"]').forEach((btn) =>
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          repairRoom(room.id);
        })
      );
      mount.appendChild(el);
      return;
    }

    // Anomaly Slot HTML
    let anomHtml = `
      <div class="room-anom-slot is-empty" data-slot="anomaly" title="拖入异常卡关押，或点击快速入室">
        <span>+ 拖入怪物关押</span>
        <span style="font-size:9px;font-weight:600;opacity:0.75;">点击可快速入室</span>
      </div>
    `;
    if (room.anomalyCard?.anomalyData) {
      const ac = room.anomalyCard;
      const ad = ac.anomalyData;
      anomHtml = `
        <div class="room-anom-slot" data-slot="anomaly" data-tier="${ad.tier}" title="点击检视 1:2 3D 实体档案卡">
          <span class="room-tier-chip" data-tier="${ad.tier}">${ad.tier}${ac.level > 1 ? ` Lv.${ac.level}` : ''}</span>
          <button class="room-eject-x" data-eject="anomaly" title="移出至桌面（用于交叉研究/交涉）">×</button>
          <canvas class="room-anom-canvas" width="96" height="52"></canvas>
          <div class="room-anom-bar">
            <span class="room-anom-name">${ac.name}</span>
            <span class="room-stab-badge ${ad.stability <= 1 ? 'warn' : ''}">稳 ${ad.stability}/${ad.maxStability}</span>
          </div>
        </div>
      `;
    }

    // Agent Slot HTML
    let agentHtml = `
      <div class="room-agent-slot" data-slot="agent" title="拖入特工/D级驻守自动产电，或点击快速派驻">
        <span class="room-slot-placeholder">+ 派驻特工</span>
      </div>
    `;
    if (room.agentCard) {
      const ag = room.agentCard;
      ensureCardSan(ag);
      const sanPct = Math.max(0, Math.min(100, (ag.san / ag.maxSan) * 100));
      const sanCls = sanLevelClass(ag);
      agentHtml = `
        <div class="room-agent-slot filled" data-slot="agent" title="驻守中：SAN ${Math.round(ag.san)}/${ag.maxSan}">
          <button class="room-eject-x" data-eject="agent" title="撤下至桌面（去休养室回理智）">×</button>
          <div class="room-agent-name">${ag.name}</div>
          <div class="san-bar-track"><i class="san-bar-fill ${sanCls}" data-room-san="${room.id}" style="width:${sanPct.toFixed(0)}%"></i></div>
        </div>
      `;
    }

    // Device Slot HTML
    let devHtml = `
      <div class="room-dev-slot" data-slot="device" title="可选加装协议或 E.G.O">
        <span class="room-slot-placeholder">+装备</span>
      </div>
    `;
    if (room.deviceCard) {
      devHtml = `
        <div class="room-dev-slot filled" data-slot="device" title="${room.deviceCard.name}">
          <button class="room-eject-x" data-eject="device" title="卸下装备">×</button>
          <div class="room-dev-label">${room.deviceCard.name.slice(0, 4)}</div>
        </div>
      `;
    }

    const expected = computeRoomYield(room);
    const statusText = isWorking
      ? `运转中 +${expected.energy}PE/+₵${expected.funds}`
      : room.anomalyCard
        ? '待派驻特工'
        : '空闲待关押';

    el.innerHTML = `
      <div class="room-head">
        <span class="room-code-pill">${room.code} <span class="room-lv-tag">Lv.${room.level}</span></span>
        ${headActionHtml}
      </div>
      ${anomHtml}
      <div class="room-crew-row">
        ${agentHtml}
        ${devHtml}
      </div>
      <div class="room-prod-foot">
        <div class="room-prod-meta">
          <span>${statusText}</span>
          <span data-room-pct="${room.id}">${isWorking ? `${Math.round(room.progress * 100)}%` : '—'}</span>
        </div>
        <div class="room-prod-track"><div class="room-prod-fill" data-room-prog="${room.id}" style="width:${(room.progress * 100).toFixed(1)}%"></div></div>
      </div>
    `;

    // Render live pixel containment monitor canvas if anomaly housed
    if (room.anomalyCard?.anomalyData) {
      const rcv = el.querySelector('.room-anom-canvas');
      if (rcv) {
        roomDioramaCanvases.set(room.id, rcv);
        renderStyledDiorama(rcv, room.anomalyCard.anomalyData, state.tick);
      }
    }

    // Bind upgrade button
    el.querySelector('[data-act="upgrade"]')?.addEventListener('click', (e) => {
      e.stopPropagation();
      upgradeRoom(room.id);
    });

    // Bind eject buttons
    el.querySelectorAll('[data-eject]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        ejectFromRoom(room, btn.dataset.eject);
      });
    });

    // Bind slot clicks (inspect occupied anomaly OR 1-tap quick assign from desk!)
    el.querySelector('[data-slot="anomaly"]')?.addEventListener('click', (e) => {
      e.stopPropagation();
      if (room.anomalyCard) {
        openInspectorDrawer(room.anomalyCard.id);
        return;
      }
      const pick =
        state.cards.find((c) => c.id === state.selectedCardId && roomCanAcceptCard(room, c) === 'anomaly') ||
        state.cards.find((c) => roomCanAcceptCard(room, c) === 'anomaly');
      if (pick) slotCardIntoRoom(pick, room, 'anomaly');
      else pushTicker('桌面暂无待关押的异常卡，可在顶部卡包架购包抽新怪物！', 'info');
    });

    el.querySelector('[data-slot="agent"]')?.addEventListener('click', (e) => {
      e.stopPropagation();
      if (room.agentCard) {
        ejectFromRoom(room, 'agent');
        return;
      }
      const pick =
        state.cards.find((c) => c.id === state.selectedCardId && roomCanAcceptCard(room, c) === 'agent') ||
        state.cards
          .filter((c) => roomCanAcceptCard(room, c) === 'agent')
          .sort((a, b) => (b.san || 100) - (a.san || 100))[0];
      if (pick) slotCardIntoRoom(pick, room, 'agent');
      else pushTicker('桌面暂无空闲人员，可在 B3 安保处招募或从休养室撤回！', 'info');
    });

    el.querySelector('[data-slot="device"]')?.addEventListener('click', (e) => {
      e.stopPropagation();
      if (room.deviceCard) {
        ejectFromRoom(room, 'device');
        return;
      }
      const pick =
        state.cards.find((c) => c.id === state.selectedCardId && roomCanAcceptCard(room, c) === 'device') ||
        state.cards.find((c) => roomCanAcceptCard(room, c) === 'device');
      if (pick) slotCardIntoRoom(pick, room, 'device');
      else pushTicker('可将稳定锚 / 法拉第笼 / E.G.O 拖入此改装槽强化收容室。', 'info');
    });

    mount.appendChild(el);
  });
}

function renderB3SupportBay() {
  const bay = $('b3SupportBay');
  if (!bay) return;
  const dragCard = state.dragging ? state.cards.find((c) => c.id === state.dragging.cardId) : null;
  const restAccepts = Boolean(dragCard && restBayCanAcceptCard(dragCard));
  const restDef = REST_BAY_UPGRADES[state.restBay.level] || REST_BAY_UPGRADES[1];
  const hasBreach = state.verbs.some((v) => v.kind === 'breach');

  let restSlotHtml = `
    <div class="b3-rest-slot" id="b3RestSlot" title="拖入低理智特工自动恢复 SAN，或点击送入最疲惫特工">
      <div style="font-size:10px;font-weight:800;color:#215b46;">+ 拖入低SAN特工</div>
      <div style="font-size:9px;color:var(--muted);">每秒恢复 +${restDef.sanPerSec} SAN</div>
    </div>
  `;
  if (state.restBay.agentCard) {
    const ag = state.restBay.agentCard;
    ensureCardSan(ag);
    const pct = Math.max(0, Math.min(100, (ag.san / ag.maxSan) * 100));
    const full = ag.san >= ag.maxSan - 0.5;
    restSlotHtml = `
      <div class="b3-rest-slot filled" id="b3RestSlot">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:4px;">
          <strong style="font-size:10.5px;color:var(--ink);">${ag.name}</strong>
          <span style="font-family:var(--mono);font-size:9px;font-weight:800;color:#215b46;" id="b3RestSanTxt">${Math.round(ag.san)}/${ag.maxSan}</span>
        </div>
        <div class="san-bar-track"><i class="san-bar-fill" id="b3RestSanFill" style="width:${pct.toFixed(0)}%"></i></div>
        <button class="b3-hire-btn" id="btnEjectRest" style="justify-content:center;margin-top:2px;">${full ? '理智已满 · 归队' : '提前撤出归队'}</button>
      </div>
    `;
  }

  bay.innerHTML = `
    <div class="b3-facility-card ${restAccepts ? 'room-accept' : ''}" id="b3RestBayCard">
      <div class="b3-fac-title">
        <span>心理休养室 Lv.${state.restBay.level}</span>
        ${restDef.upgradeCost ? `<button class="room-mini-btn" id="btnUpgRest" ${state.funds >= restDef.upgradeCost ? '' : 'disabled'}>升Lv2 ₵${restDef.upgradeCost}</button>` : '<span class="room-lv-tag">MAX</span>'}
      </div>
      ${restSlotHtml}
    </div>
    <div class="b3-facility-card" id="b3SecOfficeCard">
      <div class="b3-fac-title">
        <span>安保招募处</span>
        <span style="color:var(--gold);">₵${state.funds}</span>
      </div>
      <div class="b3-recruit-list">
        ${hasBreach ? `<button class="b3-hire-btn breach-dispatch" id="btnQuickBreach">紧急出警镇压突破!</button>` : ''}
        <button class="b3-hire-btn" data-hire="agent" ${state.funds >= FACILITY_ECONOMY.recruitCosts.agent ? '' : 'disabled'}><span>+ 雇佣特工</span><span>₵${FACILITY_ECONOMY.recruitCosts.agent}</span></button>
        <button class="b3-hire-btn" data-hire="dclass" ${state.funds >= FACILITY_ECONOMY.recruitCosts.dclass ? '' : 'disabled'}><span>+ 补充 D 级 ×2</span><span>₵${FACILITY_ECONOMY.recruitCosts.dclass}</span></button>
        <button class="b3-hire-btn" data-hire="mtf" ${state.funds >= FACILITY_ECONOMY.recruitCosts.mtf ? '' : 'disabled'}><span>+ 调遣 MTF 机动队</span><span>₵${FACILITY_ECONOMY.recruitCosts.mtf}</span></button>
      </div>
    </div>
  `;

  $('btnUpgRest')?.addEventListener('click', (e) => {
    e.stopPropagation();
    upgradeRestBay();
  });
  $('btnEjectRest')?.addEventListener('click', (e) => {
    e.stopPropagation();
    ejectFromRestBay();
  });
  if (!state.restBay.agentCard) {
    $('b3RestSlot')?.addEventListener('click', (e) => {
      e.stopPropagation();
      const tired = state.cards
        .filter((c) => restBayCanAcceptCard(c))
        .sort((a, b) => (a.san ?? 100) - (b.san ?? 100))[0];
      if (tired) slotCardIntoRestBay(tired);
      else pushTicker('桌面暂无空闲人员可送入休养室（可先从收容室点 × 撤下低理智特工）。', 'info');
    });
  }
  $('btnQuickBreach')?.addEventListener('click', (e) => {
    e.stopPropagation();
    dispatchBreachResponse();
  });
  bay.querySelectorAll('[data-hire]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      recruitPersonnel(btn.dataset.hire);
    });
  });
}

function stepFacilitySimulation(simDt) {
  // 1. Rest Bay SAN recovery
  if (state.restBay.agentCard) {
    const ag = state.restBay.agentCard;
    ensureCardSan(ag);
    const rate = (REST_BAY_UPGRADES[state.restBay.level] || REST_BAY_UPGRADES[1]).sanPerSec;
    if (ag.san < ag.maxSan) {
      const wasBelow = ag.san < ag.maxSan;
      ag.san = Math.min(ag.maxSan, ag.san + rate * simDt);
      const fill = $('b3RestSanFill');
      const txt = $('b3RestSanTxt');
      if (fill) fill.style.width = `${((ag.san / ag.maxSan) * 100).toFixed(0)}%`;
      if (txt) txt.textContent = `${Math.round(ag.san)}/${ag.maxSan}`;
      if (wasBelow && ag.san >= ag.maxSan) {
        sound.playUnlock();
        pushTicker(`[休养完毕] ${ag.name} 理智已完全恢复！`, 'good');
        renderB3SupportBay();
      }
    }
  }

  // 2. Automated Containment Room Production & Breach Risk
  let needsFullRoomRender = false;
  for (const room of state.rooms) {
    if (!room.built || room.damaged || !room.anomalyCard || !room.agentCard) continue;
    const dur = computeRoomWorkDuration(room);
    room.progress += simDt / dur;

    const fillEl = document.querySelector(`[data-room-prog="${room.id}"]`);
    const pctEl = document.querySelector(`[data-room-pct="${room.id}"]`);
    if (fillEl) fillEl.style.width = `${Math.min(100, room.progress * 100).toFixed(1)}%`;
    if (pctEl) pctEl.textContent = `${Math.min(100, Math.round(room.progress * 100))}%`;

    if (room.progress >= 1) {
      room.progress = 0;
      room.cyclesCompleted += 1;
      const ac = room.anomalyCard;
      const ad = ac.anomalyData;
      const ag = room.agentCard;
      ensureCardSan(ag);

      // Produce Energy & Funds automatically!
      const { energy, funds } = computeRoomYield(room);
      state.funds += funds;
      spawnOrStackCard(makeEnergySpec(energy, `${room.code} 自动产出`), 1136, 694);
      updateEconomyHUD();
      spawnRoomFloatPop(room.id, `+${energy} PE  +₵${funds}`);
      sound.playClick();

      // Gradually decrypt anomaly dossier rules!
      const hidden = ad.rules.find((r) => !r.revealed);
      if (hidden) {
        hidden.revealed = true;
        ad.observation = Math.min(3, ad.observation + 1);
        pushTicker(`[自动解密] ${room.code} 内的 ${ac.name} 揭开了 1 条 [数据删除] 禁忌（解密 ${ad.observation}/3）！`, 'good');
      }

      // Agent SAN drain
      const sanLoss = computeRoomSanDrain(room);
      ag.san = Math.max(0, ag.san - sanLoss);
      if (ag.san <= 0) {
        room.agentCard = null;
        spawnOrStackCard(ag, 580, 694);
        sound.playAlarm();
        spawnRoomFloatPop(room.id, `${ag.name} 崩溃!`, true);
        pushTicker(`[理智崩溃] ${room.code} 驻守员 ${ag.name} SAN 归零逃离岗位，引发收容剧烈震荡！请送入心理休养室！`, 'warn');
        adjustRoomAnomalyStability(room, -2, '驻守特工理智崩溃');
        needsFullRoomRender = true;
        continue;
      }

      // Room stability maintenance vs high-tier pressure
      const upg = getRoomUpgradeDef(room.level);
      const hasSra = room.deviceCard?.protoId === 'sra' || room.deviceCard?.protoId === 'amnestics';
      const hasFaraday = room.deviceCard?.protoId === 'faraday';
      const unshieldedMemetic = ad.metaTrait === 'memetic' && !room.isolated && !hasFaraday;

      if (unshieldedMemetic) {
        adjustRoomAnomalyStability(room, -1, '未隔离模因反噬');
        needsFullRoomRender = true;
        continue;
      }

      if (hasSra && ad.stability < ad.maxStability && Math.random() < 0.65) {
        ad.stability += 1;
      } else if (upg.autoHealEvery > 0 && room.cyclesCompleted % upg.autoHealEvery === 0 && ad.stability < ad.maxStability) {
        ad.stability += 1;
      } else {
        const baseChance = FACILITY_ECONOMY.tierPressureChance[ad.tier] || 0.12;
        const finalChance = baseChance * upg.pressureMult * (room.isolated ? 0.55 : 1) * (hasSra ? 0.35 : 1);
        if (Math.random() < finalChance) {
          adjustRoomAnomalyStability(room, -1, '收容室压力波动');
        }
      }
      needsFullRoomRender = true;
    }
  }
  if (needsFullRoomRender) {
    renderFacilityRooms();
    renderB3SupportBay();
  }
}

function updateVerbTimersDOM() {
  state.verbs.forEach((verb) => {
    const el = document.querySelector(`.verb-tile[data-verb-id="${verb.id}"]`);
    if (!el) return;
    const fg = el.querySelector('.verb-ring-fg');
    const badge = el.querySelector('.verb-timer-badge');
    const pct = verb.status === 'running' ? Math.min(1, verb.elapsed / verb.duration) : verb.status === 'complete' ? 1 : 0;
    if (fg) fg.setAttribute('stroke-dashoffset', (RING_CIRC * (1 - pct)).toFixed(1));
    if (badge) badge.textContent = `${Math.max(0, verb.duration - verb.elapsed).toFixed(1)}s`;
  });
  updateCycleHudBar();
  renderSpatialLayer();
}

function renderCards() {
  const layer = $('cardsLayer');
  layer.innerHTML = '';
  cardDioramaCanvases.clear();

  const openVerb = state.openVerbId ? state.verbs.find((v) => v.id === state.openVerbId) : null;
  const focusedSlot = openVerb && state.focusedSlotKey
    ? openVerb.slots.find((s) => s.key === state.focusedSlotKey && !s.card)
    : openVerb
      ? openVerb.slots.find((s) => !s.card)
      : null;

  state.cards.forEach((card) => {
    const el = document.createElement('div');
    const isMatch = openVerb && openVerb.status !== 'complete' && (openVerb.status === 'idle' || openVerb.kind === 'breach') && focusedSlot && cardMatchesSlot(card, focusedSlot);
    const isAntimeme = card.kind === 'anomaly' && card.anomalyData?.metaTrait === 'antimeme';
    const isBreached = card.kind === 'anomaly' && card.anomalyData?.breached;
    const isLowStability = card.kind === 'anomaly' && !isBreached && card.anomalyData.stability <= 1;

    el.className = [
      'desk-card',
      card.count > 1 ? 'has-stack' : '',
      state.selectedCardId === card.id ? 'is-selected' : '',
      isMatch ? 'slot-match-glow' : '',
      isAntimeme ? 'is-antimeme' : '',
      isBreached ? 'is-breached' : '',
      isLowStability ? 'is-low-stability' : '',
    ].filter(Boolean).join(' ');

    el.dataset.cardId = card.id;
    el.dataset.tier = card.tier || 'ZAYIN';
    el.style.left = `${card.x}px`;
    el.style.top = `${card.y}px`;
    if (card.z) el.style.zIndex = String(card.z);

    let artHtml = '';
    if (card.kind === 'anomaly') {
      const a = card.anomalyData;
      const w = WEATHERS[a.breached ? 'embers' : a.weather] || WEATHERS.clear;
      artHtml = `
        <div class="dc-art">
          <canvas width="96" height="52"></canvas>
          <span class="dc-art-badge">${sigil(w.icon)} ${a.breached ? '突破' : w.short}</span>
          <span class="dc-stab-pill ${a.stability <= 1 ? 'low' : ''}">稳 ${a.stability}/${a.maxStability}</span>
        </div>
      `;
    } else {
      artHtml = `
        <div class="dc-art">
          <canvas class="iconic-pixel-canvas" width="72" height="38"></canvas>
          <span class="dc-art-badge">${sigil(card.sigil || card.kind)}</span>
        </div>
      `;
    }

    const aspectPips = card.aspects
      .slice(0, 3)
      .map((asp) => {
        const meta = ASPECT_META[asp] || { label: asp, cls: '' };
        return `<span class="aspect-pip ${meta.cls}">${sigil(asp)}${meta.label}</span>`;
      })
      .join('');

    let barPct = 100;
    let decaying = false;
    let sanHtml = '';
    if (card.kind === 'anomaly') barPct = (card.anomalyData.stability / card.anomalyData.maxStability) * 100;
    else if (card.kind === 'personnel') {
      ensureCardSan(card);
      barPct = Math.max(0, Math.min(100, (card.san / card.maxSan) * 100));
      const sCls = sanLevelClass(card);
      sanHtml = `<div class="dc-san-strip ${sCls}"><span>SAN ${Math.round(card.san)}/${card.maxSan}</span></div>`;
    } else if (card.decayMax) {
      barPct = (card.decayLeft / card.decayMax) * 100;
      decaying = true;
    }

    const lvlBadge = card.kind === 'anomaly' && (card.level || 1) > 1
      ? `<span class="stack-count-badge">Lv.${card.level}</span>`
      : (card.count > 1 ? `<span class="stack-count-badge">×${card.count}</span>` : '');

    el.innerHTML = `
      ${lvlBadge}
      <div class="desk-card-inner">
        ${artHtml}
        <div class="dc-title-row">
          <span class="dc-tier">${card.tier}</span>
          <span class="dc-name">${card.name}</span>
        </div>
        <div class="dc-sub">${card.subtitle}</div>
        ${sanHtml}
        <div class="dc-aspects">${aspectPips}</div>
        <div class="dc-timer-bar ${decaying ? 'decaying' : ''}"><i style="width:${barPct}%"></i></div>
      </div>
    `;

    const cv = el.querySelector('canvas');
    if (card.kind === 'anomaly') {
      cardDioramaCanvases.set(card.id, cv);
      renderStyledDiorama(cv, card.anomalyData, state.tick);
    } else {
      renderIconicCardArt(cv, card);
    }

    el.addEventListener('pointerdown', (e) => onCardPointerDown(e, card, el));
    layer.appendChild(el);
  });
  syncMetaUiDom();
  updateEconomyHUD();
}

/* =========================================================
   DRAG PHYSICS & DROP
   ========================================================= */
function onCardPointerDown(e, card, el) {
  if (e.button !== 0 || state.gameOver) return;
  e.stopPropagation();
  if (isCardCloakedAntimeme(card)) {
    const now = performance.now();
    if (now - state.lastCloakHintAt > 2600) {
      state.lastCloakHintAt = now;
      sound.playMemeticGlitch();
      pushTicker('[认知盲区] 你的目光滑过了这片空方格纸……需用【W级记忆强化剂】靠近或双击释放显影脉冲！', 'warn');
    }
    return;
  }
  touchAntimemeCard(card);
  card._lastPointerType = e.pointerType || 'mouse';
  state.zCounter += 1;
  card.z = state.zCounter;
  el.style.zIndex = String(card.z);
  const worldPt = screenToWorld(e.clientX, e.clientY);
  state.dragging = {
    cardId: card.id,
    el,
    offsetX: worldPt.x - card.x,
    offsetY: worldPt.y - card.y,
    startClientX: e.clientX,
    startClientY: e.clientY,
    lastClientX: e.clientX,
    moved: false,
  };
  try { el.setPointerCapture(e.pointerId); } catch {}
  el.addEventListener('pointermove', onCardPointerMove);
  el.addEventListener('pointerup', onCardPointerUp);
  el.addEventListener('pointercancel', onCardPointerUp);
}

function onCardPointerMove(e) {
  if (!state.dragging) return;
  const d = state.dragging;
  if (!d.moved && Math.hypot(e.clientX - d.startClientX, e.clientY - d.startClientY) >= 6) {
    d.moved = true;
    d.el.classList.add('is-dragging');
    sound.playClick();
    renderVerbs();
    renderPackShelf();
    renderFacilityRooms();
    renderB3SupportBay();
  }
  if (!d.moved) return;

  const card = state.cards.find((c) => c.id === d.cardId);
  if (!card) return;
  const pt = screenToWorld(e.clientX, e.clientY);
  card.x = pt.x - d.offsetX;
  card.y = pt.y - d.offsetY;
  const tilt = Math.max(-10, Math.min(10, (e.clientX - d.lastClientX) * 0.65));
  d.lastClientX = e.clientX;
  d.el.style.left = `${card.x}px`;
  d.el.style.top = `${card.y}px`;
  d.el.style.transform = `scale(1.06) rotate(${tilt.toFixed(1)}deg)`;
  renderSpatialLayer();

  const cx = card.x + 68;
  const cy = card.y + 89;
  document.querySelectorAll('.verb-tile').forEach((vEl) => {
    const verb = state.verbs.find((v) => v.id === vEl.dataset.verbId);
    const over = verb && cx > verb.x - 12 && cx < verb.x + 130 && cy > verb.y - 12 && cy < verb.y + 130;
    vEl.classList.toggle('drop-hover', Boolean(over && verbCanAcceptCard(verb, card)));
  });

  // Highlight hovered Pack Shelf Slot when dragging Energy!
  document.querySelectorAll('.shelf-slot').forEach((sEl) => {
    const r = sEl.getBoundingClientRect();
    const over = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
    sEl.classList.toggle('drop-hover', Boolean(over && shelfSlotCanAccept(sEl.dataset.packId, card)));
  });

  // Highlight hovered Containment Room & B3 Rest Bay!
  document.querySelectorAll('.facility-room[data-room-id]').forEach((rEl) => {
    const room = state.rooms.find((x) => x.id === rEl.dataset.roomId);
    const r = rEl.getBoundingClientRect();
    const over = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
    rEl.classList.toggle('room-drop-hover', Boolean(over && roomCanAcceptCard(room, card)));
  });
  const restEl = $('b3RestBayCard');
  if (restEl) {
    const r = restEl.getBoundingClientRect();
    const over = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
    restEl.classList.toggle('room-drop-hover', Boolean(over && restBayCanAcceptCard(card)));
  }
}

function onCardPointerUp(e) {
  if (!state.dragging) return;
  const d = state.dragging;
  d.el.removeEventListener('pointermove', onCardPointerMove);
  d.el.removeEventListener('pointerup', onCardPointerUp);
  d.el.removeEventListener('pointercancel', onCardPointerUp);
  d.el.classList.remove('is-dragging');
  d.el.style.transform = '';

  const card = state.cards.find((c) => c.id === d.cardId);
  const wasMoved = d.moved;
  state.dragging = null;

  if (!card) {
    renderVerbs();
    renderPackShelf();
    renderFacilityRooms();
    renderB3SupportBay();
    return;
  }
  if (!wasMoved) {
    handleCardClick(card);
    renderVerbs();
    renderPackShelf();
    renderFacilityRooms();
    renderB3SupportBay();
    return;
  }

  // 0. Check if Energy card was dropped directly onto a Physical Pack Shelf Slot (Stacklands style!)
  if (card.aspects.includes('energy')) {
    const hitSlot = Array.from(document.querySelectorAll('.shelf-slot')).find((sEl) => {
      const r = sEl.getBoundingClientRect();
      return e.clientX >= r.left - 8 && e.clientX <= r.right + 8 && e.clientY >= r.top - 8 && e.clientY <= r.bottom + 8;
    });
    if (hitSlot && shelfSlotCanAccept(hitSlot.dataset.packId, card)) {
      const r = hitSlot.getBoundingClientRect();
      const wp = screenToWorld(r.left + r.width / 2, r.bottom + 40);
      buyPackFromShelf(hitSlot.dataset.packId, wp.x);
      renderVerbs();
      renderFacilityRooms();
      renderB3SupportBay();
      return;
    }
  }

  // 0.5 Check if card was dropped into a Built Containment Room (Anomaly / Agent / Device)!
  const hitRoomEl = Array.from(document.querySelectorAll('.facility-room[data-room-id]')).find((rEl) => {
    const r = rEl.getBoundingClientRect();
    return e.clientX >= r.left - 4 && e.clientX <= r.right + 4 && e.clientY >= r.top - 4 && e.clientY <= r.bottom + 4;
  });
  if (hitRoomEl) {
    const room = state.rooms.find((x) => x.id === hitRoomEl.dataset.roomId);
    const slotKind = roomCanAcceptCard(room, card);
    if (slotKind) {
      slotCardIntoRoom(card, room, slotKind);
      renderVerbs();
      return;
    }
  }

  // 0.6 Check if Personnel card was dropped into B3 Rest Bay!
  const restEl = $('b3RestBayCard');
  if (restEl && restBayCanAcceptCard(card)) {
    const r = restEl.getBoundingClientRect();
    if (e.clientX >= r.left - 6 && e.clientX <= r.right + 6 && e.clientY >= r.top - 6 && e.clientY <= r.bottom + 6) {
      slotCardIntoRestBay(card);
      renderVerbs();
      renderFacilityRooms();
      return;
    }
  }

  const cx = card.x + 68;
  const cy = card.y + 89;
  const hitVerb = state.verbs.find(
    (v) => cx > v.x - 16 && cx < v.x + 134 && cy > v.y - 16 && cy < v.y + 134 && verbCanAcceptCard(v, card)
  );
  if (hitVerb) {
    const slot = hitVerb.slots.find((s) => !s.card && cardMatchesSlot(card, s));
    if (slot) {
      slotCardIntoVerb(card, hitVerb, slot);
      openVerbDrawer(hitVerb.id);
      renderVerbs();
      renderCards();
      return;
    }
  }

  if (card.stackable && card.stackKey) {
    const mate = state.cards.find(
      (c) => c.id !== card.id && c.stackable && c.stackKey === card.stackKey &&
      Math.abs(c.x - card.x) < 76 && Math.abs(c.y - card.y) < 96
    );
    if (mate) {
      mate.count += card.count;
      state.cards = state.cards.filter((c) => c.id !== card.id);
      sound.playStamp();
      pushTicker(`已将【${mate.name}】堆叠整理（×${mate.count}）。`);
      renderVerbs();
      renderCards();
      return;
    }
  }

  card.x = snapGrid(card.x);
  card.y = snapGrid(card.y);
  sound.playClick();
  renderVerbs();
  renderPackShelf();
  renderFacilityRooms();
  renderB3SupportBay();
  renderCards();
}

function handleCardClick(card) {
  if (state.openVerbId) {
    const verb = state.verbs.find((v) => v.id === state.openVerbId);
    if (verb && (verb.status === 'idle' || verb.kind === 'breach')) {
      const targetSlot =
        (state.focusedSlotKey && verb.slots.find((s) => s.key === state.focusedSlotKey && !s.card && cardMatchesSlot(card, s))) ||
        verb.slots.find((s) => !s.card && cardMatchesSlot(card, s));
      if (targetSlot) {
        slotCardIntoVerb(card, verb, targetSlot);
        renderVerbDrawer();
        renderVerbs();
        renderCards();
        return;
      }
    }
  }
  // Unified mouse & touch double-click/double-tap shortcut for pouches and W-Class mnestics
  if (card.kind === 'pouch' || card.protoId === 'mnestics') {
    const now = performance.now();
    if (state.lastTapCardId === card.id && now - state.lastTapAt < 440) {
      state.lastTapAt = 0;
      state.lastTapCardId = null;
      if (card.kind === 'pouch') {
        const pid = card.packId || 'standard';
        if (card.count > 1) card.count -= 1;
        else state.cards = state.cards.filter((c) => c.id !== card.id);
        closeInspectorDrawer();
        renderCards();
        openPackTearModal(pid);
        return;
      }
      if (card.protoId === 'mnestics') {
        triggerMnesticPulse(card);
        return;
      }
    }
    state.lastTapAt = now;
    state.lastTapCardId = card.id;
  }

  sound.playClick();
  openInspectorDrawer(card.id);
}

/* =========================================================
   VERB EXECUTION (Driven by recipes-registry.js!)
   ========================================================= */
function slotCardIntoVerb(card, verb, slot) {
  sound.playStamp();
  if (card.count > 1) {
    card.count -= 1;
    const singleCopy = structuredClone(card);
    singleCopy.id = uid('card');
    singleCopy.count = 1;
    slot.card = singleCopy;
  } else {
    slot.card = card;
    state.cards = state.cards.filter((c) => c.id !== card.id);
    if (state.selectedCardId === card.id) closeInspectorDrawer();
  }

  if (verb.kind === 'work' && slot.key === 'target' && slot.card) {
    const sec = getCardSector(slot.card);
    slot.card._workMult = sec?.workSpeedMult || 1;
    slot.card._hadAurora = state.spatial.auroraBoosted.has(card.id);
    slot.card._hadHumeShield = state.spatial.humeShielded.has(card.id);
    slot.card._unshieldedMemetic =
      slot.card.anomalyData?.metaTrait === 'memetic' &&
      !state.spatial.faradayShielded.has(card.id) &&
      !sec?.blocksMemetic;
  }

  if (verb.kind === 'breach' && slot.card) resolveBreachSuppressed(verb);
}

function ejectSlotCard(verb, slot) {
  if (!slot.card || (verb.status === 'running' && verb.kind !== 'breach')) return;
  const returning = slot.card;
  slot.card = null;
  spawnOrStackCard(returning, verb.x, verb.y + 40);
  sound.playClick();
  renderVerbDrawer();
  renderVerbs();
  renderCards();
}

function openVerbDrawer(verbId) {
  state.openVerbId = verbId;
  const verb = state.verbs.find((v) => v.id === verbId);
  const firstEmpty = verb?.slots.find((s) => !s.card);
  state.focusedSlotKey = firstEmpty ? firstEmpty.key : null;
  renderVerbDrawer();
  renderCards();
}

function closeVerbDrawer() {
  state.openVerbId = null;
  state.focusedSlotKey = null;
  $('verbDrawer').classList.remove('open');
  renderCards();
}

function renderVerbDrawer() {
  const drawer = $('verbDrawer');
  const verb = state.verbs.find((v) => v.id === state.openVerbId);
  if (!verb) {
    drawer.classList.remove('open');
    return;
  }
  drawer.classList.add('open');
  $('vdIcon').innerHTML = sigil(verb.sigil || verb.kind);
  $('vdName').textContent = verb.name;
  $('vdSub').textContent = `${verb.en} · ${verb.status === 'running' ? `运行中 ${(verb.duration - verb.elapsed).toFixed(1)}s` : `${verb.duration}s`}`;
  $('vdDesc').textContent = verb.desc;

  const slotsEl = $('vdSlots');
  slotsEl.innerHTML = '';
  verb.slots.forEach((slot) => {
    const sEl = document.createElement('div');
    const isFocused = state.focusedSlotKey === slot.key && !slot.card;
    sEl.className = `vd-slot ${slot.card ? 'filled' : ''} ${isFocused ? 'focused' : ''} ${slot.magnetic ? 'magnetic' : ''}`;
    const reqText = slot.req.map((r) => ASPECT_META[r]?.label || r).join(' / ');
    if (slot.card) {
      sEl.innerHTML = `
        <span class="dc-tier" data-tier="${slot.card.tier}" style="font-size:9px;">${slot.card.tier}</span>
        <strong style="font-size:12px;color:var(--ink);">${slot.card.name}</strong>
        <span class="vd-slot-req">${verb.status === 'idle' ? '点击退回桌面' : '已锁定运行中'}</span>
      `;
      sEl.addEventListener('click', () => ejectSlotCard(verb, slot));
    } else {
      sEl.innerHTML = `
        <span class="vd-slot-label">${slot.label}${slot.optional ? ' (可选)' : ''}</span>
        <span class="vd-slot-req">需要：${reqText}</span>
      `;
      sEl.addEventListener('click', () => {
        sound.playClick();
        state.focusedSlotKey = slot.key;
        renderVerbDrawer();
        renderCards();
      });
    }
    slotsEl.appendChild(sEl);
  });

  const btn = $('btnStartVerb');
  const canStart = verb.status === 'idle' && verb.slots.every((s) => s.optional || Boolean(s.card));

  if (verb.kind === 'breach') {
    btn.style.display = 'none';
    $('vdHint').textContent = '警报：按 Space 暂停，把【MTF / 特工 / E.G.O / 记忆删除剂】拖入镇压槽';
  } else if (verb.status === 'running') {
    btn.style.display = 'inline-flex';
    btn.disabled = true;
    btn.textContent = `运转中 (${(verb.duration - verb.elapsed).toFixed(1)}s)`;
    $('vdHint').textContent = '可关闭窗口并行操作其他动词块，完成后点击动词块收集';
  } else {
    btn.style.display = 'inline-flex';
    btn.disabled = !canStart;
    btn.textContent = `开始执行 (${verb.duration}s)`;
    $('vdHint').textContent = canStart
      ? '相性已满足，点击开始运转'
      : '纯密教试错：点击空槽高亮桌面上符合相性的卡片，不同组合触发隐藏配方';
  }
}

function startVerbExecution() {
  const verb = state.verbs.find((v) => v.id === state.openVerbId);
  if (!verb || verb.status !== 'idle') return;
  if (!verb.slots.every((s) => s.optional || Boolean(s.card))) return;

  if (verb.kind === 'work') {
    verb.duration = Number((7 * (verb.slots[0].card?._workMult || 1)).toFixed(1));
  }

  sound.playStamp();
  verb.status = 'running';
  verb.elapsed = 0;
  pushTicker(`【${verb.name}】开始运转（${verb.duration}s）。`);
  closeVerbDrawer();
  renderVerbs();
}

function finishVerb(verb) {
  if (verb.kind === 'breach') {
    resolveBreachFailed(verb);
    return;
  }
  verb.status = 'complete';
  verb.elapsed = verb.duration;
  sound.playUnlock();
  pushTicker(`[完成] 【${verb.name}】已运转结束，点击动词块收集产出。`, 'good');
  renderVerbs();
  if (state.openVerbId === verb.id) renderVerbDrawer();
}

function buildRecipeApi() {
  return {
    spawn: (spec, x, y) => spawnOrStackCard(spec, x, y),
    spawnEnergy: (count, x, y, sub) => spawnOrStackCard(makeEnergySpec(count, sub), x, y),
    spawnSingularity: (x, y) => spawnOrStackCard(makeSingularitySpec(), x, y),
    spawnPouch: (packId, x, y) => spawnOrStackCard(makePouchSpec(packId), x, y),
    spawnMtf: (x, y, name) => spawnOrStackCard(makeMtfSpec(name), x, y),
    spawnClue: (name, sub, tier, x, y) => spawnOrStackCard(makeClueSpec(name, sub, tier), x, y),
    spawnProtocol: (protoId, x, y) => {
      const proto = PROTOCOLS.find((p) => p.id === protoId) || PROTOCOLS[0];
      return spawnOrStackCard(makeProtocolSpec(proto), x, y);
    },
    addHume: (delta) => {
      state.hume = Math.max(0.02, Math.min(1.08, state.hume + delta));
      updateHumeHUD();
    },
    triggerBreach: () => spawnBreachVerb(),
    recordDiscovery,
    log: pushTicker,
  };
}

function collectVerbOutputs(verb) {
  sound.playReveal('TETH');
  const api = buildRecipeApi();

  // 1. Try Declarative Recipe Registry FIRST!
  const matched = matchAndExecuteRecipe(verb, api);

  // 2. Fallback default behaviors if no special recipe triggered
  if (!matched) {
    if (verb.kind === 'work') {
      const s0 = verb.slots[0].card;
      const s1 = verb.slots[1].card;
      const s2 = verb.slots[2].card;
      if (s0?.kind === 'anomaly') {
        const aData = s0.anomalyData;
        const hidden = aData.rules.find((r) => !r.revealed);
        let unlocked = false;
        if (hidden) {
          hidden.revealed = true;
          aData.observation = Math.min(3, aData.observation + 1);
          unlocked = true;
        }
        let energyGain = (s0.tier === 'WAW' || s0.tier === 'ALEPH') ? 2 : 1;
        if ((s0.level || 1) >= 2) energyGain += 1;
        if (s0._hadAurora) energyGain += 1;
        if (s2?.kind === 'ego') {
          energyGain *= 2;
          recordDiscovery('work_with_ego', '武装 E.G.O 强效压制作业');
        }
        if (s2?.protoId === 'amnestics') {
          aData.stability = Math.min(aData.maxStability, aData.stability + 1);
          recordDiscovery('work_safe_amnestics', '记忆删除剂无伤作业');
        } else if (s0._hadHumeShield && aData.stability < aData.maxStability) {
          aData.stability = Math.min(aData.maxStability, aData.stability + 1);
        }
        if (s0.anomalyData?.metaTrait === 'antimeme') {
          touchAntimemeCard(s0);
          if (s2?.protoId === 'mnestics') {
            const extraHidden = aData.rules.find((r) => !r.revealed);
            if (extraHidden) {
              extraHidden.revealed = true;
              aData.observation = Math.min(3, aData.observation + 1);
              unlocked = true;
            }
            ensureAntimemeState(s0).mnesticLockCycles = ANTIMEME_CONFIG.mnesticPulseLockCycles;
            recordDiscovery('work_mnestics_antimeme', 'W级记忆强化深层观测逆模因');
          }
        }

        const returnedAnom = spawnOrStackCard(s0, verb.x - 130, 320);
        if (s1) spawnOrStackCard(s1, verb.x + 130, 684);
        if (s2 && s2.kind === 'ego') spawnOrStackCard(s2, verb.x + 100, 684);
        spawnOrStackCard(makeEnergySpec(energyGain), verb.x, 684);

        if (s0._unshieldedMemetic && s2?.protoId !== 'amnestics') {
          spawnOrStackCard(makeFearSpec(), verb.x - 50, 640);
          pushTicker(`[模因反噬] ${s0.name} 未被隔离或屏蔽，产出 +${energyGain} 能源但溢出了【精神污染】！`, 'warn');
          adjustAnomalyStability(returnedAnom, -1, '未屏蔽模因反噬');
        } else {
          pushTicker(
            unlocked
              ? `[作业解密] 产出 +${energyGain} 能源，揭开 ${s0.name} 的 1 条 [数据删除] 禁忌。`
              : `[作业完成] 维护 ${s0.name} 产出 +${energyGain} 能源。`,
            'good'
          );
        }
      } else {
        verb.slots.forEach((s, i) => { if (s.card) spawnOrStackCard(s.card, verb.x + (i - 1) * 110, verb.y + 90); });
      }
    } else if (verb.kind === 'study') {
      const a = verb.slots[0].card;
      const b = verb.slots[1]?.card;
      if (a) spawnOrStackCard(a, verb.x - 120, verb.y + 90);
      if (b) spawnOrStackCard(b, verb.x + 120, verb.y + 90);
      if (a?.kind === 'anomaly' && b?.kind === 'anomaly') {
        b.anomalyData.weather = a.anomalyData.weather;
        spawnOrStackCard(makeClueSpec(), verb.x, verb.y + 140);
        pushTicker(`[交叉实验] ${a.name} × ${b.name} 同步了隔间氛围并产出【机密交叉实验报告】。`, 'good');
      } else {
        pushTicker('[无特殊反应] 这组样本未触发隐藏配方，已退回桌面。', 'info');
      }
    } else if (verb.kind === 'talk') {
      const envoy = verb.slots[0].card;
      if (envoy?.aspects?.includes('energy')) {
        const gain = 110 * (envoy.energyValue || 1);
        state.funds += gain;
        updateEconomyHUD();
        renderFacilityRooms();
        renderB3SupportBay();
        pushTicker(`[能源变现] 已向总部售出能源，入账运营经费 +₵${gain}！`, 'good');
      } else if (envoy?.kind === 'anomaly') {
        const gain = envoy.tier === 'ALEPH' ? 240 : envoy.tier === 'WAW' ? 180 : 135;
        state.funds += gain;
        updateEconomyHUD();
        renderFacilityRooms();
        renderB3SupportBay();
        pushTicker(`[异常转交] 已将 ${envoy.name} 转交总部换取运营拨款 +₵${gain}！`, 'good');
      } else {
        if (envoy && envoy.kind === 'personnel') {
          spawnOrStackCard(envoy, verb.x + 120, 694);
        }
        state.funds += 65;
        const proto = getRandomProtocol();
        spawnOrStackCard(makeProtocolSpec(proto), verb.x, 694);
        updateEconomyHUD();
        renderFacilityRooms();
        renderB3SupportBay();
        pushTicker(`[组织交涉] 谈妥补贴 +₵65 并换回【${proto.name}】。`, 'good');
      }
    }
  }

  verb.slots.forEach((s) => (s.card = null));
  verb.status = 'idle';
  verb.elapsed = 0;
  renderVerbs();
  renderCards();
}

/* =========================================================
   4-PACK TACTICAL REQUISITION & 3-CHOOSE-1 BLIND-QUOTE RITUAL
   ========================================================= */
function consumeEnergyFromDesk(amountNeeded) {
  if (getDeskTotalEnergy() < amountNeeded) return false;
  let remaining = amountNeeded;
  const energyCards = state.cards.filter((c) => c.aspects.includes('energy'));
  for (const c of energyCards) {
    const val = c.energyValue || 1;
    while (remaining > 0 && c.count > 0) {
      c.count -= 1;
      remaining -= val;
    }
  }
  state.cards = state.cards.filter((c) => c.count > 0);
  return true;
}

function openRequisitionModal() {
  sound.playClick();
  const avail = getDeskTotalEnergy();
  $('reqEnergyAvail').textContent = `当前桌面可用能源：${avail}`;
  const grid = $('reqGrid');
  grid.innerHTML = '';

  Object.values(PACK_DEFS).forEach((def) => {
    const canAfford = avail >= def.costEnergy;
    const card = document.createElement('div');
    card.className = 'req-pack-card';
    card.innerHTML = `
      <canvas width="260" height="375"></canvas>
      <span class="dc-tier" data-tier="${def.tier}">${def.badge}</span>
      <h4>${def.short}</h4>
      <p>${def.desc}</p>
      <button class="btn ${canAfford ? 'btn-primary' : ''}" ${canAfford ? '' : 'disabled'} style="width:100%;justify-content:center;">
        消耗 ${def.costEnergy} 能源调拨
      </button>
    `;
    renderFoilPack(card.querySelector('canvas'), { theme: def.foilTheme, tear: 0, title: def.short });
    card.querySelector('button').addEventListener('click', () => {
      if (!consumeEnergyFromDesk(def.costEnergy)) return;
      $('reqModal').classList.remove('open');
      renderCards();
      openPackTearModal(def.id);
    });
    grid.appendChild(card);
  });

  $('reqModal').classList.add('open');
}

function openThreeChoiceModal(isMandatory = false) {
  sound.playReveal('HE');
  const offers = generateThreeChoiceOffers(state.cycle);
  const grid = $('choiceGrid');
  grid.innerHTML = '';
  $('btnCloseChoice').style.display = isMandatory ? 'none' : 'block';

  offers.forEach((offer) => {
    const el = document.createElement('div');
    el.className = 'choice-pouch-card';
    el.innerHTML = `
      <canvas width="260" height="375"></canvas>
      <div style="display:flex;align-items:center;gap:6px;">
        <span class="dc-tier" data-tier="${offer.tier}">${offer.tier}</span>
        <span style="font-family:var(--mono);font-size:10.5px;color:var(--muted);">${offer.scpClass} · ${offer.realmLabel}</span>
      </div>
      <div class="choice-quote">${offer.blindQuote}</div>
      <button class="btn btn-gold" style="width:100%;justify-content:center;">择此袋启封</button>
    `;
    renderFoilPack(el.querySelector('canvas'), {
      theme: offer.foilTheme,
      tear: 0,
      title: `匿名档案 [${offer.tier}]`,
    });
    el.addEventListener('click', () => {
      $('choiceModal').classList.remove('open');
      openPackTearModal(offer.packId, offer.anomaly, true);
    });
    grid.appendChild(el);
  });

  $('choiceModal').classList.add('open');
}

/* =========================================================
   FOIL PACK TEARING & MULTI-CARD BURST MODAL (v0.5.1 Tactile Ceremony)
   ========================================================= */
let tearVal = 0;
let isTearing = false;
let isCanvasSwiping = false;
let canvasSwipeStartX = 0;
let canvasSwipeStartY = 0;
let canvasSwipeMaxDist = 0;
let lastTearTickVal = 0;
let packTilt = { x: 0, y: 0 };
let packFx = null;
let packAnimRaf = null;
let packRevealTimers = [];

function getPackFx() {
  if (!packFx && $('packFxCanvas')) {
    packFx = new PackRevealFX($('packFxCanvas'));
  }
  return packFx;
}

function getPackFxAnchorRect() {
  const hero = $('heroPackCanvas');
  if (hero && hero.style.display !== 'none') {
    const r = hero.getBoundingClientRect();
    if (r.width > 0 && r.height > 0) return r;
  }
  const stage = $('packStageWrap');
  if (stage) {
    const r = stage.getBoundingClientRect();
    if (r.width > 0 && r.height > 0) return r;
  }
  return null;
}

function cleanupPackModalEffects() {
  if (packAnimRaf) {
    cancelAnimationFrame(packAnimRaf);
    packAnimRaf = null;
  }
  packRevealTimers.forEach((id) => clearTimeout(id));
  packRevealTimers = [];
  isTearing = false;
  isCanvasSwiping = false;
  getPackFx()?.clear();
  const box = $('packModalBox');
  if (box) {
    box.classList.remove('shake-light', 'shake-med', 'shake-heavy');
  }
  $('packFlashVeil')?.classList.remove('flash');
  $('packBurst')?.classList.remove('boom');
  $('tearTrack')?.classList.remove('is-tearing');
  const cv = $('heroPackCanvas');
  if (cv) {
    cv.classList.remove('is-interactive', 'is-ripping');
    cv.style.transform = '';
  }
}

function closePackModal() {
  cleanupPackModalEffects();
  $('packModal').classList.remove('open');
  state.activePackSession = null;
}

function updateTearUi(val) {
  const pct = Math.max(0, Math.min(1, val));
  $('tearProgress').style.width = `${(pct * 100).toFixed(1)}%`;
  const thumb = $('tearThumb');
  const track = $('tearTrack');
  if (thumb && track) {
    const thumbW = thumb.offsetWidth || 32;
    const travel = Math.max(0, track.clientWidth - thumbW - 6);
    thumb.style.left = `${3 + travel * pct}px`;
  }
}

function renderActivePackPouch(tear = tearVal, drop = 0) {
  const sess = state.activePackSession;
  if (!sess) return;
  renderFoilPack($('heroPackCanvas'), {
    theme: sess.foilTheme,
    tear,
    drop,
    tiltX: packTilt.x,
    tiltY: packTilt.y,
    tier: sess.revealTier,
    title: sess.pouchLabel,
  });
}

function openPackTearModal(packId = 'standard', presetAnomaly = null, isMandatoryDirective = false) {
  cleanupPackModalEffects();
  sound.playClick();
  tearVal = 0;
  lastTearTickVal = 0;
  packTilt = { x: 0, y: 0 };

  const def = getPackDef(packId);
  // Pre-roll paid pack outcome so the glowing tear slit previews true rarity color on rip!
  const pendingRoll = isMandatoryDirective && presetAnomaly
    ? { primaryAnomaly: structuredClone(presetAnomaly), extras: [] }
    : def.roll();
  if (presetAnomaly && !isMandatoryDirective) {
    pendingRoll.primaryAnomaly = structuredClone(presetAnomaly);
  }
  const revealTier = pendingRoll.primaryAnomaly
    ? pendingRoll.primaryAnomaly.tier
    : def.id === 'blackmarket'
      ? 'HE'
      : 'SUPPLY';

  state.activePackSession = {
    packId: def.id,
    foilTheme: def.foilTheme,
    title: isMandatoryDirective ? '总部强制收容指派' : def.name,
    pouchLabel: isMandatoryDirective ? '强制收容' : def.short,
    presetAnomaly,
    isMandatoryDirective,
    pendingRoll,
    revealTier,
    isCompleting: false,
    rolled: null,
  };

  const box = $('packModalBox');
  box.classList.remove('is-revealed');
  box.dataset.revealTier = revealTier;
  box.scrollTop = 0;
  const flashVeil = $('packFlashVeil');
  if (flashVeil) flashVeil.dataset.revealTier = revealTier;
  $('heroPackCanvas').style.display = 'block';
  $('packRevealedCardMount').style.display = 'none';
  $('packRevealedCardMount').innerHTML = '';
  $('tearControls').style.display = 'flex';
  $('packPostActions').style.display = 'none';
  const stamp = $('packStampBadge');
  if (stamp) {
    stamp.classList.remove('is-stamped');
    stamp.textContent = '';
    delete stamp.dataset.stampKind;
  }
  updateTearUi(0);

  $('packModalKicker').textContent = isMandatoryDirective
    ? 'MANDATORY CONTAINMENT DIRECTIVE · 强制收容'
    : `CLASSIFIED POUCH · ${def.badge}`;
  $('packModalTitle').textContent = presetAnomaly ? `启封选定匿名袋 [${presetAnomaly.tier}]` : `启封 ${def.name}`;
  renderActivePackPouch(0, 0);
  $('packModal').classList.add('open');
}

function finishTear() {
  const sess = state.activePackSession;
  if (!sess || sess.isCompleting || sess.rolled) return;
  sess.isCompleting = true;
  isTearing = false;
  isCanvasSwiping = false;

  const cv = $('heroPackCanvas');
  cv.classList.add('is-ripping');
  cv.style.transform = '';
  $('tearTrack')?.classList.add('is-tearing');

  const startTear = tearVal;
  const ripDuration = Math.max(150, (1 - startTear) * 320);
  const startAt = performance.now();
  let lastSparkAt = 0;
  let lastSoundT = startTear;

  const animateRip = (now) => {
    if (state.activePackSession !== sess) return;
    const raw = Math.min(1, (now - startAt) / ripDuration);
    const eased = raw < 0.5 ? 2 * raw * raw : 1 - Math.pow(-2 * raw + 2, 2) / 2;
    const currentTear = startTear + (1 - startTear) * eased;
    tearVal = currentTear;
    updateTearUi(currentTear);
    renderActivePackPouch(currentTear, 0);

    if (now - lastSparkAt > 34) {
      lastSparkAt = now;
      getPackFx()?.emitTearSparks(currentTear, sess.revealTier, getPackFxAnchorRect());
    }
    if (currentTear - lastSoundT >= 0.17) {
      lastSoundT = currentTear;
      sound.playFoilTick(currentTear);
    }

    if (raw < 1) {
      packAnimRaf = requestAnimationFrame(animateRip);
      return;
    }

    // Peak Tear Break: Shockwave, Particles, Flash Veil, Modal Shake, Foil Drop-Away
    sess.rolled = sess.pendingRoll;
    const tier = sess.revealTier;
    const pal = TIER_FX_PALETTES[tier] || TIER_FX_PALETTES.TETH;

    sound.playFoilRip(tier);
    getPackFx()?.burst(tier, getPackFxAnchorRect());
    $('packBurst').classList.add('boom');
    $('packFlashVeil')?.classList.add('flash');
    $('tearControls').style.display = 'none';

    const box = $('packModalBox');
    if (pal.shake !== 'none') {
      box.classList.add(`shake-${pal.shake}`);
    }

    const dropStart = performance.now();
    const dropDur = 175;
    const animateDrop = (ts) => {
      if (state.activePackSession !== sess) return;
      const dt = Math.min(1, (ts - dropStart) / dropDur);
      renderActivePackPouch(1, dt * dt);
      if (dt < 1) {
        packAnimRaf = requestAnimationFrame(animateDrop);
      } else {
        packAnimRaf = null;
        presentRevealedPackContents(sess);
      }
    };
    packAnimRaf = requestAnimationFrame(animateDrop);
  };

  packAnimRaf = requestAnimationFrame(animateRip);
}

function presentRevealedPackContents(sess) {
  if (state.activePackSession !== sess || !sess.rolled) return;
  const def = getPackDef(sess.packId);
  const rolled = sess.rolled;
  const tier = sess.revealTier;

  $('heroPackCanvas').style.display = 'none';
  const mount = $('packRevealedCardMount');
  mount.innerHTML = '';

  let stampText = 'DISPATCHED · 战术签收';
  let stampKind = 'supply';

  if (rolled.primaryAnomaly) {
    const anom = rolled.primaryAnomaly;
    const isDup = state.cards.some((c) => c.kind === 'anomaly' && c.anomalyData?.code === anom.code);
    const isNewCodex = !state.meta.discoveredAnomalies.includes(anom.code);
    const cardEl = createFullCardElement(anom, state.tick, null, state.artStyle);
    cardEl.style.width = '296px';
    const innerCard = cardEl.querySelector('.archival-card');
    if (innerCard) {
      innerCard.classList.add('is-revealing');
      packRevealTimers.push(
        setTimeout(() => innerCard.classList.remove('is-revealing'), 880)
      );
    }
    mount.appendChild(cardEl);

    if (isDup) {
      stampText = 'ASCENDED · 升阶 Lv+1';
      stampKind = 'ascend';
    } else if (isNewCodex) {
      stampText = 'NEW ARCHIVE · 首次收录';
      stampKind = 'new';
    } else {
      stampText = 'CONTAINED · 档案核准';
      stampKind = 'supply';
    }

    $('packModalKicker').textContent = `${anom.code} · ${anom.tier} / ${anom.scpClass}${isDup ? ' · 重复升阶 Lv+1' : ''}`;
    $('packModalTitle').textContent = anom.name;
    $('packRevealQuote').textContent = `${anom.quote}（${anom.type}）`;
    $('packLootList').innerHTML = `
      <div style="font-family:var(--mono);font-size:10px;font-weight:700;color:var(--bronze);margin-bottom:2px;">${sess.isMandatoryDirective ? '总部强制收容指派（需自行购包筹措收容设施）：' : '本次启封将落桌的全部档案：'}</div>
      <div class="pack-loot-row" style="--stagger-i:0;"><strong>1. ${anom.name}${isDup ? '（自动升阶）' : ''}</strong><span class="dc-tier" data-tier="${anom.tier}">${anom.tier} 异常</span></div>
      ${rolled.extras.map((ex, i) => `<div class="pack-loot-row" style="--stagger-i:${i + 1};"><span>${i + 2}. ${ex.label}</span><span style="font-family:var(--mono);font-size:10.5px;color:var(--blueprint-blue);">随包附赠</span></div>`).join('')}
    `;
    $('packRevealHint').textContent = isDup
      ? '提示：可在左侧 1:2 实体档案卡上移动鼠标感受 3D 厚度与光栅反光；重复收容将自动为桌面同名异常升阶。'
      : '提示：可在左侧 1:2 实体档案卡上移动鼠标感受 3D 厚度与光栅反光。';
  } else {
    // Non-anomaly Tactical Pack (Logistics / Blackmarket Supply!)
    mount.innerHTML = `
      <div class="supply-manifest-card">
        <div style="font-family:var(--mono);font-size:10px;color:var(--gold);font-weight:700;letter-spacing:0.08em;">SITE-09 SUPPLY MANIFEST</div>
        <h3 style="margin:0;font-size:18px;color:var(--ink);">${rolled.headline}</h3>
        <p style="margin:0;font-size:12px;line-height:1.5;color:var(--ink-soft);">${rolled.quote}</p>
        <div style="border-top:1px dashed var(--faint);padding-top:8px;display:flex;flex-direction:column;gap:6px;">
          ${rolled.extras.map((ex, i) => `<div class="supply-manifest-item" style="--stagger-i:${i};">• ${ex.label}</div>`).join('')}
        </div>
      </div>
    `;
    $('packModalKicker').textContent = `${def.short} · 战术补给清单`;
    $('packModalTitle').textContent = rolled.headline;
    $('packRevealQuote').textContent = rolled.quote;
    $('packLootList').innerHTML = rolled.extras
      .map((ex, i) => `<div class="pack-loot-row" style="--stagger-i:${i};"><strong>${i + 1}. ${ex.label}</strong><span style="font-family:var(--mono);font-size:10.5px;color:var(--gold);">战术卡片</span></div>`)
      .join('');
    $('packRevealHint').textContent = '提示：本次启封为战术补给清单，不含 1:2 异常档案卡；点击下方按钮即可将全部补给卡投放至桌面。';
  }

  sound.playCardWhoosh();
  sound.playReveal(tier);
  mount.style.display = 'block';
  const box = $('packModalBox');
  box.classList.add('is-revealed');
  box.scrollTop = 0;
  $('packPostActions').style.display = 'flex';

  // Slam Risograph classification rubber stamp right as card finishes landing
  packRevealTimers.push(
    setTimeout(() => {
      if (state.activePackSession !== sess) return;
      const stamp = $('packStampBadge');
      if (!stamp) return;
      stamp.textContent = stampText;
      stamp.dataset.stampKind = stampKind;
      stamp.classList.remove('is-stamped');
      void stamp.offsetWidth;
      stamp.classList.add('is-stamped');
      sound.playStamp();
    }, 460)
  );
}

function deployPackSessionToDesk() {
  const sess = state.activePackSession;
  if (!sess?.rolled) return;
  const { primaryAnomaly, extras } = sess.rolled;
  const deployedIds = [];

  if (primaryAnomaly) {
    const res = deployOrAscendAnomaly(primaryAnomaly, 420, 234);
    if (res?.card?.id) deployedIds.push(res.card.id);
  }
  extras.forEach((ex, i) => {
    const bx = 540 + i * 130;
    const by = 684;
    let c = null;
    if (ex.type === 'energy') c = spawnOrStackCard(makeEnergySpec(ex.count || 1, '随包能源'), bx, by);
    else if (ex.type === 'protocol') c = spawnOrStackCard(makeProtocolSpec(ex.proto), bx, by);
    else if (ex.type === 'mtf') c = spawnOrStackCard(makeMtfSpec(), 340, 684);
    else if (ex.type === 'dclass') c = spawnOrStackCard(makeDClassSpec(ex.count || 2), 382, 684);
    else if (ex.type === 'singularity') c = spawnOrStackCard(makeSingularitySpec(), bx, by);
    else if (ex.type === 'clue') c = spawnOrStackCard(makeClueSpec('黑市禁忌密文', 'GoI 走私密文', 'WAW'), bx, by);
    else if (ex.type === 'fear') c = spawnOrStackCard(makeFearSpec(), 320, 502);
    if (c?.id) deployedIds.push(c.id);
  });

  sound.playStamp();
  eventBus.emit('packOpened', sess);
  pushTicker(`[启封落桌] ${sess.title} 内含卡牌已全部投放到方格纸桌面。`, 'good');
  closePackModal();
  renderSpatialLayer();

  // Tactile landing highlight on newly deployed desk cards
  deployedIds.forEach((cid, idx) => {
    const el = document.querySelector(`.desk-card[data-card-id="${cid}"]`);
    if (!el) return;
    el.style.animationDelay = `${idx * 65}ms`;
    el.classList.add('just-deployed');
    setTimeout(() => {
      el.classList.remove('just-deployed');
      el.style.animationDelay = '';
    }, 900 + idx * 65);
  });
}

/* =========================================================
   ENDLESS CYCLE, AUTOMATIC QLIPHOTH STABILITY & BREACH (v0.5)
   ========================================================= */
function adjustAnomalyStability(card, delta, reason = '') {
  if (!card || card.kind !== 'anomaly' || !card.anomalyData) return;
  const a = card.anomalyData;
  if (a.breached) return;
  const prev = a.stability;
  a.stability = Math.max(0, Math.min(a.maxStability, a.stability + delta));
  if (a.stability === prev) return;

  if (delta < 0 && a.stability === 1) {
    sound.playMemeticGlitch();
    pushTicker(`[稳定预警] ${card.name} 稳定计数降至 1/${a.maxStability}（${reason || '收容波动'}），随时可能突破收容！`, 'warn');
  } else if (a.stability <= 0) {
    spawnBreachVerb(card, reason || '稳定度归零');
    return;
  }
  renderCards();
}

function resolveTimeCycle() {
  const needed = currentUpkeepNeed();
  const paid = consumeEnergyFromDesk(needed);

  state.cycle += 1;
  state.cycleElapsed = 0;
  if (state.cycle > state.meta.bestCycle) {
    state.meta.bestCycle = state.cycle;
    saveMeta();
  }
  updateArchiveHUD();
  updateCycleHudBar();
  eventBus.emit('cycleEnd', { cycle: state.cycle, paid });

  // 1. Advance antimemetic forgetfulness across desk anomalies each cycle
  let newlyCloaked = 0;
  state.cards.forEach((c) => {
    if (c.kind === 'anomaly' && c.anomalyData?.metaTrait === 'antimeme') {
      const st = ensureAntimemeState(c);
      if (st.mnesticLockCycles > 0) {
        st.mnesticLockCycles -= 1;
      } else if (!state.spatial.mnesticRevealed?.has(c.id)) {
        const wasCloaked = st.stage === 'cloaked';
        st.untouchedCycles += 1;
        if (!wasCloaked && st.untouchedCycles >= ANTIMEME_CONFIG.cloakAfterCycles) {
          st.stage = 'cloaked';
          newlyCloaked += 1;
        }
      }
    }
  });
  if (newlyCloaked > 0) {
    sound.playMemeticGlitch();
    pushTicker('[逆模因隐身] 连续 1 周期未观测——桌上某份档案已从视野中彻底淡隐，需【W级记忆强化剂】显影！', 'warn');
  }

  // 2. Energy Upkeep Settlement & Automatic Deep-Cycle Containment Pressure
  if (paid) {
    sound.playStamp();
    pushTicker(`[周期 ${String(state.cycle).padStart(2, '0')}] 自动征收 ${needed} 能源完成，卡包架已补货。`, 'info');
  } else {
    state.hume = Math.max(0.05, state.hume - 0.22);
    updateHumeHUD();
    sound.playAlarm();
    pushTicker(`[能源断供] 桌面不足 ${needed} 能源！休谟暴跌并触发自动收容突破！`, 'warn');
    const housedRoom =
      state.rooms.find((r) => r.anomalyCard && !r.damaged && (r.anomalyCard.tier === 'WAW' || r.anomalyCard.tier === 'ALEPH')) ||
      state.rooms.find((r) => r.anomalyCard && !r.damaged);
    if (housedRoom) {
      adjustRoomAnomalyStability(housedRoom, -99, '能源征收断供');
    } else {
      const target = state.cards.find((c) => c.kind === 'anomaly' && !c.anomalyData?.breached);
      if (target) adjustAnomalyStability(target, -99, '能源征收断供');
      else spawnBreachVerb(null, '能源征收断供');
    }
  }

  // Deep-Cycle Containment Pressure (Cycle >= 3 or Low Hume < 0.65)
  if (!state.gameOver && paid && (state.cycle >= 3 || state.hume < 0.65)) {
    const housedRooms = state.rooms.filter((r) => r.built && !r.damaged && r.anomalyCard);
    if (housedRooms.length > 0) {
      const highRooms = housedRooms.filter((r) => ['HE', 'WAW', 'ALEPH'].includes(r.anomalyCard.tier));
      const pool = highRooms.length > 0 ? highRooms : housedRooms;
      const vr = pool[Math.floor(Math.random() * pool.length)];
      if (vr.deviceCard?.protoId === 'sra' && Math.random() < 0.65) {
        pushTicker(`[稳定锚拦截] ${vr.code} 受到的周期收容压迫已被稳流场抵消。`, 'good');
      } else {
        adjustRoomAnomalyStability(vr, -1, '周期收容压迫');
      }
    } else {
      const candidates = state.cards.filter((c) => c.kind === 'anomaly' && !c.anomalyData?.breached);
      if (candidates.length > 0) {
        const victim = candidates[Math.floor(Math.random() * candidates.length)];
        adjustAnomalyStability(victim, -1, '周期收容压迫');
      }
    }
  }

  // 3. Restock Top Physical Pack Shelf (No free odd-cycle pouch conflict!)
  restockPackShelf();

  // 4. Even Cycles (2, 4, 6...): Mandatory 3-Choose-1 Blind-Quote Containment Directive (Anomaly ONLY!)
  if (!state.gameOver && state.cycle % 2 === 0) {
    setSpeed(0);
    openThreeChoiceModal(false);
  }

  renderCards();
  renderVerbs();
}

function spawnBreachVerb(targetCard = null, reason = '') {
  const anomCard = targetCard ||
    state.cards.find((c) => c.kind === 'anomaly' && !c.anomalyData?.breached && (c.tier === 'WAW' || c.tier === 'ALEPH')) ||
    state.cards.find((c) => c.kind === 'anomaly' && !c.anomalyData?.breached) ||
    state.cards.find((c) => c.kind === 'anomaly');

  if (state.verbs.some((v) => v.kind === 'breach')) {
    // Cascade shock if another anomaly breaks containment while a breach is already active!
    state.hume = Math.max(0.05, state.hume - 0.10);
    updateHumeHUD();
    sound.playAlarm();
    spawnOrStackCard(makeFearSpec(), 680, 684);
    pushTicker(`[连锁失控] ${anomCard?.name || '异常体'} 稳定度归零（${reason || '连锁反应'}），额外冲击休谟 -0.10 并溢出精神污染！`, 'warn');
    renderCards();
    return;
  }

  if (anomCard?.anomalyData) {
    anomCard.anomalyData.breached = true;
    anomCard.anomalyData.stability = 0;
  }
  const breachVerb = {
    id: uid('verb-breach'),
    kind: 'breach',
    name: '收容突破',
    en: 'BREACH CRISIS',
    sigil: 'breach',
    x: 1126,
    y: 502,
    duration: 26,
    elapsed: 0,
    status: 'running',
    magnetic: true,
    breachedCardId: anomCard?.id || null,
    desc: `自动突破警报（${reason || '稳定度归零'}）：${anomCard ? anomCard.name : '未知异常'} 正在冲击现实护盾！拖入【MTF / 特工 / E.G.O / 记忆删除剂】镇压。`,
    slots: [
      { key: 'suppress', label: '投入镇压力量', req: ['suppression', 'personnel', 'ego'], optional: false, card: null, magnetic: true },
    ],
  };
  state.verbs.push(breachVerb);
  state.hume = Math.max(0.12, state.hume - 0.16);
  updateHumeHUD();
  sound.playAlarm();
  eventBus.emit('breach', { anomaly: anomCard, reason });
  pushTicker(`[收容突破] ${anomCard?.name || '异常体'} 因「${reason || '稳定度归零'}」突破收容！请立刻拖入镇压力量。`, 'warn');
  renderVerbs();
  renderCards();
}

function resolveBreachSuppressed(verb) {
  const suppressor = verb.slots[0].card;
  if (suppressor && suppressor.kind !== 'protocol') spawnOrStackCard(suppressor, 620, 694);
  let escortedRoomCode = '';
  if (verb.breachedCardId) {
    const anom = state.cards.find((c) => c.id === verb.breachedCardId);
    if (anom?.anomalyData) {
      anom.anomalyData.breached = false;
      anom.anomalyData.stability = anom.anomalyData.maxStability;
      const originRoom = anom.originRoomId
        ? state.rooms.find((r) => r.id === anom.originRoomId && r.built && !r.anomalyCard)
        : null;
      if (originRoom) {
        state.cards = state.cards.filter((c) => c.id !== anom.id);
        originRoom.anomalyCard = anom;
        escortedRoomCode = originRoom.code;
      }
    }
  }
  state.verbs = state.verbs.filter((v) => v.id !== verb.id);
  if (state.openVerbId === verb.id) closeVerbDrawer();
  state.hume = Math.min(1.0, state.hume + 0.2);
  state.funds += FACILITY_ECONOMY.breachSuppressBonus;
  state.breachesSuppressedThisRun += 1;
  state.meta.totalBreachesSuppressed += 1;
  saveMeta();
  updateHumeHUD();
  updateEconomyHUD();
  sound.playReveal('WAW');
  spawnOrStackCard(makeEnergySpec(1, '镇压回收能源'), 1136, 694);
  pushTicker(
    escortedRoomCode
      ? `[镇压完成] ${suppressor?.name || '特遣队'} 已将怪物押回 ${escortedRoomCode}（奖金 +₵${FACILITY_ECONOMY.breachSuppressBonus}，请修复防爆门）！`
      : `[镇压完成] ${suppressor?.name || '特遣队'} 化解了突破，获奖金 +₵${FACILITY_ECONOMY.breachSuppressBonus} 与 +1 PE-能源！`,
    'good'
  );
  renderVerbs();
  renderFacilityRooms();
  renderB3SupportBay();
  renderCards();
}

function resolveBreachFailed(verb) {
  state.verbs = state.verbs.filter((v) => v.id !== verb.id);
  if (state.openVerbId === verb.id) closeVerbDrawer();
  state.hume = Math.max(0.05, state.hume - 0.26);
  updateHumeHUD();
  sound.playAlarm();
  pushTicker('[镇压超时] 站点休谟重创，现实开始坍塌！', 'warn');
  renderVerbs();
}

function updateHumeHUD() {
  $('humeVal').textContent = `${state.hume.toFixed(2)} Hm`;
  const hasBreach = state.verbs.some((v) => v.kind === 'breach');
  document.body.classList.toggle('breach-active', hasBreach || state.kclassLeft !== null);
  document.body.classList.toggle('hume-warp', state.hume < 0.72);

  if (state.hume <= 0.25 && state.kclassLeft === null && !state.gameOver) {
    state.kclassLeft = 20;
    sound.playAlarm();
    pushTicker('[CK 级现实重构预警] 休谟低于 0.25！20 秒内未稳住休谟将导致站点毁灭！', 'warn');
  } else if (state.hume > 0.28 && state.kclassLeft !== null) {
    state.kclassLeft = null;
    pushTicker('[CK 级警报解除] 休谟已回升至安全线以上！', 'good');
  }

  const kb = $('kclassBanner');
  kb.classList.toggle('show', state.kclassLeft !== null && !state.gameOver);
  if (state.kclassLeft !== null) $('kclassCountdown').textContent = `${Math.max(0, state.kclassLeft).toFixed(1)}s`;
}

function triggerGameOver() {
  state.gameOver = true;
  state.speed = 0;
  sound.playAlarm();
  $('kclassBanner').classList.remove('show');
  $('gameoverStats').innerHTML = `
    <div class="codex-stat-box"><small>存活周期</small><strong>${state.cycle}</strong></div>
    <div class="codex-stat-box"><small>镇压突破</small><strong>${state.breachesSuppressedThisRun}</strong></div>
    <div class="codex-stat-box"><small>隐秘配方发现</small><strong>${state.meta.discoveredRecipes.length}/${getTotalRecipeCount()}</strong></div>
  `;
  $('gameoverModal').classList.add('open');
}

/* =========================================================
   INSPECTOR DRAWER & CODEX
   ========================================================= */
function openInspectorDrawer(cardId) {
  const card = findCardAnywhere(cardId);
  if (!card) return;
  state.selectedCardId = cardId;
  const drawer = $('inspectDrawer');
  const mount = $('inspectMount');
  const extra = $('inspectExtraControls');
  mount.innerHTML = '';
  extra.innerHTML = '';
  inspectorDioramaCanvas = null;

  $('inspectHeaderCode').textContent = card.kind === 'anomaly'
    ? `${card.anomalyData.code} · 3D 实体档案`
    : `${card.kind.toUpperCase()} · 档案详情`;

  if (card.kind === 'anomaly') {
    touchAntimemeCard(card);
    const fullCard = createFullCardElement(card.anomalyData, state.tick, null, state.artStyle);
    fullCard.style.width = '276px';
    inspectorDioramaCanvas = fullCard.querySelector('.full-diorama-canvas');
    mount.appendChild(fullCard);

    if (state.spatial.memeticInfected?.has(card.id)) {
      const warn = document.createElement('div');
      warn.className = 'inspect-memetic-banner';
      warn.textContent = '模因干扰：邻格存在未屏蔽认知危害，请隔离至 B2 或部署法拉第屏蔽笼。';
      mount.appendChild(warn);
      mount.classList.add('is-memetic-corrupted');
    } else {
      mount.classList.remove('is-memetic-corrupted');
    }

    extra.innerHTML = WEATHER_ORDER.map((wid) => {
      const w = WEATHERS[wid];
      return `<button class="w-mini-btn ${card.anomalyData.weather === wid ? 'active' : ''}" data-w="${wid}">${sigil(w.icon)} ${w.short}</button>`;
    }).join('');
    extra.querySelectorAll('.w-mini-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        sound.playClick();
        card.anomalyData.weather = btn.dataset.w;
        openInspectorDrawer(cardId);
        renderCards();
      });
    });
  } else {
    mount.classList.toggle('is-memetic-corrupted', Boolean(state.spatial.memeticInfected?.has(card.id)));
    const aspectBadges = card.aspects
      .map((a) => `<span class="aspect-pip ${ASPECT_META[a]?.cls || ''}" style="font-size:11px;padding:3px 7px;">${sigil(a)}${ASPECT_META[a]?.label || a}</span>`)
      .join('');
    mount.innerHTML = `
      <div class="inspect-simple-card">
        <div style="display:flex;align-items:center;gap:10px;">
          <span style="width:28px;height:28px;color:var(--gold);">${sigil(card.sigil || card.kind)}</span>
          <div>
            <div style="font-size:15px;font-weight:800;">${card.name} ${card.count > 1 ? `×${card.count}` : ''}</div>
            <div style="font-size:11.5px;color:var(--muted);">${card.subtitle}</div>
          </div>
        </div>
        <p style="margin:0;font-size:12.5px;line-height:1.5;color:var(--ink-soft);">${card.desc || ''}</p>
        <div style="display:flex;flex-wrap:wrap;gap:6px;">${aspectBadges}</div>
      </div>
    `;
    if (card.kind === 'pouch') {
      const btn = document.createElement('button');
      btn.className = 'btn btn-gold';
      btn.style.width = '100%';
      btn.style.justifyContent = 'center';
      btn.style.padding = '10px 14px';
      btn.style.fontSize = '13.5px';
      btn.innerHTML = `${sigil('unseal')} 立即撕开此收容袋`;
      btn.addEventListener('click', () => {
        const pid = card.packId || 'standard';
        if (card.count > 1) card.count -= 1;
        else state.cards = state.cards.filter((c) => c.id !== card.id);
        closeInspectorDrawer();
        renderCards();
        openPackTearModal(pid);
      });
      extra.appendChild(btn);
    }
    if (card.protoId === 'mnestics') {
      const pulseBtn = document.createElement('button');
      pulseBtn.className = 'btn btn-gold';
      pulseBtn.innerHTML = `${sigil('mnestics')} 释放全站 W级显影脉冲（消耗 1 份）`;
      pulseBtn.addEventListener('click', () => triggerMnesticPulse(card));
      extra.appendChild(pulseBtn);
    }
    if (card.count > 1) {
      const splitBtn = document.createElement('button');
      splitBtn.className = 'btn';
      splitBtn.innerHTML = `${sigil('split')} 拆分出 1 张到桌面`;
      splitBtn.addEventListener('click', () => {
        card.count -= 1;
        const copy = structuredClone(card);
        copy.id = uid('card');
        copy.count = 1;
        const pos = findOpenSpotNear(card.x, card.y);
        copy.x = pos.x;
        copy.y = pos.y;
        state.cards.push(copy);
        sound.playClick();
        renderCards();
        openInspectorDrawer(card.id);
      });
      extra.appendChild(splitBtn);
    }
  }
  drawer.classList.add('open');
  renderCards();
  renderSpatialLayer();
}

function closeInspectorDrawer() {
  state.selectedCardId = null;
  inspectorDioramaCanvas = null;
  $('inspectDrawer').classList.remove('open');
  renderCards();
  renderSpatialLayer();
}

function openCodexModal() {
  sound.playClick();
  $('codexStatsRow').innerHTML = `
    <div class="codex-stat-box"><small>历史最高存活周期</small><strong>DAY ${String(state.meta.bestCycle).padStart(2, '0')}</strong></div>
    <div class="codex-stat-box"><small>已收录异常档案</small><strong>${state.meta.discoveredAnomalies.length} / ${ALL_ANOMALIES.length}</strong></div>
    <div class="codex-stat-box"><small>已试出隐秘配方</small><strong>${state.meta.discoveredRecipes.length} / ${getTotalRecipeCount()}</strong></div>
  `;
  $('codexGrid').innerHTML = ALL_ANOMALIES.map((a) => {
    const unlocked = state.meta.discoveredAnomalies.includes(a.code);
    return `
      <div class="codex-item ${unlocked ? '' : 'locked'}" data-tier="${a.tier}">
        <div>
          <div style="font-size:12.5px;font-weight:800;color:var(--ink);">${unlocked ? a.name : '████████ [未收容]'}</div>
          <div style="font-family:var(--mono);font-size:10px;color:var(--muted);">${a.code} · ${unlocked ? a.scpClass : 'CLASSIFIED'}</div>
        </div>
        <span class="dc-tier">${a.tier}</span>
      </div>
    `;
  }).join('');
  $('codexModal').classList.add('open');
}

/* =========================================================
   MAIN LOOP & EVENTS
   ========================================================= */
function setSpeed(spd) {
  if (state.gameOver) return;
  state.speed = spd;
  $('btnPause').classList.toggle('active', spd === 0);
  $('btnSpeed1').classList.toggle('active', spd === 1);
  $('btnSpeed2').classList.toggle('active', spd === 2);
  $('pausedPill').classList.toggle('show', spd === 0);
  sound.playClick();
}

let lastFrameTime = performance.now();
let pixelAccum = 0;

function gameLoop(now) {
  const dt = Math.min(0.1, (now - lastFrameTime) / 1000);
  lastFrameTime = now;

  pixelAccum += dt;
  if (pixelAccum >= 0.085) {
    pixelAccum = 0;
    state.tick += 1;
    cardDioramaCanvases.forEach((cv, cardId) => {
      const c = state.cards.find((x) => x.id === cardId);
      if (c?.anomalyData) renderStyledDiorama(cv, c.anomalyData, state.tick);
    });
    roomDioramaCanvases.forEach((cv, roomId) => {
      const r = state.rooms.find((x) => x.id === roomId);
      if (r?.anomalyCard?.anomalyData) renderStyledDiorama(cv, r.anomalyCard.anomalyData, state.tick);
    });
    if (inspectorDioramaCanvas && state.selectedCardId) {
      const c = findCardAnywhere(state.selectedCardId);
      if (c?.anomalyData) renderStyledDiorama(inspectorDioramaCanvas, c.anomalyData, state.tick);
    }
    if (state.activePackSession?.rolled?.primaryAnomaly) {
      const pcv = $('packRevealedCardMount')?.querySelector('.full-diorama-canvas');
      if (pcv) renderStyledDiorama(pcv, state.activePackSession.rolled.primaryAnomaly, state.tick);
    }
  }

  // Periodic SCP Memetic text corruption shift (runs smoothly even while paused if leaks exist)
  state.metaPhaseAccum += dt;
  if (state.metaPhaseAccum >= 1.8) {
    state.metaPhaseAccum = 0;
    if ((state.spatial.memeticInfected?.size || 0) > 0) {
      state.metaPhase += 1;
      syncMetaUiDom();
    }
  }

  if (state.speed > 0 && !state.gameOver) {
    const simDt = dt * state.speed;
    let needsCardRerender = false;
    let needsMetaSync = false;

    // Real-time antimemetic cognitive fade timer
    state.cards.forEach((c) => {
      if (c.kind === 'anomaly' && c.anomalyData?.metaTrait === 'antimeme') {
        const st = ensureAntimemeState(c);
        const protectedNow = (st.mnesticLockCycles || 0) > 0 || state.spatial.mnesticRevealed?.has(c.id);
        if (!protectedNow && st.stage !== 'cloaked') {
          const prevStage = st.stage;
          st.untouchedSec += simDt;
          const nextStage = computeAntimemeStage(c, false);
          if (nextStage !== prevStage) {
            st.stage = nextStage;
            needsMetaSync = true;
            if (nextStage === 'fading') {
              pushTicker('[认知淡化] 零号空白档案柜正在从视网膜边缘褪色——触碰它或准备 W级记忆强化剂！', 'warn');
            }
          }
        }
      }
    });
    if (needsMetaSync) syncMetaUiDom();

    // Occasional eerie memetic whispers in ticker when unshielded memetic leaks persist
    if ((state.spatial.unshieldedMemeticSources?.length || 0) > 0) {
      state.whisperAccum += simDt;
      if (state.whisperAccum >= 18) {
        state.whisperAccum = 0;
        const src = state.spatial.unshieldedMemeticSources[state.whisperIdx % state.spatial.unshieldedMemeticSources.length];
        pushTicker(getMemeticWhisper(src.anomalyData?.sprite, state.whisperIdx), 'warn');
        state.whisperIdx += 1;
      }
    } else {
      state.whisperAccum = 0;
    }

    // Real-time Top-HUD Cycle Progression (no duplicate desk clock!)
    state.cycleElapsed += simDt;
    if (state.cycleElapsed >= state.cycleDuration) {
      resolveTimeCycle();
    }

    // v0.6 Automated Containment Room Work & Rest Bay SAN Recovery
    stepFacilitySimulation(simDt);

    state.verbs.forEach((verb) => {
      if (verb.status === 'running') {
        verb.elapsed += simDt;
        if (verb.elapsed >= verb.duration) finishVerb(verb);
      }
    });

    state.hazardAccum += simDt;
    if (state.hazardAccum >= 12) {
      state.hazardAccum = 0;
      const cloakedAntimemes = state.cards.filter((c) => isCardCloakedAntimeme(c)).length;
      if (state.spatial.redHazardCount > 0 || cloakedAntimemes > 0) {
        const redDrain = Math.min(0.08, state.spatial.redHazardCount * 0.025);
        const stealthDrain = cloakedAntimemes * ANTIMEME_CONFIG.cloakedHumeDrainPerTick;
        state.hume = Math.max(0.02, state.hume - redDrain - stealthDrain);
        updateHumeHUD();
        // Automatic Qliphoth stability decay under persistent red spatial conflicts!
        const redVictims = state.cards.filter(
          (c) => c.kind === 'anomaly' && !c.anomalyData?.breached && state.spatial.redHazardCardIds?.has(c.id),
        );
        if (redVictims.length > 0) {
          adjustAnomalyStability(redVictims[0], -1, '空间冲突恶化');
        }
      } else if (state.spatial.blueShieldCount > 0 && state.hume < 1.0) {
        state.hume = Math.min(1.0, state.hume + 0.02);
        updateHumeHUD();
      }
    }

    if (state.kclassLeft !== null) {
      state.kclassLeft -= simDt;
      $('kclassCountdown').textContent = `${Math.max(0, state.kclassLeft).toFixed(1)}s`;
      if (state.kclassLeft <= 0) triggerGameOver();
    }

    state.cards.forEach((c) => {
      if (c.decayMax && c.decayLeft !== null) {
        c.decayLeft -= simDt;
        const bar = document.querySelector(`.desk-card[data-card-id="${c.id}"] .dc-timer-bar > i`);
        if (bar) bar.style.width = `${Math.max(0, (c.decayLeft / c.decayMax) * 100)}%`;
        if (c.decayLeft <= 0) {
          c._expired = true;
          needsCardRerender = true;
          if (c.kind === 'fear') {
            state.hume = Math.max(0.04, state.hume - 0.12);
            updateHumeHUD();
            sound.playAlarm();
            pushTicker('[认知侵蚀] 未净化的【精神污染】彻底发作，站点休谟 -0.12 并动摇收容稳定！', 'warn');
            const vulnerable = state.cards
              .filter((x) => x.kind === 'anomaly' && !x.anomalyData?.breached)
              .sort((a, b) => a.anomalyData.stability - b.anomalyData.stability)[0];
            if (vulnerable) adjustAnomalyStability(vulnerable, -1, '精神污染发作');
          } else {
            pushTicker(`[归档消散] 限时卡片【${c.name}】已过期。`);
          }
        }
      }
    });
    if (needsCardRerender) {
      state.cards = state.cards.filter((c) => !c._expired);
      renderCards();
    }

    updateVerbTimersDOM();
    if (state.openVerbId) {
      const v = state.verbs.find((x) => x.id === state.openVerbId);
      if (v && v.status === 'running') {
        $('vdSub').textContent = `${v.en} · 运行中 ${Math.max(0, v.duration - v.elapsed).toFixed(1)}s`;
      }
    }
  }

  requestAnimationFrame(gameLoop);
}

function bindEvents() {
  const vp = $('deskViewport');
  const activePointers = new Map();
  let pinchState = null;

  vp.addEventListener('pointerdown', (e) => {
    if (e.target.closest('.facility-room, .b3-facility-card')) return;
    if (e.target !== vp && e.target !== $('deskWorld') && !e.target.classList.contains('bp-sector') && !e.target.closest('.bp-sector')) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    try { vp.setPointerCapture(e.pointerId); } catch {}

    if (activePointers.size === 1) {
      if (state.openVerbId) closeVerbDrawer();
      if (state.selectedCardId) closeInspectorDrawer();
      state.panning = { startX: e.clientX, startY: e.clientY, origX: state.camera.x, origY: state.camera.y };
      vp.classList.add('is-panning');
    } else if (activePointers.size === 2) {
      state.panning = null;
      const pts = Array.from(activePointers.values());
      const midX = (pts[0].x + pts[1].x) / 2;
      const midY = (pts[0].y + pts[1].y) / 2;
      const dist = Math.max(10, Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y));
      pinchState = {
        startDist: dist,
        startScale: state.camera.scale,
        worldMidX: (midX - state.camera.x) / state.camera.scale,
        worldMidY: (midY - state.camera.y) / state.camera.scale,
      };
    }
  });

  vp.addEventListener('pointermove', (e) => {
    if (activePointers.has(e.pointerId)) {
      activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    }
    if (activePointers.size >= 2 && pinchState) {
      const pts = Array.from(activePointers.values());
      const midX = (pts[0].x + pts[1].x) / 2;
      const midY = (pts[0].y + pts[1].y) / 2;
      const dist = Math.max(10, Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y));
      const newScale = Math.max(0.30, Math.min(1.45, pinchState.startScale * (dist / pinchState.startDist)));
      state.camera.scale = newScale;
      state.camera.x = midX - pinchState.worldMidX * newScale;
      state.camera.y = midY - pinchState.worldMidY * newScale;
      applyCamera();
      return;
    }
    if (!state.panning) return;
    state.camera.x = state.panning.origX + (e.clientX - state.panning.startX);
    state.camera.y = state.panning.origY + (e.clientY - state.panning.startY);
    applyCamera();
  });

  const endViewportPointer = (e) => {
    activePointers.delete(e.pointerId);
    if (activePointers.size < 2) pinchState = null;
    if (activePointers.size === 1) {
      const [rem] = activePointers.values();
      state.panning = { startX: rem.x, startY: rem.y, origX: state.camera.x, origY: state.camera.y };
    } else {
      state.panning = null;
      vp.classList.remove('is-panning');
    }
  };
  vp.addEventListener('pointerup', endViewportPointer);
  vp.addEventListener('pointercancel', endViewportPointer);

  vp.addEventListener('wheel', (e) => {
    e.preventDefault();
    zoomCameraBy(e.deltaY < 0 ? 1.09 : 0.92, e.clientX, e.clientY);
  }, { passive: false });

  $('btnPause').addEventListener('click', () => setSpeed(state.speed === 0 ? 1 : 0));
  $('btnSpeed1').addEventListener('click', () => setSpeed(1));
  $('btnSpeed2').addEventListener('click', () => setSpeed(2));
  $('btnResetView').addEventListener('click', () => {
    sound.playClick();
    if (isMobileViewport()) {
      centerCamera(state.mobileViewMode === 'overview' ? 'focus' : 'overview');
    } else {
      centerCamera();
    }
  });
  $('btnZoomIn')?.addEventListener('click', () => { sound.playClick(); zoomCameraBy(1.18); });
  $('btnZoomOut')?.addEventListener('click', () => { sound.playClick(); zoomCameraBy(0.84); });
  $('btnZoomToggle')?.addEventListener('click', () => {
    sound.playClick();
    centerCamera(state.mobileViewMode === 'overview' ? 'focus' : 'overview');
  });
  $('btnNextCycleNow').addEventListener('click', () => {
    if (!state.gameOver) resolveTimeCycle();
  });
  $('btnCloseChoice').addEventListener('click', () => $('choiceModal').classList.remove('open'));

  $('btnOpenCodex').addEventListener('click', openCodexModal);
  $('btnCloseCodex').addEventListener('click', () => $('codexModal').classList.remove('open'));
  $('codexModal').addEventListener('click', (e) => { if (e.target === $('codexModal')) $('codexModal').classList.remove('open'); });
  $('btnRestartRun').addEventListener('click', () => location.reload());

  $('btnCloseVerb').addEventListener('click', closeVerbDrawer);
  $('btnStartVerb').addEventListener('click', startVerbExecution);
  $('btnCloseInspect').addEventListener('click', closeInspectorDrawer);

  $('btnClosePack').addEventListener('click', closePackModal);

  // Interactive foil pouch hover tilt + direct swipe-to-rip + foolproof tap/click-to-open
  const heroPack = $('heroPackCanvas');
  heroPack.addEventListener('pointermove', (e) => {
    const sess = state.activePackSession;
    if (!sess || sess.isCompleting || sess.rolled) return;
    const rect = heroPack.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const nx = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const ny = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
    packTilt.x = (nx - 0.5) * 2;
    packTilt.y = (ny - 0.5) * 2;

    if (isCanvasSwiping) {
      const dx = e.clientX - canvasSwipeStartX;
      const dy = e.clientY - canvasSwipeStartY;
      canvasSwipeMaxDist = Math.max(canvasSwipeMaxDist, Math.hypot(dx, dy));
      const nextTear = Math.max(0.05, Math.min(1, Math.abs(dx) / (rect.width * 0.65)));
      if (nextTear > tearVal) {
        tearVal = nextTear;
        updateTearUi(tearVal);
        if (tearVal - lastTearTickVal >= 0.1) {
          lastTearTickVal = tearVal;
          sound.playFoilTick(tearVal);
          getPackFx()?.emitTearSparks(tearVal, sess.revealTier, rect);
        }
      }
      renderActivePackPouch(tearVal * 0.85, 0);
      if (tearVal >= 0.70) {
        isCanvasSwiping = false;
        finishTear();
      }
      return;
    }

    if (e.pointerType === 'mouse') {
      heroPack.classList.add('is-interactive');
      heroPack.style.transform = `perspective(680px) rotateY(${(packTilt.x * 11).toFixed(2)}deg) rotateX(${(-packTilt.y * 8).toFixed(2)}deg) scale(1.03)`;
      renderActivePackPouch(tearVal * 0.85, 0);
    }
  });

  heroPack.addEventListener('pointerleave', () => {
    if (isCanvasSwiping) return;
    packTilt = { x: 0, y: 0 };
    heroPack.classList.remove('is-interactive');
    heroPack.style.transform = '';
    if (state.activePackSession && !state.activePackSession.isCompleting && !state.activePackSession.rolled) {
      renderActivePackPouch(tearVal * 0.85, 0);
    }
  });

  heroPack.addEventListener('pointerdown', (e) => {
    const sess = state.activePackSession;
    if (!sess || sess.isCompleting || sess.rolled) return;
    e.preventDefault();
    isCanvasSwiping = true;
    canvasSwipeStartX = e.clientX;
    canvasSwipeStartY = e.clientY;
    canvasSwipeMaxDist = 0;
    heroPack.classList.add('is-ripping');
    try { heroPack.setPointerCapture(e.pointerId); } catch {}
  });

  const endCanvasSwipe = () => {
    if (!isCanvasSwiping) return;
    isCanvasSwiping = false;
    heroPack.classList.remove('is-ripping');
    // Both taps (even with finger wiggle up to 32px) and any meaningful swipe complete the tear!
    if (canvasSwipeMaxDist < 32 || tearVal >= 0.12) {
      finishTear();
    } else {
      tearVal = 0;
      lastTearTickVal = 0;
      updateTearUi(0);
      renderActivePackPouch(0, 0);
    }
  };
  heroPack.addEventListener('pointerup', endCanvasSwipe);
  heroPack.addEventListener('pointercancel', endCanvasSwipe);
  heroPack.addEventListener('click', () => {
    const sess = state.activePackSession;
    if (sess && !sess.isCompleting && !sess.rolled) finishTear();
  });

  const track = $('tearTrack');
  track.addEventListener('pointerdown', (e) => {
    const sess = state.activePackSession;
    if (!sess || sess.isCompleting || sess.rolled) return;
    e.preventDefault();
    isTearing = true;
    track.classList.add('is-tearing');
    try { track.setPointerCapture(e.pointerId); } catch {}
    const rect = track.getBoundingClientRect();
    tearVal = Math.max(0.1, Math.min(1, (e.clientX - rect.left) / Math.max(1, rect.width)));
    updateTearUi(tearVal);
    renderActivePackPouch(tearVal * 0.85, 0);
    sound.playFoilTick(tearVal);
    getPackFx()?.emitTearSparks(tearVal, sess.revealTier, getPackFxAnchorRect());
  });
  track.addEventListener('pointermove', (e) => {
    if (!isTearing) return;
    const sess = state.activePackSession;
    if (!sess || sess.isCompleting || sess.rolled) return;
    const rect = track.getBoundingClientRect();
    tearVal = Math.max(0, Math.min(1, (e.clientX - rect.left) / Math.max(1, rect.width)));
    updateTearUi(tearVal);
    renderActivePackPouch(tearVal * 0.85, 0);
    if (tearVal - lastTearTickVal >= 0.1) {
      lastTearTickVal = tearVal;
      sound.playFoilTick(tearVal);
      getPackFx()?.emitTearSparks(tearVal, sess.revealTier, getPackFxAnchorRect());
    }
    if (tearVal > 0.70) {
      isTearing = false;
      finishTear();
    }
  });
  const finishTearPointer = () => {
    if (!isTearing) return;
    isTearing = false;
    track.classList.remove('is-tearing');
    finishTear();
  };
  track.addEventListener('pointerup', finishTearPointer);
  track.addEventListener('pointercancel', finishTearPointer);
  track.addEventListener('click', () => {
    const sess = state.activePackSession;
    if (sess && !sess.isCompleting && !sess.rolled) finishTear();
  });
  $('btnPlaceOnDesk').addEventListener('click', deployPackSessionToDesk);

  window.addEventListener('keydown', (e) => {
    if (e.code === 'Space' && !e.repeat) {
      e.preventDefault();
      setSpeed(state.speed === 0 ? 1 : 0);
    } else if (e.key === 'Escape') {
      closeVerbDrawer();
      closeInspectorDrawer();
      closePackModal();
      $('codexModal').classList.remove('open');
      $('choiceModal').classList.remove('open');
    }
  });

  window.addEventListener('resize', () => centerCamera('auto'));
}

function hydrateHudSigils() {
  $('btnPause').innerHTML = `${sigil('pause')} 暂停`;
  $('btnSpeed1').innerHTML = `${sigil('play')} 1×`;
  $('btnSpeed2').innerHTML = `${sigil('fast')} 2×`;
  $('btnOpenCodex').innerHTML = `${sigil('archive')} 档案馆`;
  $('btnNextCycleNow').innerHTML = `${sigil('time')} 结算本周期`;
  $('btnResetView').innerHTML = `${sigil('center')} 复位`;
}

function init() {
  document.body.dataset.art = 'styleA';
  // v0.6 Start: auto-house starter anomaly & starter agent inside B1-01 so site immediately runs!
  const b1Room = state.rooms.find((r) => r.id === 'room-b1-1');
  const starterAnom = state.cards.find((c) => c.kind === 'anomaly');
  const starterAgent = state.cards.find((c) => c.id === 'card-ag-1');
  if (b1Room && starterAnom) {
    state.cards = state.cards.filter((c) => c.id !== starterAnom.id);
    b1Room.anomalyCard = starterAnom;
  }
  if (b1Room && starterAgent) {
    state.cards = state.cards.filter((c) => c.id !== starterAgent.id);
    b1Room.agentCard = starterAgent;
  }

  hydrateHudSigils();
  updateArchiveHUD();
  updateCycleHudBar();
  updateEconomyHUD();
  restockPackShelf();
  centerCamera();
  bindEvents();
  updateHumeHUD();
  renderFacilityRooms();
  renderB3SupportBay();
  renderVerbs();
  renderCards();
  pushTicker('SITE-09 蓝图经营就绪：B1-01 已开始自动产电产钱！双击收容袋开出新怪物关入 B2-01，攒经费扩建房间并防范收容突破！', 'good');
  requestAnimationFrame(gameLoop);
}

init();
