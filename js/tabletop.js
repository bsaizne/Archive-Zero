/* Archive Zero v0.3 — Extensible Registry-Driven Cultist Tabletop Engine
   Locked Art Direction: Style A (Risograph Archival Print)
   Registries: packs-registry.js | recipes-registry.js | spatial-rules.js */

import { INITIAL_ANOMALIES, PACK_POOL, WEATHERS, PROTOCOLS } from './data.js';
import { ASPECT_META, createInitialDeskCards, createInitialVerbs } from './tabletop-data.js';
import { PACK_DEFS, ALL_ANOMALIES, getPackDef, generateThreeChoiceOffers } from './registries/packs-registry.js';
import { matchAndExecuteRecipe, getTotalRecipeCount, getRandomProtocol } from './registries/recipes-registry.js';
import { CONDUIT_PIPES, cardCenter, getCardSector, evaluateSpatialGraph, getEffectiveProtocolRadius } from './registries/spatial-rules.js';
import {
  DOMAIN_META,
  TECH_BRANCHES,
  TECH_NODES,
  getTechNode,
  getInsightPool,
  computeO5Clearance,
  canUnlockTech,
  getTechModifiers,
} from './registries/tech-tree-registry.js';
import {
  SCP_ECONOMY,
  getAnomalyDomain,
  createInitialWings,
  computeSiteUpkeep,
  computeAnomalyCycleStipend,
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
const RUN_SAVE_KEY = 'archive_zero_run_v7';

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
  wings: createInitialWings(),
  restBay: { agentCard: null, damaged: false },
  funds: SCP_ECONOMY.initialFunds,
  insights: { reality: 0, memetic: 0, antimeme: 0, entity: 0 },
  unlockedTechs: new Set(),
  fieldworks: [],
  breaches: [],
  warningLockedThisCycle: new Set(),
  consecutiveDeficits: 0,
  victoryShown: false,
  endlessMode: false,
  recruitCounter: 0,
  speed: 1,
  cycle: 1,
  cycleDuration: SCP_ECONOMY.cycleDurationSec,
  cycleElapsed: 5,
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
  pendingMandatoryChoice: false,
  shelfStock: {},
  breachShocks: [],
  codexResetArmed: false,
  newRunArmed: false,
  lastSavedAt: null,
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
let inspectorDioramaCanvas = null;

function getCurrentTechMods() {
  return getTechModifiers(state.unlockedTechs);
}

function findCardAnywhere(cardId) {
  const desk = state.cards.find((c) => c.id === cardId);
  if (desk) return desk;
  if (state.restBay.agentCard?.id === cardId) return state.restBay.agentCard;
  const fw = state.fieldworks.find((f) => f.agentCard?.id === cardId);
  if (fw) return fw.agentCard;
  return null;
}

function getAllStaffCount() {
  let total = state.cards
    .filter((c) => c.kind === 'personnel')
    .reduce((sum, c) => sum + (c.count || 1), 0);
  if (state.restBay.agentCard) total += 1;
  total += state.fieldworks.length;
  state.verbs.forEach((v) => v.slots.forEach((s) => { if (s.card?.kind === 'personnel') total += 1; }));
  return total;
}

function getCurrentClearance() {
  const anomalies = state.cards.filter((c) => c.kind === 'anomaly' && c.anomalyData);
  const safeAnomalyCount = anomalies.filter((c) => !c.anomalyData.breached && !isCardCloakedAntimeme(c)).length;
  const decryptedRulesCount = anomalies.reduce(
    (sum, c) => sum + (c.anomalyData.rules?.filter((r) => r.revealed).length || 0),
    0,
  );
  return computeO5Clearance({
    safeAnomalyCount,
    decryptedRulesCount,
    unlockedTechCount: state.unlockedTechs.size,
  });
}

function computeExpectedCycleNet() {
  const anomalies = state.cards.filter((c) => c.kind === 'anomaly' && c.anomalyData);
  let stipend = 0;
  anomalies.forEach((c) => {
    const sec = getCardSector(c);
    const wing = sec && state.wings[sec.code] ? state.wings[sec.code] : null;
    stipend += computeAnomalyCycleStipend(c, {
      wing,
      auroraBoosted: state.spatial.auroraBoosted?.has(c.id),
      cloaked: isCardCloakedAntimeme(c),
    });
  });
  const upkeep = computeSiteUpkeep({
    cycle: state.cycle,
    anomalyCount: anomalies.length,
    staffCount: getAllStaffCount(),
    techMods: getCurrentTechMods(),
  });
  return { stipend, upkeep, net: stipend - upkeep };
}

function updateEconomyHUD() {
  const fEl = $('fundsVal');
  if (fEl) fEl.textContent = `₵${state.funds}`;

  const { stipend, upkeep, net } = computeExpectedCycleNet();
  const netEl = $('netFlowVal');
  if (netEl) {
    netEl.textContent = `+${stipend}/-${upkeep}`;
    netEl.style.color = net < 0 ? 'var(--stamp-red)' : '#215b46';
  }

  const clearance = getCurrentClearance();
  const clEl = $('clearanceVal');
  if (clEl) clEl.textContent = `O5 Lv.${clearance}`;

  const insEl = $('insightSummary');
  if (insEl) {
    const ins = state.insights;
    insEl.textContent = `${ins.reality}·${ins.memetic}·${ins.antimeme}·${ins.entity}`;
  }

  const tcEl = $('techCountBadge');
  if (tcEl) tcEl.textContent = `${state.unlockedTechs.size}/${TECH_NODES.length}`;

  const anyReady = TECH_NODES.some(
    (n) => canUnlockTech(n.id, { funds: state.funds, insights: state.insights, unlockedTechs: state.unlockedTechs, clearance }).ok,
  );
  $('btnOpenTech')?.classList.toggle('gold', anyReady);
}

function uid(prefix = 'id') {
  return `${prefix}-${Math.random().toString(36).slice(2, 8)}`;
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
  if (code && !state.meta.discoveredAnomalies.includes(code)) {
    state.meta.discoveredAnomalies.push(code);
    saveMeta();
    updateArchiveHUD();
  }
}

function updateArchiveHUD() {
  if ($('codexCount')) $('codexCount').textContent = `${state.meta.discoveredAnomalies.length}/${ALL_ANOMALIES.length}`;
  if ($('cycleNum')) $('cycleNum').textContent = String(state.cycle).padStart(2, '0');
  updateEconomyHUD();
}

function renderTickersDOM() {
  const container = $('deskTicker');
  if (!container) return;
  container.innerHTML = state.tickers
    .map((t) => `<div class="ticker-item ${t.type}" data-tk-id="${t.id}" title="点击关闭通知">${t.text}</div>`)
    .join('');
  container.querySelectorAll('.ticker-item').forEach((el) => {
    el.addEventListener('click', (e) => {
      e.stopPropagation();
      dismissTicker(el.dataset.tkId);
    });
  });
}

function dismissTicker(id) {
  const idx = state.tickers.findIndex((t) => t.id === id);
  if (idx === -1) return;
  const item = state.tickers[idx];
  if (item._timer) clearTimeout(item._timer);
  state.tickers.splice(idx, 1);
  renderTickersDOM();
}

function pushTicker(text, type = 'info') {
  const id = uid('tk');
  const duration = type === 'warn' ? 8200 : 5600;
  const item = { id, text, type, _timer: null };
  item._timer = setTimeout(() => {
    const el = document.querySelector(`.ticker-item[data-tk-id="${id}"]`);
    if (el) {
      el.classList.add('is-fading');
      setTimeout(() => dismissTicker(id), 260);
    } else {
      dismissTicker(id);
    }
  }, duration);
  state.tickers.unshift(item);
  while (state.tickers.length > 2) {
    const dropped = state.tickers.pop();
    if (dropped?._timer) clearTimeout(dropped._timer);
  }
  renderTickersDOM();
}

/* =========================================================
   MID-RUN AUTO-SAVE & RESUME (localStorage)
   ========================================================= */
let runSaveTimer = null;

function clearRunState() {
  if (runSaveTimer) {
    clearTimeout(runSaveTimer);
    runSaveTimer = null;
  }
  state.lastSavedAt = null;
  try {
    localStorage.removeItem(RUN_SAVE_KEY);
  } catch {}
}

function saveRunStateNow() {
  if (state.gameOver) return;
  try {
    const snapshot = {
      version: 7,
      savedAt: Date.now(),
      cycle: state.cycle,
      cycleElapsed: state.cycleElapsed,
      funds: state.funds,
      hume: state.hume,
      kclassLeft: state.kclassLeft,
      insights: state.insights,
      unlockedTechs: Array.from(state.unlockedTechs),
      wings: state.wings,
      restBay: state.restBay,
      cards: state.cards,
      verbs: state.verbs,
      fieldworks: state.fieldworks,
      breaches: state.breaches,
      warningLockedThisCycle: Array.from(state.warningLockedThisCycle),
      consecutiveDeficits: state.consecutiveDeficits,
      victoryShown: state.victoryShown,
      endlessMode: state.endlessMode,
      recruitCounter: state.recruitCounter,
      breachesSuppressedThisRun: state.breachesSuppressedThisRun,
      shelfStock: state.shelfStock,
    };
    localStorage.setItem(RUN_SAVE_KEY, JSON.stringify(snapshot));
    state.lastSavedAt = snapshot.savedAt;
  } catch {}
}

function scheduleRunSave() {
  if (state.gameOver) return;
  if (runSaveTimer) clearTimeout(runSaveTimer);
  runSaveTimer = setTimeout(() => {
    runSaveTimer = null;
    saveRunStateNow();
  }, 240);
}

function tryRestoreRunState() {
  try {
    const raw = localStorage.getItem(RUN_SAVE_KEY);
    if (!raw) return false;
    const saved = JSON.parse(raw);
    if (!saved || saved.version !== 7 || !Array.isArray(saved.cards) || saved.cards.length === 0) return false;
    state.cycle = Number(saved.cycle || 1);
    state.cycleElapsed = Number(saved.cycleElapsed || 0);
    state.funds = Number(saved.funds ?? SCP_ECONOMY.initialFunds);
    state.hume = Number(saved.hume ?? 0.96);
    state.kclassLeft = typeof saved.kclassLeft === 'number' ? saved.kclassLeft : null;
    state.insights = {
      reality: Number(saved.insights?.reality || 0),
      memetic: Number(saved.insights?.memetic || 0),
      antimeme: Number(saved.insights?.antimeme || 0),
      entity: Number(saved.insights?.entity || 0),
    };
    state.unlockedTechs = new Set(Array.isArray(saved.unlockedTechs) ? saved.unlockedTechs : []);
    state.wings = saved.wings?.B1 && saved.wings?.B2 ? saved.wings : createInitialWings();
    state.restBay = saved.restBay ? { agentCard: saved.restBay.agentCard || null, damaged: Boolean(saved.restBay.damaged) } : { agentCard: null, damaged: false };
    state.cards = saved.cards;
    state.verbs = Array.isArray(saved.verbs) && saved.verbs.length >= 2 ? saved.verbs : createInitialVerbs();
    state.fieldworks = Array.isArray(saved.fieldworks) ? saved.fieldworks : [];
    state.breaches = Array.isArray(saved.breaches) ? saved.breaches : [];
    state.warningLockedThisCycle = new Set(Array.isArray(saved.warningLockedThisCycle) ? saved.warningLockedThisCycle : []);
    state.consecutiveDeficits = Number(saved.consecutiveDeficits || 0);
    state.victoryShown = Boolean(saved.victoryShown);
    state.endlessMode = Boolean(saved.endlessMode);
    state.recruitCounter = Number(saved.recruitCounter || 0);
    state.breachesSuppressedThisRun = Number(saved.breachesSuppressedThisRun || 0);
    state.shelfStock = saved.shelfStock && typeof saved.shelfStock === 'object' ? saved.shelfStock : {};
    state.lastSavedAt = Number(saved.savedAt || Date.now());
    state.cards.forEach((c) => {
      if (c.kind === 'personnel') ensureCardSan(c);
    });
    return true;
  } catch {
    return false;
  }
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
  const roster = SCP_ECONOMY.agentRoster;
  const pick = roster[state.recruitCounter % roster.length];
  state.recruitCounter += 1;
  return {
    kind: 'personnel',
    tier: 'TETH',
    name: pick.name,
    subtitle: pick.subtitle,
    sigil: 'personnel',
    desc: '站点专业收容员：拖到桌面异常卡上松手可现场巡检解密（稳度+1、赚科研拨款与谱系洞察），也可穿戴 E.G.O 与镇压突破。',
    aspects: ['personnel', 'suppression'],
    san: 100,
    maxSan: 100,
    equippedEgo: null,
    count: 1,
    stackable: false,
  };
}

function makeMtfSpec(name = 'MTF 九尾狐支援') {
  return {
    kind: 'personnel',
    tier: 'WAW',
    name,
    subtitle: '机动特遣队 · 重装镇压',
    sigil: 'suppression',
    desc: '全副武装的快速反应联队，高理智上限，直面 WAW/ALEPH 收容突破的王牌战力！',
    aspects: ['personnel', 'suppression'],
    san: 120,
    maxSan: 120,
    equippedEgo: null,
    count: 1,
    stackable: false,
  };
}

function makeDClassSpec(count = 2) {
  return {
    kind: 'personnel',
    tier: 'ZAYIN',
    name: 'D 级消耗人员',
    subtitle: '现场探雷 · 可堆叠',
    sigil: 'personnel',
    desc: '廉价消耗型实验人员：拖到异常卡上试探解密，或应急阻挡低危突破（会牺牲）。',
    aspects: ['personnel'],
    san: 60,
    maxSan: 60,
    equippedEgo: null,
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
  const dom = getAnomalyDomain(anom);
  const domLabel = DOMAIN_META[dom]?.short || '异常';
  return {
    kind: 'anomaly',
    tier: anom.tier,
    level: 1,
    name: anom.name,
    subtitle: `${anom.code} · ${domLabel}`,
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

const SECTOR_PLACE_BOXES = {
  B1: { minX: 210, maxX: 590, minY: 212, maxY: 284 },
  B2: { minX: 782, maxX: 1162, minY: 212, maxY: 284 },
  B3: { minX: 690, maxX: 1164, minY: 688, maxY: 696 },
};

function isSpotBlocked(tx, ty) {
  const overlapsCard = state.cards.some((c) => Math.abs(c.x - tx) < 134 && Math.abs(c.y - ty) < 168);
  if (overlapsCard) return true;
  const overlapsVerb = state.verbs.some((v) => Math.abs(v.x - tx) < 134 && Math.abs(v.y - ty) < 138);
  if (overlapsVerb) return true;
  // Avoid overlapping B3 Rest Bay + Procurement Panel (x: 192..684, y: 652..874)
  if (tx < 678 && tx + 136 > 192 && ty < 874 && ty + 178 > 652) return true;
  // Avoid overlapping Top Pack Shelf (y: 44..160)
  if (ty < 164 && ty + 178 > 44 && tx < 1316 && tx + 136 > 186) return true;
  return false;
}

function inferPreferredSector(cardSpec) {
  if (!cardSpec) return null;
  if (cardSpec.kind === 'anomaly') {
    const ad = cardSpec.anomalyData;
    const preferB2 = ad?.metaTrait === 'memetic' || ad?.tier === 'WAW' || ad?.tier === 'ALEPH';
    return preferB2 ? 'B2' : 'B1';
  }
  if (cardSpec.kind === 'protocol' && cardSpec.radius) return 'B1';
  if (cardSpec.kind === 'personnel' || cardSpec.kind === 'protocol' || cardSpec.kind === 'ego' || cardSpec.kind === 'pouch' || cardSpec.kind === 'clue') {
    return 'B3';
  }
  return null;
}

function findOpenSpotNear(cx, cy, preferredSector = null) {
  // 1. Prefer clean slots inside the target home sector first (never straddling borders or Verbs!)
  const sectorOrder = preferredSector === 'B1'
    ? ['B1', 'B2']
    : preferredSector === 'B2'
      ? ['B2', 'B1']
      : preferredSector === 'B3'
        ? ['B3']
        : [];

  for (const secKey of sectorOrder) {
    const box = SECTOR_PLACE_BOXES[secKey];
    if (!box) continue;
    const candidates = [];
    for (let y = box.minY; y <= box.maxY; y += 36) {
      for (let x = box.minX; x <= box.maxX; x += 144) {
        const sx = snapGrid(x);
        const sy = snapGrid(y);
        if (!isSpotBlocked(sx, sy)) {
          candidates.push({ x: sx, y: sy, d: Math.hypot(sx - cx, sy - cy) });
        }
      }
    }
    if (candidates.length > 0) {
      candidates.sort((a, b) => a.d - b.d);
      return { x: candidates[0].x, y: candidates[0].y };
    }
  }

  // 2. Fallback: clean staging row just below B3 if B3 is full, or radial search avoiding Verbs/Panels
  if (preferredSector === 'B3') {
    for (let x = 690; x <= 1220; x += 144) {
      const sx = snapGrid(x);
      const sy = snapGrid(882);
      if (!isSpotBlocked(sx, sy)) return { x: sx, y: sy };
    }
  }

  for (let ring = 0; ring < 20; ring++) {
    const angle = ring * 1.15;
    const dist = 144 + ring * 28;
    const tx = snapGrid(Math.max(200, Math.min(2600, cx + Math.cos(angle) * dist)));
    const ty = snapGrid(Math.max(204, Math.min(1700, cy + Math.sin(angle) * dist)));
    // Keep away from Operations Deck verb band unless explicitly targeted
    if (ty > 436 && ty < 638 && tx > 480 && tx < 1120) continue;
    if (!isSpotBlocked(tx, ty)) return { x: tx, y: ty };
  }
  return { x: snapGrid(cx + 150), y: snapGrid(Math.max(212, cy)) };
}

function spawnOrStackCard(cardSpec, nearX, nearY, preferredSector = null) {
  if (cardSpec.stackable && cardSpec.stackKey) {
    const existing = state.cards.find((c) => c.stackable && c.stackKey === cardSpec.stackKey);
    if (existing) {
      existing.count += cardSpec.count || 1;
      renderCards();
      return existing;
    }
  }
  const sec = preferredSector || inferPreferredSector(cardSpec);
  const pos = findOpenSpotNear(nearX, nearY, sec);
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

/* One-Click Auto-Tidy: Merge loose stacks & align cards neatly by B1 / B2 / B3 */
function autoTidyDesk() {
  // 1. Merge any duplicate stackable cards
  const merged = [];
  state.cards.forEach((c) => {
    if (c.stackable && c.stackKey) {
      const mate = merged.find((m) => m.stackable && m.stackKey === c.stackKey);
      if (mate) {
        mate.count += c.count || 1;
        return;
      }
    }
    merged.push(c);
  });
  state.cards = merged;

  const b1Items = [];
  const b2Items = [];
  const b3Items = [];
  const fearItems = [];

  state.cards.forEach((c) => {
    if (c.kind === 'anomaly') {
      const ad = c.anomalyData;
      const toB2 = ad?.metaTrait === 'memetic' || ad?.tier === 'WAW' || ad?.tier === 'ALEPH';
      (toB2 ? b2Items : b1Items).push(c);
    } else if (c.kind === 'protocol' && c.radius) {
      // Faraday goes to B2 if memetic anomalies exist there, otherwise next to anomalies
      if (c.protoId === 'faraday' && b2Items.length > 0) b2Items.push(c);
      else b1Items.push(c);
    } else if (c.kind === 'fear') {
      fearItems.push(c);
    } else {
      b3Items.push(c);
    }
  });

  // Sort B3 nicely: personnel -> consumables -> ego -> pouches -> clues
  const b3Rank = (c) => (c.kind === 'personnel' ? 1 : c.kind === 'ego' ? 2 : c.kind === 'protocol' ? 3 : c.kind === 'pouch' ? 4 : 5);
  b3Items.sort((a, b) => b3Rank(a) - b3Rank(b));

  const placeInWing = (list, startX, baseY) => {
    list.forEach((c, i) => {
      const col = i % 3;
      const row = Math.floor(i / 3);
      c.x = snapGrid(startX + col * 162);
      c.y = snapGrid(baseY + (row === 0 ? 0 : 72));
    });
  };

  placeInWing(b1Items, 214, 224);
  placeInWing(b2Items, 786, 224);

  b3Items.forEach((c, i) => {
    const col = i % 4;
    const row = Math.floor(i / 4);
    c.x = snapGrid(696 + col * 146);
    c.y = snapGrid(692 + row * 190);
  });

  fearItems.forEach((c, i) => {
    c.x = snapGrid(216 + i * 146);
    c.y = snapGrid(492);
  });

  sound.playStamp();
  pushTicker('[桌面整备] 已按 B1 观测翼 / B2 隔离翼 / B3 整备区自动合并堆叠并整齐排布！', 'good');
  refreshAllManagementUI();
}

/* Deploy Anomaly or Ascend Existing Duplicate (Lv.2+) onto Open B1/B2 Blueprint Wings! */
function deployOrAscendAnomaly(anom, nearX = 420, nearY = 236) {
  recordAnomalyCodex(anom.code);
  const existing = state.cards.find((c) => c.kind === 'anomaly' && c.anomalyData?.code === anom.code);
  if (existing) {
    existing.level = (existing.level || 1) + 1;
    existing.anomalyData.maxStability += 1;
    existing.anomalyData.stability = existing.anomalyData.maxStability;
    const domLabel = DOMAIN_META[getAnomalyDomain(existing.anomalyData)]?.short || '异常';
    existing.subtitle = `${existing.anomalyData.code} · ${domLabel} Lv.${existing.level}`;
    touchAntimemeCard(existing);
    renderCards();
    updateEconomyHUD();
    pushTicker(`[收容升阶] 重复接管 ${existing.name}！升格为 Lv.${existing.level}（周期津贴 +30%、稳度上限 +1）！`, 'good');
    return { ascended: true, card: existing };
  }

  // Place memetic / WAW / ALEPH toward B2 isolated wing, others in B1 observation wing
  const preferB2 = anom.metaTrait === 'memetic' || anom.tier === 'WAW' || anom.tier === 'ALEPH';
  const tx = preferB2 ? 840 : nearX;
  const ty = 224;
  const card = spawnOrStackCard(makeAnomalyCardSpec(anom), tx, ty, preferB2 ? 'B2' : 'B1');
  updateEconomyHUD();
  return { ascended: false, card };
}

/* =========================================================
   SCHEME D SPATIAL RENDERER (Driven by spatial-rules.js + Tech Modifiers)
   ========================================================= */
function recordBreachShock(fromId, toId, label = '连锁冲击', durationMs = 4800) {
  state.breachShocks.push({
    fromId,
    toId,
    label,
    expiresAt: performance.now() + durationMs,
  });
}

function renderSpatialLayer() {
  const svg = $('tetherSvg');
  const lblSvg = $('linkLabelsSvg');
  let out = '';
  let labelsOut = '';

  const hasBreach = state.breaches.length > 0 || state.verbs.some((v) => v.kind === 'breach');
  const pipeCls = `conduit-pipe ${hasBreach ? 'alarm' : ''}`;
  CONDUIT_PIPES.forEach((d) => {
    out += `<path class="${pipeCls}" d="${d}" />`;
  });

  // Wing Emergency Lockdown Blast-Gate Seal Bar between B1 and B2 conduits!
  const b1Locked = (state.wings.B1?.lockdownLeft || 0) > 0;
  const b2Locked = (state.wings.B2?.lockdownLeft || 0) > 0;
  if (b1Locked || b2Locked) {
    out += `<rect class="lockdown-seal-bar" x="744" y="182" width="14" height="276" rx="5" />`;
    out += `<line x1="751" y1="194" x2="751" y2="446" stroke="rgba(228,245,245,0.75)" stroke-width="2" stroke-dasharray="6 5" />`;
    const lockTag = b1Locked && b2Locked ? '双翼封锁闸' : b1Locked ? 'B1 封锁闸' : 'B2 封锁闸';
    const lbw = Math.max(66, lockTag.length * 10 + 14);
    labelsOut += `
      <rect class="rel-label-bg" x="${751 - lbw / 2}" y="316" width="${lbw}" height="19" rx="9.5" stroke="#1b6d75" />
      <text class="rel-label-text" x="751" y="325.5" fill="#1b6d75">${lockTag}</text>
    `;
  }

  $('sectorB1')?.classList.toggle('sector-alarm', hasBreach);
  $('sectorB2')?.classList.toggle('sector-alarm', hasBreach);

  const techMods = getCurrentTechMods();

  // Engineering Compass Radius Rings (respects damaged/offline equipment & R2 radius boost!)
  const focusId = state.dragging?.cardId || state.selectedCardId;
  state.cards.forEach((card) => {
    if (!card.radius || card.damaged) return;
    const effR = card.kind === 'protocol' ? getEffectiveProtocolRadius(card, techMods) : card.radius;
    if (!effR) return;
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
    const op = isFocused ? 0.95 : 0.42;
    out += `<circle class="compass-ring ${rCls}" cx="${c.x}" cy="${c.y}" r="${effR}" style="opacity:${op};" />`;
    if (isFocused) {
      const labelColor = card.radiusKind === 'teal' ? 'rgba(31,122,115,0.85)' : 'rgba(54,87,120,0.75)';
      out += `<line x1="${c.x}" y1="${c.y}" x2="${c.x + effR}" y2="${c.y}" stroke="${labelColor}" stroke-dasharray="3 3" />`;
      out += `<text x="${c.x + effR - 36}" y="${c.y - 6}" font-family="JetBrains Mono, monospace" font-size="9.5" font-weight="700" fill="${labelColor}">R=${effR}</text>`;
    }
  });

  // Declarative Spatial Graph Evaluation
  state.spatial = evaluateSpatialGraph(state.cards, { techMods, wings: state.wings });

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

  // Active Breach Cascade Shock Rings, Threat Lines & Recent Shock Impact Arcs
  const nowTs = performance.now();
  state.breachShocks = state.breachShocks.filter((s) => s.expiresAt > nowTs);

  state.breaches.forEach((b) => {
    const anom = state.cards.find((c) => c.id === b.anomalyId);
    if (!anom) return;
    const ac = cardCenter(anom);
    out += `<circle class="breach-pulse-ring" cx="${ac.x}" cy="${ac.y}" r="${96 + b.stage * 14}" />`;

    // Red-black shock tether linking breaching anomaly -> its Breach Verb tile
    const bVerb = state.verbs.find((v) => v.id === b.verbId);
    if (bVerb) {
      const vx = bVerb.x + 59;
      const vy = bVerb.y + 59;
      const mx = (ac.x + vx) / 2;
      const my = Math.min(ac.y, vy) - 34;
      const pathD = `M ${ac.x} ${ac.y} Q ${mx} ${my} ${vx} ${vy}`;
      out += `<path class="breach-shock-line core-dark" d="${pathD}" />`;
      out += `<path class="breach-shock-line" d="${pathD}" />`;
    }

    // Show active cascade threat arcs toward vulnerable unbreached neighbors (blocked by Lockdown!)
    const srcSec = getCardSector(anom);
    const srcLocked = srcSec && (state.wings[srcSec.code]?.lockdownLeft || 0) > 0;
    const threatened = state.cards
      .filter((c) => c.kind === 'anomaly' && c.id !== anom.id && !c.anomalyData?.breached)
      .filter((c) => {
        const cSec = getCardSector(c);
        const crossWingBlocked = srcSec && cSec && srcSec.code !== cSec.code &&
          (srcLocked || (state.wings[cSec.code]?.lockdownLeft || 0) > 0);
        if (crossWingBlocked) return false;
        return Math.hypot(cardCenter(c).x - ac.x, cardCenter(c).y - ac.y) <= 360 || (srcSec && cSec && srcSec.code === cSec.code);
      })
      .sort((a, x) => Math.hypot(cardCenter(a).x - ac.x, cardCenter(a).y - ac.y) - Math.hypot(cardCenter(x).x - ac.x, cardCenter(x).y - ac.y));

    threatened.slice(0, 2).forEach((nb, idx) => {
      const nc = cardCenter(nb);
      const mx = (ac.x + nc.x) / 2;
      const my = (ac.y + nc.y) / 2 - 22;
      out += `<path class="breach-threat-line" d="M ${ac.x} ${ac.y} Q ${mx} ${my} ${nc.x} ${nc.y}" />`;
      if (idx === 0) {
        const bw = 64;
        labelsOut += `
          <rect class="rel-label-bg" x="${mx - bw / 2}" y="${my - 9}" width="${bw}" height="18" rx="9" stroke="#a62b2b" />
          <text class="rel-label-text" x="${mx}" y="${my}" fill="#a62b2b">连锁威胁</text>
        `;
      }
    });
  });

  state.breachShocks.forEach((sh) => {
    const src = state.cards.find((c) => c.id === sh.fromId);
    const dst = state.cards.find((c) => c.id === sh.toId);
    if (!src || !dst) return;
    const sc = cardCenter(src);
    const dc = cardCenter(dst);
    const mx = (sc.x + dc.x) / 2;
    const my = (sc.y + dc.y) / 2 - 28;
    const dPath = `M ${sc.x} ${sc.y} Q ${mx} ${my} ${dc.x} ${dc.y}`;
    out += `<path class="breach-shock-line core-dark" d="${dPath}" />`;
    out += `<path class="breach-shock-line" d="${dPath}" />`;
    const bw = Math.max(64, sh.label.length * 10 + 14);
    labelsOut += `
      <rect class="rel-label-bg" x="${mx - bw / 2}" y="${my - 9}" width="${bw}" height="18" rx="9" stroke="#b52424" />
      <text class="rel-label-text" x="${mx}" y="${my}" fill="#b52424">${sh.label}</text>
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

  const techMods = getCurrentTechMods();
  const lockCycles = ANTIMEME_CONFIG.mnesticPulseLockCycles * (techMods.mnesticLockMult || 1);
  let revealedCount = 0;
  let totalAntimeme = 0;
  let revealedBreaches = 0;
  state.cards.forEach((c) => {
    if (c.kind === 'anomaly' && c.anomalyData?.metaTrait === 'antimeme') {
      totalAntimeme += 1;
      const prevStage = computeAntimemeStage(c, state.spatial.mnesticRevealed?.has(c.id));
      if (prevStage !== 'clear') revealedCount += 1;
      touchAntimemeCard(c);
      c.antimemeState.mnesticLockCycles = lockCycles;
    }
  });
  state.breaches.forEach((b) => {
    if (b.domain === 'antimeme' && !b.revealed) {
      b.revealed = true;
      revealedBreaches += 1;
    }
  });

  if (revealedBreaches > 0) {
    pushTicker(
      `[W级显影脉冲] 强光扫破逆模因隐身突破（显形 ${revealedBreaches} 处）！现在可立刻派兵镇压！`,
      'good',
    );
  } else if (revealedCount > 0) {
    pushTicker(
      `[W级显影脉冲] 记忆扫描波掠过全站！强制显形 ${revealedCount} 份隐身逆模因档案并锁定 ${lockCycles} 周期抗遗忘！`,
      'good',
    );
  } else if (totalAntimeme > 0) {
    pushTicker(
      `[W级显影脉冲] 已为桌上 ${totalAntimeme} 份逆模因档案注入抗遗忘锚定（维持 ${lockCycles} 周期）。`,
      'good',
    );
  } else {
    pushTicker('[W级显影脉冲] 全站记忆扫描完毕，当前未发现隐身逆模因目标。', 'info');
  }

  renderCards();
  renderVerbs();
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
    const subText = verb.en;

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

function shelfSlotCanAccept() {
  return false;
}

function buyPackFromShelf(packId) {
  const def = getPackDef(packId);
  if (state.cycle < (def.unlockCycle || 1)) {
    pushTicker(`【${def.short}】将于第 ${def.unlockCycle} 周期解锁调拨。`, 'info');
    return false;
  }
  if ((state.shelfStock[packId] || 0) <= 0) {
    pushTicker(`【${def.short}】本周期调拨配额已用尽，下一周期自动补货！`, 'warn');
    return false;
  }
  const cost = def.costFunds || 90;
  if (state.funds < cost) {
    pushTicker(`站点预算不足：调拨【${def.short}】需要 ₵${cost}（当前 ₵${state.funds}）。`, 'warn');
    return false;
  }
  state.funds -= cost;
  state.shelfStock[packId] -= 1;
  sound.playStamp();
  pushTicker(`[调拨启封] 消耗 ₵${cost}，已取出【${def.short}】—— 滑动或点击即可撕开！`, 'good');
  updateEconomyHUD();
  renderPackShelf();
  renderB3SupportBay();
  renderWingControls();
  closeInspectorDrawer();
  openPackTearModal(packId);
  return true;
}

function renderPackShelf() {
  const container = $('packShelfSlots');
  if (!container) return;
  container.innerHTML = '';

  Object.values(PACK_DEFS).forEach((def) => {
    const unlocked = state.cycle >= (def.unlockCycle || 1);
    const stock = state.shelfStock[def.id] || 0;
    const cost = def.costFunds || 90;
    const affordable = unlocked && stock > 0 && state.funds >= cost;

    const el = document.createElement('div');
    el.className = `shelf-slot ${!unlocked ? 'is-locked' : stock <= 0 ? 'is-empty' : ''}`;
    el.dataset.packId = def.id;
    el.innerHTML = `
      <canvas width="260" height="375"></canvas>
      <div class="shelf-meta">
        <div class="shelf-name-row">
          <span class="shelf-name">${def.short}</span>
          <span class="shelf-cost" style="${affordable ? '' : 'opacity:0.6;'}">₵${cost}</span>
        </div>
        <div class="shelf-sub">${def.badge} · ${def.id === 'logistics' ? '专出协议/安保' : def.id === 'highrisk' ? 'WAW/ALEPH 高津贴' : def.id === 'blackmarket' ? '914/拨款/密文' : '稳健收容异常'}</div>
        <div class="shelf-stock-row">
          <span>${!unlocked ? `第 ${def.unlockCycle} 周期解锁` : stock > 0 ? `余 ${stock}/${def.stockPerCycle}` : '本周期售罄'}</span>
          <span>${unlocked && stock > 0 ? (affordable ? '点击启封' : '预算不足') : '等待补货'}</span>
        </div>
      </div>
    `;
    renderFoilPack(el.querySelector('canvas'), { theme: def.foilTheme, tear: 0, title: def.short });
    el.addEventListener('click', (e) => {
      e.stopPropagation();
      buyPackFromShelf(def.id);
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
   v0.7 PURE SCP SITE MANAGEMENT ENGINE (Tech Tree, Wings, Fieldwork, Procurement)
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

function restBayCanAcceptCard(card) {
  return Boolean(card && card.kind === 'personnel' && !state.restBay.agentCard && !state.restBay.damaged);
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

function addDomainInsight(domain, amount = 1) {
  const key = DOMAIN_META[domain] ? domain : 'reality';
  state.insights[key] = (state.insights[key] || 0) + amount;
  updateEconomyHUD();
  if ($('techModal')?.classList.contains('open')) renderTechModal();
}

function spawnCardFloatPop(cardId, text, isWarn = false) {
  const el = document.querySelector(`.desk-card[data-card-id="${cardId}"]`);
  if (!el) return;
  const pop = document.createElement('div');
  pop.className = `room-float-pop ${isWarn ? 'warn' : ''}`;
  pop.textContent = text;
  el.appendChild(pop);
  setTimeout(() => pop.remove(), 1250);
}

/* --- Open B1 / B2 Wing Controls (Upgrade / Repair / Emergency Lockdown) --- */
function upgradeWing(code) {
  const wing = state.wings[code];
  const techMods = getCurrentTechMods();
  if (!wing || wing.damaged) return;
  if (!techMods.canUpgradeWings) {
    pushTicker('请先在【科技树】点亮「F1 · 翼区工程强化」再升级 B1/B2 翼区！', 'info');
    openTechModal();
    return;
  }
  const curDef = SCP_ECONOMY.wingUpgrades[code]?.[wing.level];
  if (!curDef || !curDef.upgradeCost) return;
  if (state.funds < curDef.upgradeCost) {
    pushTicker(`站点预算不足：升级 ${code} 翼区需要 ₵${curDef.upgradeCost}。`, 'warn');
    return;
  }
  state.funds -= curDef.upgradeCost;
  wing.level += 1;
  const nextDef = SCP_ECONOMY.wingUpgrades[code][wing.level];
  sound.playUnlock();
  pushTicker(`[翼区强化] ${code} 已升级为【${nextDef.label}】！`, 'good');
  refreshAllManagementUI();
}

function repairWing(code) {
  const wing = state.wings[code];
  if (!wing || !wing.damaged) return;
  const cost = SCP_ECONOMY.repairWingCost;
  if (state.funds < cost) {
    pushTicker(`预算不足：抢修 ${code} 翼区结构需要 ₵${cost}。`, 'warn');
    return;
  }
  state.funds -= cost;
  wing.damaged = false;
  sound.playStamp();
  pushTicker(`[翼区抢修] ${code} 翼区结构已修复，屏蔽与加成恢复运转！`, 'good');
  refreshAllManagementUI();
}

function activateWingLockdown(code) {
  const wing = state.wings[code];
  if (!wing || wing.lockdownLeft > 0) return;
  const cost = SCP_ECONOMY.lockdownCost;
  if (state.funds < cost) {
    pushTicker(`预算不足：启动 ${code} 紧急封锁闸需要 ₵${cost}。`, 'warn');
    return;
  }
  state.funds -= cost;
  wing.lockdownLeft = SCP_ECONOMY.lockdownDurationSec;
  sound.playStamp();
  pushTicker(`[紧急封锁闸] ${code} 翼区重型防爆闸已落下（${SCP_ECONOMY.lockdownDurationSec}s），阻断跨翼连锁突破！`, 'good');
  refreshAllManagementUI();
}

function repairEquipmentCard(cardId) {
  const card = state.cards.find((c) => c.id === cardId);
  if (!card || !card.damaged) return;
  const cost = SCP_ECONOMY.repairEquipmentCost;
  if (state.funds < cost) {
    pushTicker(`预算不足：抢修【${card.name}】需要 ₵${cost}。`, 'warn');
    return;
  }
  state.funds -= cost;
  card.damaged = false;
  sound.playStamp();
  pushTicker(`[设备抢修] 【${card.name}】已恢复上线，圆规收容力场重新展开！`, 'good');
  refreshAllManagementUI();
}

function renderWingControls() {
  const techMods = getCurrentTechMods();
  ['B1', 'B2'].forEach((code) => {
    const wing = state.wings[code];
    const secEl = $(`sector${code}`);
    const tagEl = $(`${code.toLowerCase()}LvTag`);
    const mount = $(`wingControls${code}`);
    if (!wing || !mount) return;
    if (tagEl) tagEl.textContent = wing.damaged ? '受损' : `Lv.${wing.level}`;
    secEl?.classList.toggle('sector-damaged', Boolean(wing.damaged));
    secEl?.classList.toggle('sector-lockdown', wing.lockdownLeft > 0);

    const upgDef = SCP_ECONOMY.wingUpgrades[code]?.[wing.level];
    const lockHtml = wing.lockdownLeft > 0
      ? `<button class="wing-btn lockdown-on" disabled>封锁中 ${Math.ceil(wing.lockdownLeft)}s</button>`
      : `<button class="wing-btn" data-wact="lockdown" ${state.funds >= SCP_ECONOMY.lockdownCost ? '' : 'disabled'} title="阻断跨翼区连锁突破 15s">封锁闸 ₵${SCP_ECONOMY.lockdownCost}</button>`;

    let mainBtn = '';
    if (wing.damaged) {
      mainBtn = `<button class="wing-btn danger" data-wact="repair" ${state.funds >= SCP_ECONOMY.repairWingCost ? '' : 'disabled'}>抢修翼区 ₵${SCP_ECONOMY.repairWingCost}</button>`;
    } else if (upgDef?.upgradeCost) {
      const canUpg = techMods.canUpgradeWings && state.funds >= upgDef.upgradeCost;
      mainBtn = `<button class="wing-btn" data-wact="upgrade" ${canUpg ? '' : 'disabled'} title="${techMods.canUpgradeWings ? '强化本翼区收容性能' : '需先研发科技 F1 翼区工程强化'}">${techMods.canUpgradeWings ? `升Lv${wing.level + 1} ₵${upgDef.upgradeCost}` : '需科技 F1'}</button>`;
    } else {
      mainBtn = `<span class="bp-sector-buff">MAX</span>`;
    }

    mount.innerHTML = `${mainBtn}${lockHtml}`;
    mount.querySelector('[data-wact="repair"]')?.addEventListener('click', (e) => { e.stopPropagation(); repairWing(code); });
    mount.querySelector('[data-wact="upgrade"]')?.addEventListener('click', (e) => { e.stopPropagation(); upgradeWing(code); });
    mount.querySelector('[data-wact="lockdown"]')?.addEventListener('click', (e) => { e.stopPropagation(); activateWingLockdown(code); });
  });
}

/* --- 13-Node Tech Tree Modal --- */
function openTechModal() {
  sound.playClick();
  renderTechModal();
  $('techModal')?.classList.add('open');
}

function renderTechModal() {
  const resBar = $('techResourcesBar');
  const grid = $('techBranchesGrid');
  const capMount = $('techCapstoneMount');
  if (!resBar || !grid || !capMount) return;

  const clearance = getCurrentClearance();
  resBar.innerHTML = `
    <span class="tech-res-pill" style="color:var(--gold);">站点预算 ₵${state.funds}</span>
    <span class="tech-res-pill">O5 评级 Lv.${clearance}/5</span>
    <span class="tech-res-pill" style="color:#2b5db2;">现实洞察 ${state.insights.reality}</span>
    <span class="tech-res-pill" style="color:#8a3fc0;">模因洞察 ${state.insights.memetic}</span>
    <span class="tech-res-pill" style="color:#1b7a75;">逆模因洞察 ${state.insights.antimeme}</span>
    <span class="tech-res-pill" style="color:#b5322e;">实体洞察 ${state.insights.entity}</span>
  `;

  grid.innerHTML = '';
  TECH_BRANCHES.forEach((branch) => {
    const col = document.createElement('div');
    col.className = 'tech-branch-col';
    const nodes = TECH_NODES.filter((n) => n.branch === branch.id);
    col.innerHTML = `
      <div class="tech-branch-head" style="color:${branch.accent};">
        <span>${branch.name}</span>
        <span style="font-size:10px;opacity:0.78;">${branch.insightLabel}</span>
      </div>
    `;
    nodes.forEach((node) => {
      const unlocked = state.unlockedTechs.has(node.id);
      const chk = canUnlockTech(node.id, {
        funds: state.funds,
        insights: state.insights,
        unlockedTechs: state.unlockedTechs,
        clearance,
      });
      const card = document.createElement('div');
      card.className = `tech-node-card ${unlocked ? 'is-unlocked' : chk.ok ? 'is-ready' : 'is-locked'}`;
      card.innerHTML = `
        <div class="tech-node-meta">
          <span class="tech-node-code">${node.id}</span>
          <span class="tech-node-cost">₵${node.costFunds} · 洞察${node.insightCost}</span>
        </div>
        <div class="tech-node-title">${node.name}</div>
        <div class="tech-node-desc">${node.summary}</div>
        <button class="tech-node-btn ${unlocked ? 'done' : chk.ok ? 'ready' : ''}" ${unlocked || !chk.ok ? 'disabled' : ''}>
          ${unlocked ? '已研发激活' : chk.ok ? '立即研发' : chk.reason}
        </button>
      `;
      if (!unlocked && chk.ok) {
        card.querySelector('button').addEventListener('click', () => unlockTechNode(node.id));
      }
      col.appendChild(card);
    });
    grid.appendChild(col);
  });

  const cap = getTechNode('Z0');
  const capUnlocked = state.unlockedTechs.has('Z0');
  const capChk = canUnlockTech('Z0', {
    funds: state.funds,
    insights: state.insights,
    unlockedTechs: state.unlockedTechs,
    clearance,
  });
  capMount.innerHTML = `
    <div class="tech-capstone-card">
      <div style="flex:1;min-width:240px;">
        <div style="font-family:var(--mono);font-size:10px;color:var(--gold-light);font-weight:800;letter-spacing:0.1em;">CAPSTONE PROTOCOL · 主线终极合流节点</div>
        <div style="font-size:16px;font-weight:900;margin-top:2px;">${cap.name}</div>
        <div style="font-size:11.5px;color:rgba(248,242,228,0.82);margin-top:3px;">${cap.summary}（需四线均达 T2 + O5 Lv.5 + 洞察 8 + ₵${cap.costFunds}）</div>
      </div>
      <button class="btn ${capChk.ok ? 'btn-gold' : ''}" id="btnUnlockCapstone" ${capUnlocked || !capChk.ok ? 'disabled' : ''}>
        ${capUnlocked ? '已激活零号归档' : capChk.ok ? '启动零号归档协议!' : capChk.reason}
      </button>
    </div>
  `;
  if (!capUnlocked && capChk.ok) {
    $('btnUnlockCapstone')?.addEventListener('click', () => unlockTechNode('Z0'));
  }
}

function unlockTechNode(nodeId) {
  const node = getTechNode(nodeId);
  const clearance = getCurrentClearance();
  const chk = canUnlockTech(nodeId, {
    funds: state.funds,
    insights: state.insights,
    unlockedTechs: state.unlockedTechs,
    clearance,
  });
  if (!node || !chk.ok) return;

  state.funds -= node.costFunds;
  state.unlockedTechs.add(node.id);
  sound.playReveal(node.id === 'Z0' ? 'ALEPH' : 'HE');
  pushTicker(`[科技研发完成] 已点亮【${node.id} · ${node.name}】！${node.summary}`, 'good');
  refreshAllManagementUI();
  renderTechModal();

  if (node.id === 'Z0' && !state.victoryShown) {
    state.victoryShown = true;
    setSpeed(0);
    $('techModal')?.classList.remove('open');
    $('victoryStats').innerHTML = `
      <div class="codex-stat-box"><small>通关周期</small><strong>${state.cycle}</strong></div>
      <div class="codex-stat-box"><small>镇压突破</small><strong>${state.breachesSuppressedThisRun}</strong></div>
      <div class="codex-stat-box"><small>已点亮科技</small><strong>${state.unlockedTechs.size}/${TECH_NODES.length}</strong></div>
    `;
    $('victoryModal')?.classList.add('open');
  }
}

/* --- B3 Rest Bay & Direct Procurement Panel --- */
function slotCardIntoRestBay(card) {
  if (!restBayCanAcceptCard(card)) return false;
  const unit = extractOneFromDesk(card);
  state.restBay.agentCard = unit;
  sound.playStamp();
  pushTicker(`[休养轮休] ${unit.name} 已进入心理休养室恢复理智。`, 'info');
  refreshAllManagementUI();
  return true;
}

function ejectFromRestBay() {
  const unit = state.restBay.agentCard;
  if (!unit) return;
  state.restBay.agentCard = null;
  spawnOrStackCard(unit, 696, 692);
  sound.playClick();
  refreshAllManagementUI();
}

function repairRestBay() {
  if (!state.restBay.damaged) return;
  const cost = SCP_ECONOMY.repairRestBayCost;
  if (state.funds < cost) {
    pushTicker(`预算不足：抢修心理休养室供电需要 ₵${cost}。`, 'warn');
    return;
  }
  state.funds -= cost;
  state.restBay.damaged = false;
  sound.playStamp();
  pushTicker('[设施抢修] 心理休养室供电已恢复！', 'good');
  refreshAllManagementUI();
}

function buyProcurementItem(itemId) {
  const item = SCP_ECONOMY.procurementCatalog.find((x) => x.id === itemId);
  if (!item) return;
  if (item.reqTech && !state.unlockedTechs.has(item.reqTech)) {
    pushTicker(`【${item.label}】需先在科技树研发前置科技「${item.reqTech}」！`, 'info');
    openTechModal();
    return;
  }
  if (state.funds < item.cost) {
    pushTicker(`站点预算不足：采购【${item.label}】需要 ₵${item.cost}。`, 'warn');
    return;
  }
  state.funds -= item.cost;
  let created = null;
  if (item.id === 'dclass') created = spawnOrStackCard(makeDClassSpec(2), 842, 692);
  else if (item.id === 'agent') created = spawnOrStackCard(makeAgentSpec(), 710, 692);
  else if (item.id === 'mtf') created = spawnOrStackCard(makeMtfSpec(), 750, 692);
  else if (item.kind === 'protocol') {
    const proto = PROTOCOLS.find((p) => p.id === item.protoId) || PROTOCOLS[0];
    created = spawnOrStackCard(makeProtocolSpec(proto), 988, 692);
  }
  sound.playStamp();
  pushTicker(`[明码采购] 花费 ₵${item.cost}，【${item.label}】已送达 B3 整备区！`, 'good');
  refreshAllManagementUI();
  if (created?.id) {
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
  const breach = state.breaches.find((b) => b.verbId === breachVerb.id);
  if (breach && breach.domain === 'antimeme' && !breach.revealed) {
    const mn = state.cards.find((c) => c.protoId === 'mnestics');
    if (mn) {
      triggerMnesticPulse(mn);
      return;
    }
    pushTicker('[隐身突破拦截] 逆模因本体处于认知盲区！请先采购或触发【W级记忆强化剂】显影后再镇压！', 'warn');
    return;
  }

  const slot = breachVerb.slots[0];
  if (!slot || slot.card) return;
  const rankCard = (c) => {
    if (!c) return -1;
    if (c.tier === 'WAW' && c.kind === 'personnel') return 5;
    if (c.kind === 'personnel' && c.equippedEgo) return 4;
    if (c.kind === 'personnel' && c.aspects.includes('suppression')) return 3;
    if (c.protoId === 'amnestics') return 2;
    if (c.kind === 'personnel') return 1;
    return -1;
  };
  const candidates = state.cards.filter((c) => cardMatchesSlot(c, slot)).sort((a, b) => rankCard(b) - rankCard(a));
  if (candidates.length > 0) {
    slotCardIntoVerb(candidates[0], breachVerb, slot);
    renderVerbs();
    renderCards();
    renderB3SupportBay();
    return;
  }
  pushTicker('当前桌面没有可用镇压人员或记忆删除剂！请立刻在 B3 采购栏紧急征召！', 'warn');
}

function renderB3SupportBay() {
  const bay = $('b3SupportBay');
  if (!bay) return;
  const dragCard = state.dragging ? state.cards.find((c) => c.id === state.dragging.cardId) : null;
  const restAccepts = Boolean(dragCard && restBayCanAcceptCard(dragCard));
  const techMods = getCurrentTechMods();
  const hasBreach = state.breaches.length > 0 || state.verbs.some((v) => v.kind === 'breach');

  let restSlotHtml = '';
  if (state.restBay.damaged) {
    restSlotHtml = `
      <div class="b3-rest-slot" style="border-color:var(--stamp-red);background:rgba(181,50,46,0.08);">
        <div style="font-size:10px;font-weight:800;color:var(--stamp-red);">断电受损 · 暂停回SAN</div>
        <button class="b3-hire-btn breach-dispatch" id="btnRepairRest" ${state.funds >= SCP_ECONOMY.repairRestBayCost ? '' : 'disabled'}>抢修供电 ₵${SCP_ECONOMY.repairRestBayCost}</button>
      </div>
    `;
  } else if (state.restBay.agentCard) {
    const ag = state.restBay.agentCard;
    ensureCardSan(ag);
    const pct = Math.max(0, Math.min(100, (ag.san / ag.maxSan) * 100));
    const full = ag.san >= ag.maxSan - 0.5;
    restSlotHtml = `
      <div class="b3-rest-slot filled" id="b3RestSlot">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:4px;">
          <strong style="font-size:10px;color:var(--ink);">${ag.name}</strong>
          <span style="font-family:var(--mono);font-size:9px;font-weight:800;color:#215b46;" id="b3RestSanTxt">${Math.round(ag.san)}/${ag.maxSan}</span>
        </div>
        <div class="san-bar-track"><i class="san-bar-fill" id="b3RestSanFill" style="width:${pct.toFixed(0)}%"></i></div>
        <button class="b3-hire-btn" id="btnEjectRest" style="justify-content:center;margin-top:2px;">${full ? '理智已满 · 归队' : '撤出归队'}</button>
      </div>
    `;
  } else {
    restSlotHtml = `
      <div class="b3-rest-slot" id="b3RestSlot" title="拖入低SAN特工自动恢复，或点击送入最疲惫特工">
        <div style="font-size:10px;font-weight:800;color:#215b46;">+ 拖入低SAN特工</div>
        <div style="font-size:9px;color:var(--muted);">+${techMods.restRatePerSec} SAN/秒</div>
      </div>
    `;
  }

  const procBtns = SCP_ECONOMY.procurementCatalog
    .map((item) => {
      const unlocked = !item.reqTech || state.unlockedTechs.has(item.reqTech);
      const canBuy = unlocked && state.funds >= item.cost;
      const upkeepTag = unlocked && item.upkeepDelta ? `<span class="b3-proc-upkeep">+₵${item.upkeepDelta}/期</span>` : '';
      return `
        <button class="b3-proc-btn ${unlocked ? '' : 'is-locked'}" data-buy="${item.id}" ${unlocked && !canBuy ? 'disabled' : ''} title="${item.desc}">
          <span>${item.label}</span>
          <span class="b3-proc-meta">${upkeepTag}<span>${unlocked ? `₵${item.cost}` : `锁 ${item.reqTech}`}</span></span>
        </button>
      `;
    })
    .join('');

  bay.innerHTML = `
    <div class="b3-facility-card ${restAccepts ? 'room-accept' : ''}" id="b3RestBayCard">
      <div class="b3-fac-title">
        <span>心理休养室</span>
        <span class="room-lv-tag">${state.unlockedTechs.has('F2') ? 'Lv.2' : 'Lv.1'}</span>
      </div>
      ${restSlotHtml}
    </div>
    <div class="b3-facility-card" id="b3ProcCard">
      <div class="b3-fac-title">
        <span>站点明码采购栏</span>
        <span style="color:var(--gold);">预算 ₵${state.funds}</span>
      </div>
      <div class="b3-proc-grid">
        ${hasBreach ? `<button class="b3-proc-btn breach-span" id="btnQuickBreach">紧急出警镇压突破!（当前 ${state.breaches.length} 处失控）</button>` : ''}
        ${procBtns}
      </div>
    </div>
  `;

  $('btnRepairRest')?.addEventListener('click', (e) => { e.stopPropagation(); repairRestBay(); });
  $('btnEjectRest')?.addEventListener('click', (e) => { e.stopPropagation(); ejectFromRestBay(); });
  if (!state.restBay.agentCard && !state.restBay.damaged) {
    $('b3RestSlot')?.addEventListener('click', (e) => {
      e.stopPropagation();
      const tired = state.cards
        .filter((c) => restBayCanAcceptCard(c))
        .sort((a, b) => (a.san ?? 100) - (b.san ?? 100))[0];
      if (tired) slotCardIntoRestBay(tired);
      else pushTicker('桌面暂无待命人员可送入休养室。', 'info');
    });
  }
  $('btnQuickBreach')?.addEventListener('click', (e) => { e.stopPropagation(); dispatchBreachResponse(); });
  bay.querySelectorAll('[data-buy]').forEach((btn) => {
    btn.addEventListener('click', (e) => { e.stopPropagation(); buyProcurementItem(btn.dataset.buy); });
  });
}

/* --- Direct Card-on-Card Fieldwork, Amnestics & E.G.O Equipping --- */
function canStartFieldwork(anomCard, agentCard) {
  if (!anomCard || !agentCard) return false;
  if (anomCard.kind !== 'anomaly' || !anomCard.anomalyData || anomCard.anomalyData.breached) return false;
  if (isCardCloakedAntimeme(anomCard)) return false;
  if (agentCard.kind !== 'personnel') return false;
  if (state.fieldworks.some((f) => f.anomalyId === anomCard.id)) return false;
  return true;
}

function startFieldwork(anomCard, agentCard) {
  if (!canStartFieldwork(anomCard, agentCard)) return false;
  const worker = extractOneFromDesk(agentCard);
  ensureCardSan(worker);
  const sec = getCardSector(anomCard);
  const wing = sec && state.wings[sec.code] ? state.wings[sec.code] : null;
  const b1Speed = wing && wing.code === 'B1' && !wing.damaged
    ? (SCP_ECONOMY.wingUpgrades.B1[wing.level]?.fieldworkSpeedMult || 1.2)
    : 1.0;
  const egoSpeed = worker.equippedEgo ? 1.5 : 1.0;
  const duration = Math.max(2.4, SCP_ECONOMY.fieldworkDurationSec / (b1Speed * egoSpeed));

  touchAntimemeCard(anomCard);
  state.fieldworks.push({
    id: uid('fw'),
    anomalyId: anomCard.id,
    agentCard: worker,
    elapsed: 0,
    duration,
  });
  sound.playStamp();
  pushTicker(`[现场巡检] ${worker.name} 已进入 ${anomCard.name} 开展观测与稳态维护（${duration.toFixed(1)}s）！`, 'info');
  refreshAllManagementUI();
  return true;
}

function completeFieldwork(fw) {
  const anomCard = state.cards.find((c) => c.id === fw.anomalyId);
  const worker = fw.agentCard;
  ensureCardSan(worker);
  if (!anomCard || !anomCard.anomalyData) {
    spawnOrStackCard(worker, 696, 692);
    return;
  }

  const ad = anomCard.anomalyData;
  const domain = getAnomalyDomain(ad);
  const domLabel = DOMAIN_META[domain]?.short || '异常';
  const techMods = getCurrentTechMods();
  const sec = getCardSector(anomCard);
  const wing = sec && state.wings[sec.code] ? state.wings[sec.code] : null;
  const b2SanMult = wing && wing.code === 'B2' && !wing.damaged
    ? (SCP_ECONOMY.wingUpgrades.B2[wing.level]?.sanMult || 0.85)
    : 1.0;
  const sraSanMult = state.spatial.humeShielded?.has(anomCard.id) ? 0.72 : 1.0;
  const egoSanMult = worker.equippedEgo ? 0.5 : 1.0;

  // 1. Restore stability +1
  if (!ad.breached && ad.stability < ad.maxStability) {
    ad.stability = Math.min(ad.maxStability, ad.stability + 1);
  }

  // 2. Decrypt [REDACTED] rule -> Research Grant ₵ + Domain Insight +1!
  const hidden = ad.rules.find((r) => !r.revealed);
  let grant = 0;
  if (hidden) {
    hidden.revealed = true;
    ad.observation = Math.min(3, ad.observation + 1);
    grant = SCP_ECONOMY.tierDecryptGrant[ad.tier] || 60;
    state.funds += grant;
    addDomainInsight(domain, 1);
    sound.playReveal(ad.tier);
    spawnCardFloatPop(anomCard.id, `+₵${grant} · ${domLabel}洞察+1`);
    pushTicker(
      `[解密拨款] ${worker.name} 揭开 ${anomCard.name} 1 条黑条（${ad.observation}/3），研究部批复 +₵${grant} 与【${domLabel}洞察 +1】！`,
      'good',
    );
  } else {
    grant = SCP_ECONOMY.tierMaintGrant[ad.tier] || 24;
    state.funds += grant;
    if (Math.random() < 0.35) addDomainInsight(domain, 1);
    sound.playClick();
    spawnCardFloatPop(anomCard.id, `稳度+1 · +₵${grant}`);
    pushTicker(`[巡检完成] ${worker.name} 稳固了 ${anomCard.name}，获维护津贴 +₵${grant}。`, 'good');
  }

  // 3. SAN Drain & Panic Consequence
  const rawDrain = SCP_ECONOMY.tierFieldSanDrain[ad.tier] || 14;
  const finalDrain = Math.max(3, Math.round(rawDrain * techMods.sanDrainMult * b2SanMult * sraSanMult * egoSanMult));
  worker.san = Math.max(0, worker.san - finalDrain);

  if (worker.san <= 0) {
    spawnOrStackCard(worker, 696, 692, 'B3');
    sound.playAlarm();
    spawnCardFloatPop(anomCard.id, `${worker.name} 崩溃! 稳-2`, true);
    pushTicker(`[理智崩溃] ${worker.name} 巡检 ${anomCard.name} 时 SAN 归零逃回 B3！引发剧烈震荡（稳度 -2）！`, 'warn');
    adjustAnomalyStability(anomCard, -2, '特工巡检理智崩溃');
  } else {
    spawnOrStackCard(worker, 696, 692, 'B3');
  }
}

function applyAmnesticsToCard(amnCard, targetCard) {
  if (!amnCard || amnCard.protoId !== 'amnestics' || !targetCard) return false;
  if (targetCard.kind === 'anomaly' && targetCard.anomalyData && !targetCard.anomalyData.breached) {
    extractOneFromDesk(amnCard);
    const ad = targetCard.anomalyData;
    ad.stability = Math.min(ad.maxStability, ad.stability + 1);
    recordDiscovery('work_safe_amnestics', '记忆删除剂紧急稳控异常');
    sound.playUnlock();
    spawnCardFloatPop(targetCard.id, '稳度 +1');
    pushTicker(`[记忆清洗] 对 ${targetCard.name} 注入 A级记忆删除剂，稳定度立刻恢复至 ${ad.stability}/${ad.maxStability}！`, 'good');
    refreshAllManagementUI();
    return true;
  }
  if (targetCard.kind === 'personnel') {
    extractOneFromDesk(amnCard);
    ensureCardSan(targetCard);
    targetCard.san = targetCard.maxSan;
    sound.playUnlock();
    spawnCardFloatPop(targetCard.id, 'SAN 100%');
    pushTicker(`[创伤清洗] ${targetCard.name} 服用 A级记忆删除剂，理智瞬间回满！`, 'good');
    refreshAllManagementUI();
    return true;
  }
  return false;
}

function equipEgoToAgent(egoCard, agentCard) {
  if (!egoCard || egoCard.kind !== 'ego' || !agentCard || agentCard.kind !== 'personnel') return false;
  const techMods = getCurrentTechMods();
  if (!techMods.canEquipEgo) {
    pushTicker('请先在【科技树】点亮「C2 · 异常逆向 E.G.O 穿戴」才能将 E.G.O 装备给特工！', 'info');
    openTechModal();
    return false;
  }
  extractOneFromDesk(egoCard);
  agentCard.equippedEgo = egoCard.name.replace(/^E\.G\.O\s*·\s*/, '');
  if (!agentCard.aspects.includes('ego')) agentCard.aspects.push('ego');
  if (!agentCard.aspects.includes('suppression')) agentCard.aspects.push('suppression');
  recordDiscovery('work_with_ego', '特工穿戴逆向 E.G.O 武装');
  sound.playReveal('WAW');
  spawnCardFloatPop(agentCard.id, `已武装 ${agentCard.equippedEgo}`);
  pushTicker(`[E.G.O 武装] ${agentCard.name} 穿戴了【${agentCard.equippedEgo}】！巡检 +50%、SAN 损耗减半、无惧高危镇压！`, 'good');
  refreshAllManagementUI();
  return true;
}

function revealAntimemeWithMnestics(mnCard, anomCard) {
  if (!mnCard || mnCard.protoId !== 'mnestics' || !anomCard) return false;
  const breach = state.breaches.find((b) => b.anomalyId === anomCard.id && b.domain === 'antimeme' && !b.revealed);
  if (breach) {
    extractOneFromDesk(mnCard);
    breach.revealed = true;
    recordDiscovery('work_mnestics_antimeme', 'W级记忆强化剂锁定逆模因');
    sound.playMnesticPulse();
    spawnCardFloatPop(anomCard.id, '本体已显影!');
    pushTicker(`[逆模因锁定] W级记忆强化剂照出了 ${anomCard.name} 的真实位置，立刻派兵镇压！`, 'good');
    refreshAllManagementUI();
    return true;
  }
  if (anomCard.anomalyData?.metaTrait === 'antimeme') {
    extractOneFromDesk(mnCard);
    touchAntimemeCard(anomCard);
    const lockCycles = ANTIMEME_CONFIG.mnesticPulseLockCycles * (getCurrentTechMods().mnesticLockMult || 1);
    anomCard.antimemeState.mnesticLockCycles = lockCycles;
    recordDiscovery('work_mnestics_antimeme', 'W级记忆强化剂锁定逆模因');
    sound.playMnesticPulse();
    spawnCardFloatPop(anomCard.id, `显影锁定 ${lockCycles}期`);
    refreshAllManagementUI();
    return true;
  }
  return false;
}

function stepFieldworkAndFacilities(simDt) {
  const techMods = getCurrentTechMods();
  let needsRefresh = false;

  // 1. Wing emergency lockdown timers
  ['B1', 'B2'].forEach((code) => {
    const w = state.wings[code];
    if (w && w.lockdownLeft > 0) {
      w.lockdownLeft = Math.max(0, w.lockdownLeft - simDt);
      if (w.lockdownLeft === 0) {
        pushTicker(`[封锁解除] ${code} 翼区紧急防爆闸已自动升起。`, 'info');
        needsRefresh = true;
      } else {
        const btn = document.querySelector(`#wingControls${code} .lockdown-on`);
        if (btn) btn.textContent = `封锁中 ${Math.ceil(w.lockdownLeft)}s`;
      }
    }
  });

  // 2. Rest Bay SAN recovery
  if (state.restBay.agentCard && !state.restBay.damaged) {
    const ag = state.restBay.agentCard;
    ensureCardSan(ag);
    if (ag.san < ag.maxSan) {
      ag.san = Math.min(ag.maxSan, ag.san + techMods.restRatePerSec * simDt);
      const fill = $('b3RestSanFill');
      const txt = $('b3RestSanTxt');
      if (fill) fill.style.width = `${((ag.san / ag.maxSan) * 100).toFixed(0)}%`;
      if (txt) txt.textContent = `${Math.round(ag.san)}/${ag.maxSan}`;
      if (ag.san >= ag.maxSan) {
        sound.playUnlock();
        pushTicker(`[休养完毕] ${ag.name} 理智已完全恢复！`, 'good');
        needsRefresh = true;
      }
    }
  }

  // 3. On-Card Fieldwork Inspections
  for (let i = state.fieldworks.length - 1; i >= 0; i--) {
    const fw = state.fieldworks[i];
    fw.elapsed += simDt;
    const fill = document.querySelector(`[data-fw-fill="${fw.anomalyId}"]`);
    const remEl = document.querySelector(`[data-fw-rem="${fw.anomalyId}"]`);
    if (fill) fill.style.width = `${Math.min(100, (fw.elapsed / fw.duration) * 100).toFixed(1)}%`;
    if (remEl) remEl.textContent = `${Math.max(0, fw.duration - fw.elapsed).toFixed(1)}s`;
    if (fw.elapsed >= fw.duration) {
      state.fieldworks.splice(i, 1);
      completeFieldwork(fw);
      needsRefresh = true;
    }
  }

  // 4. Multi-Stage Breach Cascade Pulses
  stepBreachCascades(simDt);

  if (needsRefresh) refreshAllManagementUI();
}

function refreshAllManagementUI() {
  updateEconomyHUD();
  renderWingControls();
  renderB3SupportBay();
  renderPackShelf();
  renderVerbs();
  renderCards();
  scheduleRunSave();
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
    const isEquipDamaged = card.kind === 'protocol' && Boolean(card.damaged);

    el.className = [
      'desk-card',
      card.count > 1 ? 'has-stack' : '',
      state.selectedCardId === card.id ? 'is-selected' : '',
      isMatch ? 'slot-match-glow' : '',
      isAntimeme ? 'is-antimeme' : '',
      isBreached ? 'is-breached' : '',
      isLowStability ? 'is-low-stability' : '',
      isEquipDamaged ? 'is-equip-damaged' : '',
    ].filter(Boolean).join(' ');

    el.dataset.cardId = card.id;
    el.dataset.tier = card.tier || 'ZAYIN';
    el.style.left = `${card.x}px`;
    el.style.top = `${card.y}px`;
    if (card.z) el.style.zIndex = String(card.z);

    let artHtml = '';
    let overlayHtml = '';
    if (card.kind === 'anomaly') {
      const a = card.anomalyData;
      const w = WEATHERS[a.breached ? 'embers' : a.weather] || WEATHERS.clear;
      const sec = getCardSector(card);
      const wing = sec && state.wings[sec.code] ? state.wings[sec.code] : null;
      const cloaked = isCardCloakedAntimeme(card);
      const stipend = computeAnomalyCycleStipend(card, {
        wing,
        auroraBoosted: state.spatial.auroraBoosted?.has(card.id),
        cloaked,
      });
      const activeBreach = state.breaches.find((b) => b.anomalyId === card.id);
      const activeFw = state.fieldworks.find((f) => f.anomalyId === card.id);
      const breachBadge = activeBreach
        ? `<span class="dc-breach-stage">${activeBreach.domain === 'antimeme' && !activeBreach.revealed ? '隐身突破·需W级显影' : `阶段 ${activeBreach.stage} · 突破中`}</span>`
        : '';
      if (activeFw) {
        const fwPct = Math.min(100, (activeFw.elapsed / activeFw.duration) * 100);
        const fwRem = Math.max(0, activeFw.duration - activeFw.elapsed).toFixed(1);
        overlayHtml = `
          <div class="dc-fieldwork-overlay">
            <div class="dc-fw-head"><span>${activeFw.agentCard.name} 巡检中</span><span data-fw-rem="${card.id}">${fwRem}s</span></div>
            <div class="dc-fw-track"><div class="dc-fw-fill" data-fw-fill="${card.id}" style="width:${fwPct.toFixed(1)}%"></div></div>
          </div>
        `;
      }
      artHtml = `
        <div class="dc-art">
          <canvas width="96" height="52"></canvas>
          <span class="dc-stipend-pill ${stipend <= 0 ? 'frozen' : ''}">${stipend > 0 ? `+₵${stipend}/期` : '停发津贴'}</span>
          <span class="dc-art-badge">${sigil(w.icon)} ${a.breached ? '突破' : w.short}</span>
          <span class="dc-stab-pill ${a.stability <= 1 ? 'low' : ''}">稳 ${a.stability}/${a.maxStability}</span>
          ${breachBadge}
        </div>
      `;
    } else {
      artHtml = `
        <div class="dc-art">
          <canvas class="iconic-pixel-canvas" width="72" height="38"></canvas>
          <span class="dc-art-badge">${sigil(card.sigil || card.kind)}</span>
        </div>
      `;
      if (isEquipDamaged) {
        overlayHtml = `
          <div class="dc-damaged-overlay">
            <span class="dc-damaged-tag">设备离线损毁</span>
            <button class="dc-repair-btn" data-repair-card="${card.id}">抢修 ₵${SCP_ECONOMY.repairEquipmentCost}</button>
          </div>
        `;
      }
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
      const egoTag = card.equippedEgo ? `<span class="dc-ego-badge">${sigil('ego')} ${card.equippedEgo}</span>` : '';
      sanHtml = `<div class="dc-san-strip ${sCls}"><span>SAN ${Math.round(card.san)}/${card.maxSan}</span>${egoTag}</div>`;
    } else if (card.decayMax) {
      barPct = (card.decayLeft / card.decayMax) * 100;
      decaying = true;
    }

    const lvlBadge = card.kind === 'anomaly' && (card.level || 1) > 1
      ? `<span class="stack-count-badge">Lv.${card.level}</span>`
      : (card.count > 1 ? `<span class="stack-count-badge">×${card.count}</span>` : '');

    el.innerHTML = `
      ${lvlBadge}
      ${overlayHtml}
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

    el.querySelector('[data-repair-card]')?.addEventListener('click', (e) => {
      e.stopPropagation();
      repairEquipmentCard(card.id);
    });
    el.querySelector('[data-repair-card]')?.addEventListener('pointerdown', (e) => e.stopPropagation());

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

  // Highlight valid Card-on-Card drop targets (Fieldwork / Amnestics / E.G.O / Mnestics)
  document.querySelectorAll('.desk-card').forEach((tEl) => {
    const tid = tEl.dataset.cardId;
    if (tid === card.id) return;
    const target = state.cards.find((x) => x.id === tid);
    const hit = target && Math.abs(target.x - card.x) < 92 && Math.abs(target.y - card.y) < 118;
    const valid = Boolean(
      hit &&
      (canStartFieldwork(target, card) ||
        (card.protoId === 'amnestics' && ((target.kind === 'anomaly' && !target.anomalyData?.breached) || target.kind === 'personnel')) ||
        (card.kind === 'ego' && target.kind === 'personnel') ||
        (card.protoId === 'mnestics' && target.kind === 'anomaly' && (target.anomalyData?.metaTrait === 'antimeme' || state.breaches.some((b) => b.anomalyId === target.id && !b.revealed)))),
    );
    tEl.classList.toggle('drop-target-glow', valid);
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
  document.querySelectorAll('.desk-card.drop-target-glow').forEach((el) => el.classList.remove('drop-target-glow'));

  const card = state.cards.find((c) => c.id === d.cardId);
  const wasMoved = d.moved;
  state.dragging = null;

  if (!card) {
    renderVerbs();
    renderB3SupportBay();
    return;
  }
  if (!wasMoved) {
    handleCardClick(card);
    renderVerbs();
    renderB3SupportBay();
    return;
  }

  // 0.1 Check if Personnel card was dropped into B3 Rest Bay!
  const restEl = $('b3RestBayCard');
  if (restEl && restBayCanAcceptCard(card)) {
    const r = restEl.getBoundingClientRect();
    if (e.clientX >= r.left - 6 && e.clientX <= r.right + 6 && e.clientY >= r.top - 6 && e.clientY <= r.bottom + 6) {
      slotCardIntoRestBay(card);
      return;
    }
  }

  // 0.2 Direct Card-on-Card Interactions (Fieldwork / Amnestics / E.G.O Equip / Mnestics Reveal)!
  const targetCard = state.cards.find(
    (other) => other.id !== card.id && Math.abs(other.x - card.x) < 92 && Math.abs(other.y - card.y) < 118,
  );
  if (targetCard) {
    if (canStartFieldwork(targetCard, card)) {
      startFieldwork(targetCard, card);
      return;
    }
    if (card.protoId === 'amnestics' && applyAmnesticsToCard(card, targetCard)) return;
    if (card.kind === 'ego' && targetCard.kind === 'personnel' && equipEgoToAgent(card, targetCard)) return;
    if (card.protoId === 'mnestics' && targetCard.kind === 'anomaly' && revealAntimemeWithMnestics(card, targetCard)) return;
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
  renderWingControls();
  renderB3SupportBay();
  renderCards();
  scheduleRunSave();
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
    addFunds: (delta) => {
      state.funds = Math.max(0, state.funds + delta);
      updateEconomyHUD();
      renderB3SupportBay();
      renderWingControls();
      renderPackShelf();
    },
    addInsight: (domain, amount = 1) => addDomainInsight(domain, amount),
    spawnEnergy: (count) => {
      state.funds += count * 70;
      updateEconomyHUD();
    },
    spawnSingularity: () => {
      state.funds += 220;
      updateEconomyHUD();
    },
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
    triggerBreach: (targetCard = null, reason = '实验失控') => spawnBreachVerb(targetCard, reason),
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
      if (envoy?.kind === 'anomaly') {
        const gain = envoy.tier === 'ALEPH' ? 240 : envoy.tier === 'WAW' ? 185 : 135;
        state.funds += gain;
        pushTicker(`[异常转交] 已将 ${envoy.name} 转交总部换取站点预算 +₵${gain}！`, 'good');
      } else {
        if (envoy && envoy.kind === 'personnel') {
          spawnOrStackCard(envoy, verb.x + 120, 692);
        }
        state.funds += 75;
        const proto = getRandomProtocol();
        spawnOrStackCard(makeProtocolSpec(proto), verb.x, 692);
        pushTicker(`[O5 / GoI 外交] 争取到专项补贴 +₵75 并带回【${proto.name}】。`, 'good');
      }
      refreshAllManagementUI();
    }
  }

  verb.slots.forEach((s) => (s.card = null));
  verb.status = 'idle';
  verb.elapsed = 0;
  refreshAllManagementUI();
}

/* =========================================================
   3-CHOOSE-1 BLIND-QUOTE MANDATORY CONTAINMENT RITUAL
   ========================================================= */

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
  if (state.pendingMandatoryChoice && !state.gameOver) {
    state.pendingMandatoryChoice = false;
    setTimeout(() => {
      if (!state.gameOver && !$('packModal')?.classList.contains('open')) {
        setSpeed(0);
        openThreeChoiceModal(false);
      }
    }, 120);
  }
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
    const bx = 696 + (i % 3) * 140;
    const by = 692;
    let c = null;
    if (ex.type === 'grant') {
      state.funds += ex.amount || 180;
    } else if (ex.type === 'protocol') c = spawnOrStackCard(makeProtocolSpec(ex.proto), bx, by);
    else if (ex.type === 'mtf') c = spawnOrStackCard(makeMtfSpec(), 700, 692);
    else if (ex.type === 'dclass') c = spawnOrStackCard(makeDClassSpec(ex.count || 2), 842, 692);
    else if (ex.type === 'clue') c = spawnOrStackCard(makeClueSpec('黑市禁忌密文', 'GoI 走私密文', 'WAW'), bx, by);
    else if (ex.type === 'fear') c = spawnOrStackCard(makeFearSpec(), 520, 502);
    if (c?.id) deployedIds.push(c.id);
  });

  sound.playStamp();
  eventBus.emit('packOpened', sess);
  pushTicker(`[启封落桌] ${sess.title} 内含档案已全部投放到方格纸桌面。`, 'good');
  closePackModal();
  refreshAllManagementUI();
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
   v0.7 PURE SCP CYCLE SETTLEMENT + DEEP MULTI-STAGE BREACH CASCADE ENGINE
   ========================================================= */
function adjustAnomalyStability(card, delta, reason = '') {
  if (!card || card.kind !== 'anomaly' || !card.anomalyData) return;
  const a = card.anomalyData;
  if (a.breached) return;

  // Tech F3: Automatic Warning Lock intercepts first drop to stability 1 per cycle per anomaly!
  const techMods = getCurrentTechMods();
  if (delta < 0 && a.stability + delta <= 1 && a.stability >= 1 && techMods.autoWarningLock && !state.warningLockedThisCycle.has(card.id)) {
    state.warningLockedThisCycle.add(card.id);
    a.stability = Math.max(1, a.stability);
    sound.playUnlock();
    spawnCardFloatPop(card.id, 'F3 预警锁拦截!');
    pushTicker(`[F3 自动化预警锁] 已紧急拦截 ${card.name} 的一次掉稳冲击（${reason || '收容波动'}）！`, 'good');
    renderCards();
    return;
  }

  const prev = a.stability;
  a.stability = Math.max(0, Math.min(a.maxStability, a.stability + delta));
  if (a.stability === prev) return;

  if (delta < 0 && a.stability === 1) {
    sound.playMemeticGlitch();
    spawnCardFloatPop(card.id, '稳度危急 1!', true);
    pushTicker(`[稳定预警] ${card.name} 稳定计数降至 1/${a.maxStability}（${reason || '收容波动'}），随时可能突破收容！`, 'warn');
  } else if (a.stability <= 0) {
    spawnBreachVerb(card, reason || '稳定度归零');
    return;
  }
  renderCards();
}

function resolveTimeCycle() {
  const techMods = getCurrentTechMods();
  const { stipend, upkeep } = computeExpectedCycleNet();
  const net = stipend - upkeep;

  state.cycle += 1;
  state.cycleElapsed = 0;
  state.warningLockedThisCycle.clear();
  if (state.cycle > state.meta.bestCycle) {
    state.meta.bestCycle = state.cycle;
    saveMeta();
  }

  // 1. O5 Safe Containment Stipend & Site Upkeep Settlement
  state.funds += net;
  let hadDeficit = false;
  if (state.funds < 0) {
    state.funds = 0;
    hadDeficit = true;
    state.consecutiveDeficits += 1;
  } else {
    state.consecutiveDeficits = 0;
  }

  updateArchiveHUD();
  updateCycleHudBar();
  eventBus.emit('cycleEnd', { cycle: state.cycle, stipend, upkeep, hadDeficit });

  // 2. Advance antimemetic forgetfulness across desk anomalies each cycle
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
    pushTicker('[逆模因隐身] 桌上某份档案已从监控中淡隐（停发津贴并偷吸休谟），需【W级记忆强化剂】显影！', 'warn');
  }

  // 3. Report Budget Settlement & Deficit Penalty (with Game Over check on repeated collapse)
  if (!hadDeficit) {
    sound.playStamp();
    pushTicker(
      `[周期 ${String(state.cycle).padStart(2, '0')} 结算] O5 收容津贴 +₵${stipend}，扣除维护费 -₵${upkeep}（净 ${net >= 0 ? `+₵${net}` : `-₵${Math.abs(net)}`}），调拨架已补货。`,
      net >= 0 ? 'good' : 'info',
    );
  } else {
    state.hume = Math.max(0.05, state.hume - 0.14);
    updateHumeHUD();
    sound.playAlarm();
    pushTicker(
      `[预算赤字预警 ${state.consecutiveDeficits}/2] 维护费超支导致安保降级！休谟 -0.14 并触发收容压迫！`,
      'warn',
    );
    if (state.consecutiveDeficits >= 2 && state.breaches.length > 0) {
      triggerGameOver('terminated');
      return;
    }
    const target =
      state.cards.find((c) => c.kind === 'anomaly' && !c.anomalyData?.breached && (c.tier === 'WAW' || c.tier === 'ALEPH')) ||
      state.cards.find((c) => c.kind === 'anomaly' && !c.anomalyData?.breached);
    if (target) adjustAnomalyStability(target, -1, '预算赤字安保降级');
  }

  // 4. Tech R3: Local Reality Anchor auto-heals SRA-shielded anomalies
  if (techMods.sraAutoHeal && !state.gameOver) {
    state.cards.forEach((c) => {
      if (c.kind === 'anomaly' && !c.anomalyData?.breached && state.spatial.humeShielded?.has(c.id)) {
        if (c.anomalyData.stability < c.anomalyData.maxStability && Math.random() < 0.65) {
          c.anomalyData.stability += 1;
          spawnCardFloatPop(c.id, 'R3 回稳+1');
        }
      }
    });
  }

  // 5. Periodic Containment Pressure (mitigated by SRA, Faraday M3, and B2 wing upgrades!)
  if (!state.gameOver && state.cycle >= 2) {
    const candidates = state.cards.filter((c) => c.kind === 'anomaly' && !c.anomalyData?.breached);
    candidates.forEach((c) => {
      if (state.gameOver) return;
      const ad = c.anomalyData;
      const domain = getAnomalyDomain(ad);
      if (domain === 'memetic' && techMods.faradayImmuneMemetic && state.spatial.faradayShielded?.has(c.id)) return;
      const sec = getCardSector(c);
      const b2Wing = sec?.code === 'B2' && !state.wings.B2.damaged ? state.wings.B2 : null;
      const b2Mult = b2Wing ? (SCP_ECONOMY.wingUpgrades.B2[b2Wing.level]?.pressureMult || 0.65) : 1.0;
      let chance = (SCP_ECONOMY.tierCyclePressureChance[ad.tier] || 0.15) * b2Mult;
      if (state.spatial.humeShielded?.has(c.id)) {
        chance *= (1 - techMods.sraProtectChance);
      }
      if (Math.random() < chance) {
        adjustAnomalyStability(c, -1, '周期收容压迫');
      }
    });
  }

  // 6. Restock Top Requisition Shelf & Even-Cycle Mandatory 3-Choose-1 Directive (never clobber an open paid pack!)
  restockPackShelf();
  if (!state.gameOver && state.cycle % 2 === 0) {
    if ($('packModal')?.classList.contains('open') || state.activePackSession) {
      state.pendingMandatoryChoice = true;
      pushTicker('[总部指派排队] 偶数周期三选一匿名袋已就绪，将在你启封完当前补给袋后弹出。', 'info');
    } else {
      setSpeed(0);
      openThreeChoiceModal(false);
    }
  }

  checkStaffWipeDefeat();
  refreshAllManagementUI();
}

function spawnBreachVerb(targetCard = null, reason = '') {
  if (state.gameOver) return;
  const anomCard = targetCard ||
    state.cards.find((c) => c.kind === 'anomaly' && !c.anomalyData?.breached && (c.tier === 'WAW' || c.tier === 'ALEPH')) ||
    state.cards.find((c) => c.kind === 'anomaly' && !c.anomalyData?.breached) ||
    state.cards.find((c) => c.kind === 'anomaly');

  if (!anomCard?.anomalyData) return;
  if (state.breaches.some((b) => b.anomalyId === anomCard.id)) return;

  // Cancel any active fieldwork on this anomaly (agent knocked back to B3 injured!)
  const fwIdx = state.fieldworks.findIndex((f) => f.anomalyId === anomCard.id);
  if (fwIdx !== -1) {
    const fw = state.fieldworks.splice(fwIdx, 1)[0];
    ensureCardSan(fw.agentCard);
    fw.agentCard.san = Math.max(0, fw.agentCard.san - 25);
    spawnOrStackCard(fw.agentCard, 696, 692);
  }

  const ad = anomCard.anomalyData;
  const domain = getAnomalyDomain(ad);
  ad.breached = true;
  ad.stability = 0;

  // Stage I Immediate Fine + Domain-Specific Impact!
  const fine = SCP_ECONOMY.tierBreachFine[ad.tier] || 45;
  state.funds = Math.max(0, state.funds - fine);

  const ac = cardCenter(anomCard);
  const sec = getCardSector(anomCard);
  let domainLog = '';
  let startRevealed = true;

  if (domain === 'reality') {
    state.hume = Math.max(0.06, state.hume - 0.16);
    let shockedEq = 0;
    state.cards.forEach((c) => {
      if (c.kind === 'protocol' && c.radius && !c.damaged) {
        const cc = cardCenter(c);
        if (Math.hypot(cc.x - ac.x, cc.y - ac.y) <= 285) {
          c.damaged = true;
          shockedEq += 1;
          recordBreachShock(anomCard.id, c.id, '设备瘫痪', 5500);
        }
      }
    });
    domainLog = shockedEq > 0
      ? `现实震荡波震瘫了周边 ${shockedEq} 台收容设备（需抢修 ₵${SCP_ECONOMY.repairEquipmentCost}）！`
      : '现实震荡波重创站点休谟 -0.16！';
  } else if (domain === 'memetic') {
    state.hume = Math.max(0.06, state.hume - 0.12);
    spawnOrStackCard(makeFearSpec(), Math.min(1140, anomCard.x + 80), 502);
    state.cards.forEach((c) => {
      if (c.kind === 'personnel') {
        ensureCardSan(c);
        c.san = Math.max(0, c.san - 18);
      }
    });
    domainLog = '模因风暴溢出精神污染并榨取全站特工 -18 SAN！';
  } else if (domain === 'antimeme') {
    state.hume = Math.max(0.06, state.hume - 0.12);
    state.funds = Math.max(0, state.funds - 35);
    startRevealed = Boolean(state.spatial.mnesticRevealed?.has(anomCard.id));
    domainLog = startRevealed
      ? '逆模因突破窃取 ₵35（已被 W级显影场锁定本体）！'
      : '逆模因隐身突破并窃取 ₵35！必须先用【W级记忆强化剂】显影才可镇压！';
  } else {
    // Entity violent breach damages containing wing!
    state.hume = Math.max(0.06, state.hume - 0.14);
    const wingCode = sec?.code === 'B2' ? 'B2' : 'B1';
    if (state.wings[wingCode] && !state.wings[wingCode].damaged) {
      state.wings[wingCode].damaged = true;
      domainLog = `暴力冲撞导致 ${wingCode} 翼区结构受损（需抢修 ₵${SCP_ECONOMY.repairWingCost}）！`;
    } else {
      domainLog = '实体暴走冲击站点现实护盾！';
    }
  }

  const slotIdx = state.breaches.length;
  const breachVerb = {
    id: uid('verb-breach'),
    kind: 'breach',
    name: `突破·${anomCard.name.slice(0, 4)}`,
    en: `BREACH S1 · ${DOMAIN_META[domain]?.short || '异常'}`,
    sigil: 'breach',
    x: 1004 + slotIdx * 124,
    y: 502,
    duration: 30,
    elapsed: 0,
    status: 'running',
    magnetic: true,
    breachedCardId: anomCard.id,
    desc: `【${DOMAIN_META[domain]?.label}突破】${anomCard.name}（${reason || '稳度归零'}）：${domainLog} 拖入 MTF / 武装特工 / 特工 / 记忆删除剂镇压！`,
    slots: [
      { key: 'suppress', label: '投入镇压力量', req: ['suppression', 'personnel', 'ego'], optional: false, card: null, magnetic: true },
    ],
  };

  state.verbs.push(breachVerb);
  state.breaches.push({
    id: uid('br'),
    verbId: breachVerb.id,
    anomalyId: anomCard.id,
    domain,
    tier: ad.tier,
    elapsed: 0,
    stage: 1,
    nextPulseAt: 10,
    revealed: startRevealed,
  });

  updateHumeHUD();
  sound.playAlarm();
  eventBus.emit('breach', { anomaly: anomCard, domain, reason });
  pushTicker(`[收容突破 · 罚金-₵${fine}] ${anomCard.name} 突破收容！${domainLog}`, 'warn');

  // Ending 2 Check: >= 3 Simultaneous Breaches -> O5 Nuclear Self-Destruct!
  if (state.breaches.length >= SCP_ECONOMY.maxSimultaneousBreachesForNuke) {
    triggerGameOver('nuke');
    return;
  }

  refreshAllManagementUI();
}

function stepBreachCascades(simDt) {
  if (state.breaches.length === 0 || state.gameOver) return;
  let needsRefresh = false;

  for (const b of [...state.breaches]) {
    if (state.gameOver) break;
    b.elapsed += simDt;
    const anom = state.cards.find((c) => c.id === b.anomalyId);
    const verb = state.verbs.find((v) => v.id === b.verbId);
    if (!anom || !verb) continue;

    // Auto-reveal antimeme breach if player drags a W-Class Mnestics card near it
    if (b.domain === 'antimeme' && !b.revealed && state.spatial.mnesticRevealed?.has(anom.id)) {
      b.revealed = true;
      sound.playMnesticPulse();
      pushTicker(`[显影锁定] W级记忆强化剂照出了突破中的 ${anom.name}！现在可立刻镇压！`, 'good');
      needsRefresh = true;
    }

    if (b.elapsed >= b.nextPulseAt) {
      if (b.stage === 1) {
        // Stage II (10s): Domino Cascade + Facility Damage + O5 Incident Fine!
        b.stage = 2;
        b.nextPulseAt = 20;
        verb.en = `BREACH S2 · 连锁!`;
        state.funds = Math.max(0, state.funds - 35);
        state.hume = Math.max(0.04, state.hume - 0.08);
        updateHumeHUD();
        sound.playAlarm();

        const srcSec = getCardSector(anom);
        const srcLocked = srcSec && state.wings[srcSec.code]?.lockdownLeft > 0;
        const ac = cardCenter(anom);
        const neighbor = state.cards
          .filter((c) => c.kind === 'anomaly' && c.id !== anom.id && !c.anomalyData?.breached)
          .filter((c) => {
            const cSec = getCardSector(c);
            const crossWingBlocked = srcSec && cSec && srcSec.code !== cSec.code &&
              (srcLocked || state.wings[cSec.code]?.lockdownLeft > 0);
            if (crossWingBlocked) return false;
            return Math.hypot(cardCenter(c).x - ac.x, cardCenter(c).y - ac.y) <= 360 || (srcSec && cSec && srcSec.code === cSec.code);
          })
          .sort((a, x) => Math.hypot(cardCenter(a).x - ac.x, cardCenter(a).y - ac.y) - Math.hypot(cardCenter(x).x - ac.x, cardCenter(x).y - ac.y))[0];

        if (neighbor) {
          recordBreachShock(anom.id, neighbor.id, '连锁冲击', 5200);
          pushTicker(`[二级连锁警报] ${anom.name} 失控波及邻近的 ${neighbor.name}（稳度 -1）并扣 O5 罚金 -₵35！`, 'warn');
          adjustAnomalyStability(neighbor, -1, `${anom.name} 突破连锁冲击`);
        } else if (srcLocked) {
          pushTicker(`[封锁闸立功] ${srcSec.code} 紧急封锁闸挡住了 ${anom.name} 的跨翼连锁扩散！`, 'good');
        }

        if (!state.restBay.damaged && Math.random() < 0.5) {
          state.restBay.damaged = true;
          pushTicker(`[电路波及] 突破冲击导致 B3 心理休养室断电受损（需抢修 ₵${SCP_ECONOMY.repairRestBayCost}）！`, 'warn');
        }
        needsRefresh = true;
      } else {
        // Stage III (20s+): Repeating severe site collapse every 8s
        b.stage = 3;
        b.nextPulseAt += 8;
        verb.en = `BREACH S3 · 危急!`;
        state.hume = Math.max(0.03, state.hume - 0.11);
        updateHumeHUD();
        sound.playAlarm();
        const intactEq = state.cards.find((c) => c.kind === 'protocol' && c.radius && !c.damaged);
        if (intactEq) {
          intactEq.damaged = true;
          recordBreachShock(anom.id, intactEq.id, '设备摧毁', 5500);
          pushTicker(`[三级失控] ${anom.name} 摧毁了【${intactEq.name}】并重创站点休谟 -0.11！`, 'warn');
        } else {
          pushTicker(`[三级失控] ${anom.name} 正在彻底撕裂 SITE-09 现实护盾（休谟 -0.11）！`, 'warn');
        }
        needsRefresh = true;
      }
    }
  }

  if (needsRefresh && !state.gameOver) refreshAllManagementUI();
}

function resolveBreachSuppressed(verb) {
  const suppressor = verb.slots[0].card;
  const breach = state.breaches.find((b) => b.verbId === verb.id);
  const anom = verb.breachedCardId ? state.cards.find((c) => c.id === verb.breachedCardId) : null;

  // Antimeme breach MUST be revealed first!
  if (breach && breach.domain === 'antimeme' && !breach.revealed) {
    verb.slots[0].card = null;
    if (suppressor) spawnOrStackCard(suppressor, 696, 692);
    sound.playMemeticGlitch();
    pushTicker(`[镇压落空] ${anom?.name || '逆模因'} 处于隐身态！请先用【W级记忆强化剂】照出本体再派兵镇压！`, 'warn');
    renderVerbs();
    renderCards();
    return;
  }

  const tier = anom?.anomalyData?.tier || breach?.tier || 'TETH';
  const isHighRisk = tier === 'WAW' || tier === 'ALEPH';
  const techMods = getCurrentTechMods();
  let casualtyLog = '';

  // Evaluate Realistic Suppression Casualties & D-Class Limits!
  if (suppressor) {
    if (suppressor.stackKey === 'dclass') {
      // D-Class is sacrificed! Against WAW/ALEPH, they only delay escalation instead of finishing suppression!
      if (isHighRisk) {
        verb.slots[0].card = null;
        verb.elapsed = Math.max(0, verb.elapsed - 10);
        if (breach) breach.elapsed = Math.max(0, breach.elapsed - 10);
        sound.playAlarm();
        pushTicker(`[D级牺牲拖延] 1 名 D级人员在阻挡高危 ${anom?.name} 时当场牺牲，仅延缓了 10s 恶化！请投入 MTF / E.G.O 特工！`, 'warn');
        checkStaffWipeDefeat();
        refreshAllManagementUI();
        return;
      }
      casualtyLog = '（1 名 D级人员在压制中牺牲）';
    } else if (suppressor.kind === 'personnel') {
      ensureCardSan(suppressor);
      const isMtf = suppressor.tier === 'WAW' && suppressor.sigil === 'suppression';
      const hasEgo = Boolean(suppressor.equippedEgo);
      if (isMtf) {
        suppressor.san = Math.max(15, suppressor.san - (techMods.mtfImmuneCasualty ? 8 : 16));
        spawnOrStackCard(suppressor, 696, 692);
        casualtyLog = '（MTF 专业压制零伤亡）';
      } else if (hasEgo) {
        suppressor.san = Math.max(10, suppressor.san - 18);
        spawnOrStackCard(suppressor, 696, 692);
        casualtyLog = `（E.G.O 护甲抵御致命伤）`;
      } else if (isHighRisk && Math.random() < 0.55) {
        // Ordinary unarmored agent KIA/MIA against WAW/ALEPH!
        casualtyLog = `（惨烈战损：普通特工 ${suppressor.name} 在强压高危突破中阵亡 MIA！）`;
        sound.playAlarm();
      } else {
        suppressor.san = tier === 'HE' || isHighRisk ? 0 : Math.max(0, suppressor.san - 28);
        spawnOrStackCard(suppressor, 696, 692);
        casualtyLog = suppressor.san <= 0 ? `（${suppressor.name} 重伤 SAN 归零，请送休养室！）` : '';
      }
    } else if (suppressor.kind === 'ego') {
      spawnOrStackCard(suppressor, 720, 692);
    }
    // Amnestics protocol is consumed on suppression
  }

  if (anom?.anomalyData) {
    anom.anomalyData.breached = false;
    anom.anomalyData.stability = anom.anomalyData.maxStability;
  }
  state.breaches = state.breaches.filter((b) => b.verbId !== verb.id);
  state.verbs = state.verbs.filter((v) => v.id !== verb.id);
  if (state.openVerbId === verb.id) closeVerbDrawer();

  const bonus = Math.round(SCP_ECONOMY.breachSuppressBonus * (techMods.breachBonusMult || 1));
  state.funds += bonus;
  state.hume = Math.min(1.0, state.hume + 0.18);
  state.breachesSuppressedThisRun += 1;
  state.meta.totalBreachesSuppressed += 1;
  saveMeta();
  updateHumeHUD();
  sound.playReveal('WAW');
  pushTicker(`[镇压完成 +₵${bonus}] ${anom?.name || '异常'} 已被重新压回收容！${casualtyLog}`, casualtyLog.includes('阵亡') ? 'warn' : 'good');
  checkStaffWipeDefeat();
  refreshAllManagementUI();
}

function resolveBreachFailed(verb) {
  // Timeout doesn't magically make the monster vanish — it triggers a massive site-wide shock and loops Stage III!
  verb.elapsed = 14;
  state.hume = Math.max(0.04, state.hume - 0.24);
  state.funds = Math.max(0, state.funds - 50);
  updateHumeHUD();
  sound.playAlarm();
  pushTicker('[镇压超时重创] 突破持续失控！站点休谟 -0.24、紧急损失 -₵50！请立刻投入镇压力量！', 'warn');
  refreshAllManagementUI();
}

function checkStaffWipeDefeat() {
  if (state.gameOver) return;
  const staff = getAllStaffCount();
  const minHire = SCP_ECONOMY.procurementCatalog.find((x) => x.id === 'dclass')?.cost || 45;
  if (staff <= 0 && state.funds < minHire) {
    triggerGameOver('terminated');
  }
}

function updateHumeHUD() {
  $('humeVal').textContent = `${state.hume.toFixed(2)} Hm`;
  const hasBreach = state.breaches.length > 0 || state.verbs.some((v) => v.kind === 'breach');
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

function triggerGameOver(endingType = 'ck') {
  if (state.gameOver) return;
  state.gameOver = true;
  state.speed = 0;
  clearRunState();
  sound.playAlarm();
  $('kclassBanner').classList.remove('show');

  const endings = {
    ck: {
      kicker: 'CK-CLASS REALITY RESTRUCTURING',
      title: 'SITE-09 站点现实失稳结案报告',
      desc: '站点休谟指数持续坍塌，暖白档案桌已折叠入高维裂隙。所有已发现图鉴与隐秘配方记录已永久保留。',
    },
    nuke: {
      kicker: 'O5 ALPHA WARHEAD DETONATION // SITE-09 LOST',
      title: '连锁收容全面失守 — O5 启动原地核弹清洗',
      desc: '同时爆发 3 处以上收容突破引发多米诺雪崩，O5 议会判定 SITE-09 彻底不可挽回并引爆了站底核弹。',
    },
    terminated: {
      kicker: 'O5 COUNCIL ADMINISTRATIVE TAKEOVER',
      title: '站点全员覆灭 / 连续赤字 — 主管权限已撤销',
      desc: '站点失去全部作战人员或陷入连续赤字叠加收容事故，O5 总部已派驻接管部队并解除你的主管职务。',
    },
  };
  const info = endings[endingType] || endings.ck;
  if ($('gameoverKicker')) $('gameoverKicker').textContent = info.kicker;
  if ($('gameoverTitle')) $('gameoverTitle').textContent = info.title;
  if ($('gameoverDesc')) $('gameoverDesc').textContent = info.desc;

  $('gameoverStats').innerHTML = `
    <div class="codex-stat-box"><small>存活周期</small><strong>${state.cycle}</strong></div>
    <div class="codex-stat-box"><small>镇压突破</small><strong>${state.breachesSuppressedThisRun}</strong></div>
    <div class="codex-stat-box"><small>已点亮科技</small><strong>${state.unlockedTechs.size}/${TECH_NODES.length}</strong></div>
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

function updateCodexFooterButtons() {
  const newBtn = $('btnNewRunFromCodex');
  const rstBtn = $('btnResetCodex');
  const statusEl = $('codexSaveStatus');
  if (newBtn) {
    newBtn.innerHTML = state.newRunArmed
      ? `${sigil('reset')} 再次点击确认新局`
      : `${sigil('reset')} 开启新局`;
    newBtn.classList.toggle('btn-danger', state.newRunArmed);
  }
  if (rstBtn) {
    rstBtn.innerHTML = state.codexResetArmed
      ? `${sigil('danger')} 再次点击确认清空`
      : `${sigil('danger')} 重置档案馆`;
    rstBtn.classList.toggle('active', state.codexResetArmed);
  }
  if (statusEl) {
    if (state.lastSavedAt) {
      const t = new Date(state.lastSavedAt);
      const hh = String(t.getHours()).padStart(2, '0');
      const mm = String(t.getMinutes()).padStart(2, '0');
      const ss = String(t.getSeconds()).padStart(2, '0');
      statusEl.textContent = `自动存档：已保存（${hh}:${mm}:${ss}）`;
    } else {
      statusEl.textContent = '自动存档：实时启用中';
    }
  }
}

function openCodexModal() {
  sound.playClick();
  state.codexResetArmed = false;
  state.newRunArmed = false;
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
  updateCodexFooterButtons();
  $('codexModal').classList.add('open');
}

/* =========================================================
   MAIN LOOP & EVENTS
   ========================================================= */
function isBlockingModalOpen() {
  return Boolean(
    $('packModal')?.classList.contains('open') ||
    $('choiceModal')?.classList.contains('open') ||
    $('techModal')?.classList.contains('open') ||
    $('codexModal')?.classList.contains('open') ||
    $('victoryModal')?.classList.contains('open') ||
    $('gameoverModal')?.classList.contains('open')
  );
}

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

  if (state.speed > 0 && !state.gameOver && !isBlockingModalOpen()) {
    const simDt = dt * state.speed;
    let needsCardRerender = false;
    let needsMetaSync = false;

    // Real-time antimemetic cognitive fade timer (slowed by Tech M3)
    const techMods = getCurrentTechMods();
    state.cards.forEach((c) => {
      if (c.kind === 'anomaly' && c.anomalyData?.metaTrait === 'antimeme') {
        const st = ensureAntimemeState(c);
        const protectedNow = (st.mnesticLockCycles || 0) > 0 || state.spatial.mnesticRevealed?.has(c.id);
        if (!protectedNow && st.stage !== 'cloaked') {
          const prevStage = st.stage;
          st.untouchedSec += simDt * (techMods.antimemeFadeMult || 1);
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

    // v0.7 Fieldwork Inspections, Rest Bay SAN Recovery, Wing Lockdowns & Breach Cascades
    stepFieldworkAndFacilities(simDt);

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
    if (e.target.closest('.wing-controls, .b3-facility-card, .dc-repair-btn')) return;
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
  $('btnAutoTidy')?.addEventListener('click', () => {
    autoTidyDesk();
  });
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

  $('btnOpenTech')?.addEventListener('click', openTechModal);
  $('btnCloseTech')?.addEventListener('click', () => $('techModal')?.classList.remove('open'));
  $('techModal')?.addEventListener('click', (e) => { if (e.target === $('techModal')) $('techModal').classList.remove('open'); });
  $('btnContinueEndless')?.addEventListener('click', () => {
    state.endlessMode = true;
    $('victoryModal')?.classList.remove('open');
    setSpeed(1);
    pushTicker('[无尽模式启动] SITE-09 已进入无尽扩张阶段，继续冲击全图鉴与更高危收容！', 'good');
  });
  $('btnVictoryRestart')?.addEventListener('click', () => {
    clearRunState();
    location.reload();
  });

  $('btnOpenCodex').addEventListener('click', openCodexModal);
  $('btnCloseCodex').addEventListener('click', () => $('codexModal').classList.remove('open'));
  $('codexModal').addEventListener('click', (e) => { if (e.target === $('codexModal')) $('codexModal').classList.remove('open'); });
  $('btnNewRunFromCodex')?.addEventListener('click', () => {
    if (!state.newRunArmed) {
      state.newRunArmed = true;
      state.codexResetArmed = false;
      sound.playClick();
      updateCodexFooterButtons();
      return;
    }
    clearRunState();
    location.reload();
  });
  $('btnResetCodex')?.addEventListener('click', () => {
    if (!state.codexResetArmed) {
      state.codexResetArmed = true;
      state.newRunArmed = false;
      sound.playMemeticGlitch();
      updateCodexFooterButtons();
      return;
    }
    state.codexResetArmed = false;
    state.meta = {
      discoveredAnomalies: [INITIAL_ANOMALIES[0].code],
      discoveredRecipes: [],
      bestCycle: 1,
      totalBreachesSuppressed: 0,
    };
    saveMeta();
    updateArchiveHUD();
    openCodexModal();
    pushTicker('[档案馆已重置] 永久异常图鉴与隐秘配方计数已清空为初始档案状态。', 'info');
  });
  $('btnRestartRun').addEventListener('click', () => {
    clearRunState();
    location.reload();
  });

  window.addEventListener('beforeunload', () => saveRunStateNow());
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') saveRunStateNow();
  });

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
      $('techModal')?.classList.remove('open');
      $('choiceModal').classList.remove('open');
    }
  });

  window.addEventListener('resize', () => centerCamera('auto'));
}

function hydrateHudSigils() {
  $('btnPause').innerHTML = `${sigil('pause')} 暂停`;
  $('btnSpeed1').innerHTML = `${sigil('play')} 1×`;
  $('btnSpeed2').innerHTML = `${sigil('fast')} 2×`;
  if ($('btnOpenTech')) {
    $('btnOpenTech').innerHTML = `${sigil('study')} 科技树 <strong id="techCountBadge">${state.unlockedTechs.size}/${TECH_NODES.length}</strong>`;
  }
  if ($('btnOpenCodex')) {
    $('btnOpenCodex').innerHTML = `${sigil('archive')} 档案馆 <strong id="codexCount">${state.meta.discoveredAnomalies.length}/${ALL_ANOMALIES.length}</strong>`;
  }
  $('btnNextCycleNow').innerHTML = `${sigil('time')} 结算`;
  if ($('btnAutoTidy')) $('btnAutoTidy').innerHTML = `${sigil('tidy')} 整理`;
  $('btnResetView').innerHTML = `${sigil('center')} 复位`;
}

function init() {
  document.body.dataset.art = 'styleA';
  const restored = tryRestoreRunState();
  hydrateHudSigils();
  updateArchiveHUD();
  updateCycleHudBar();
  if (!restored || Object.keys(state.shelfStock || {}).length === 0) {
    restockPackShelf();
  } else {
    renderPackShelf();
  }
  centerCamera();
  bindEvents();
  updateHumeHUD();
  renderWingControls();
  renderB3SupportBay();
  renderVerbs();
  renderCards();
  if (restored) {
    setSpeed(0);
    pushTicker(`[自动续档] 已恢复第 ${String(state.cycle).padStart(2, '0')} 周期 SITE-09 现场档案（已暂停，点击 1× 或按 Space 继续；档案馆内可开启新局）。`, 'good');
  } else {
    pushTicker('SITE-09 上线（纯正 SCP 站点经营）：拖特工到异常卡现场巡检揭黑条赚科研拨款与洞察，点亮科技树解锁明码装备，防范四维收容突破连锁！', 'good');
    saveRunStateNow();
  }
  requestAnimationFrame(gameLoop);
}

init();
