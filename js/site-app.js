/* ARCHIVE ZERO v0.8.0 — Underground Multi-Layer Architectural Cross-Section Engine
   Style A (Risograph Archival Print) | Pure SCP Site Management | 3-Tier Physical Lockdowns
   Zero external images, zero emojis, native ES Modules */

import { INITIAL_ANOMALIES, WEATHERS, PROTOCOLS } from './data.js';
import { PACK_DEFS, ALL_ANOMALIES, getPackDef, generateThreeChoiceOffers } from './registries/packs-registry.js';
import { matchAndExecuteRecipe, getTotalRecipeCount, getRandomProtocol } from './registries/recipes-registry.js';
import {
  DOMAIN_META,
  TECH_BRANCHES,
  TECH_NODES,
  getTechNode,
  computeO5Clearance,
  canUnlockTech,
  getTechModifiers,
} from './registries/tech-tree-registry.js';
import {
  SCP_ECONOMY,
  getAnomalyDomain,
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
import { renderStyledDiorama } from './pixel-art.js';
import { renderFloorCorridor } from './site-sprites.js';
import { sigil } from './sigils.js';
import { renderFoilPack, PackRevealFX, TIER_FX_PALETTES } from './pack.js';
import { createFullCardElement } from './card.js';
import { sound } from './audio.js';

const $ = (id) => document.getElementById(id);
const WEATHER_ORDER = ['clear', 'dusk', 'rain', 'aurora', 'embers'];
const META_KEY = 'archive_zero_meta_v3';
const SITE_SAVE_KEY = 'archive_zero_site_v8';
const B3_UNLOCK_COST = 180;
const BULKHEAD_REPAIR_COST = 30;
const CHAMBER_DOOR_REPAIR_COST = 25;

export const eventBus = {
  listeners: {},
  on(event, fn) {
    (this.listeners[event] ||= []).push(fn);
  },
  emit(event, payload) {
    (this.listeners[event] || []).forEach((fn) => fn(payload));
  },
};

function uid(prefix = 'id') {
  return `${prefix}-${Math.random().toString(36).slice(2, 8)}`;
}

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

/* =========================================================
   INITIAL SITE TOPOLOGY (G0 / B1 / B2 / B3)
   ========================================================= */
function makeChamber(floorCode, idx, doorX, wingSide, doorMaxHp = 100) {
  return {
    id: `${floorCode}-0${idx + 1}`,
    floorCode,
    wingSide, // 'left' | 'right'
    doorX,
    anomaly: null, // { code, name, tier, level, anomalyData, antimemeState }
    doorSealed: false,
    doorBroken: false,
    doorHp: doorMaxHp,
    doorMaxHp,
    fieldwork: null, // { staffId, staffName, elapsed, duration }
  };
}

function createInitialFloors() {
  const firstAnom = structuredClone(INITIAL_ANOMALIES[0]);
  const b1Chambers = [
    makeChamber('B1', 0, 12, 'left', 100),
    makeChamber('B1', 1, 35, 'left', 100),
    makeChamber('B1', 2, 65, 'right', 100),
    makeChamber('B1', 3, 88, 'right', 100),
  ];
  b1Chambers[0].anomaly = {
    code: firstAnom.code,
    name: firstAnom.name,
    tier: firstAnom.tier,
    level: 1,
    anomalyData: firstAnom,
    antimemeState: null,
  };

  return [
    {
      code: 'G0',
      index: 0,
      depth: '0m',
      name: 'G0 · 地表指挥与整备大厅',
      role: 'surface',
      unlocked: true,
      level: 1,
      damaged: false,
      elevatorLockLeft: 0,
      bulkheads: null,
      equipment: null,
      chambers: [],
    },
    {
      code: 'B1',
      index: 1,
      depth: '-25m',
      name: 'B1 · 常规观测收容层',
      role: 'observation',
      unlocked: true,
      level: 1,
      damaged: false,
      elevatorLockLeft: 0,
      bulkheads: {
        left: { closed: false, broken: false, hp: 140, maxHp: 140 },
        right: { closed: false, broken: false, hp: 140, maxHp: 140 },
      },
      equipment: {
        left: { protoId: 'sra', name: '斯克兰顿稳定锚', damaged: false },
        right: null,
      },
      chambers: b1Chambers,
    },
    {
      code: 'B2',
      index: 2,
      depth: '-55m',
      name: 'B2 · 双层铅壁隔离层',
      role: 'isolation',
      unlocked: true,
      level: 1,
      damaged: false,
      elevatorLockLeft: 0,
      bulkheads: {
        left: { closed: false, broken: false, hp: 160, maxHp: 160 },
        right: { closed: false, broken: false, hp: 160, maxHp: 160 },
      },
      equipment: {
        left: null,
        right: null,
      },
      chambers: [
        makeChamber('B2', 0, 12, 'left', 120),
        makeChamber('B2', 1, 35, 'left', 120),
        makeChamber('B2', 2, 65, 'right', 120),
        makeChamber('B2', 3, 88, 'right', 120),
      ],
    },
    {
      code: 'B3',
      index: 3,
      depth: '-90m',
      name: 'B3 · 极危深渊收容层',
      role: 'abyss',
      unlocked: false,
      level: 1,
      damaged: false,
      elevatorLockLeft: 0,
      bulkheads: {
        left: { closed: false, broken: false, hp: 200, maxHp: 200 },
        right: { closed: false, broken: false, hp: 200, maxHp: 200 },
      },
      equipment: {
        left: null,
        right: null,
      },
      chambers: [
        makeChamber('B3', 0, 12, 'left', 160),
        makeChamber('B3', 1, 35, 'left', 160),
        makeChamber('B3', 2, 65, 'right', 160),
        makeChamber('B3', 3, 88, 'right', 160),
      ],
    },
  ];
}

function createInitialStaff() {
  return [
    {
      id: 'st-lin',
      name: '特工 · 林恪',
      kind: 'agent',
      tier: 'TETH',
      san: 100,
      maxSan: 100,
      equippedEgo: null,
      floor: 'G0',
      x: 34,
      facing: 1,
      state: 'idle',
      targetFloor: null,
      targetX: null,
      targetChamberId: null,
      targetBreachId: null,
      blockedByGate: false,
      attackCd: 0,
    },
    {
      id: 'st-d1',
      name: 'D 级小队 #1',
      kind: 'dclass',
      tier: 'ZAYIN',
      san: 60,
      maxSan: 60,
      equippedEgo: null,
      floor: 'G0',
      x: 22,
      facing: 1,
      state: 'idle',
      targetFloor: null,
      targetX: null,
      targetChamberId: null,
      targetBreachId: null,
      blockedByGate: false,
      attackCd: 0,
    },
    {
      id: 'st-d2',
      name: 'D 级小队 #2',
      kind: 'dclass',
      tier: 'ZAYIN',
      san: 60,
      maxSan: 60,
      equippedEgo: null,
      floor: 'G0',
      x: 68,
      facing: -1,
      state: 'idle',
      targetFloor: null,
      targetX: null,
      targetChamberId: null,
      targetBreachId: null,
      blockedByGate: false,
      attackCd: 0,
    },
  ];
}

function createInitialHand() {
  return [
    {
      id: 'hand-amn-1',
      kind: 'protocol',
      protoId: 'amnestics',
      tier: 'TETH',
      name: 'A级记忆删除剂',
      subtitle: '回稳+1 / 满SAN / 压制突破',
      sigil: 'amnestics',
      count: 1,
    },
    {
      id: 'hand-pouch-1',
      kind: 'pouch',
      packId: 'standard',
      tier: 'TETH',
      name: '常规收容转运袋',
      subtitle: '点击撕开 · 接管新异常',
      sigil: 'pouch',
      count: 1,
    },
  ];
}

const state = {
  artStyle: 'styleA',
  meta: loadMeta(),
  floors: createInitialFloors(),
  staff: createInitialStaff(),
  hand: createInitialHand(),
  breaches: [],
  restBay: { staffId: null, damaged: false },
  elevator: { currentFloorPos: 0, targetFloorIdx: 0, riders: 0 },
  corridorFx: { G0: [], B1: [], B2: [], B3: [] },
  funds: SCP_ECONOMY.initialFunds,
  insights: { reality: 0, memetic: 0, antimeme: 0, entity: 0 },
  unlockedTechs: new Set(),
  warningLockedThisCycle: new Set(),
  consecutiveDeficits: 0,
  victoryShown: false,
  endlessMode: false,
  recruitCounter: 0,
  dclassCounter: 2,
  speed: 1,
  cycle: 1,
  cycleDuration: SCP_ECONOMY.cycleDurationSec,
  cycleElapsed: 4,
  hume: 0.96,
  kclassLeft: null,
  gameOver: false,
  breachesSuppressedThisRun: 0,
  hazardAccum: 0,
  metaPhase: 0,
  metaPhaseAccum: 0,
  whisperAccum: 0,
  whisperIdx: 0,
  tick: 0,
  // Selection / Interactive Arming
  selectedStaffId: null,
  armedHandId: null,
  pendingAnomaly: null, // Anomaly waiting to be placed in an empty chamber!
  inspectedChamberId: null,
  activePackSession: null,
  pendingMandatoryChoice: false,
  shelfStock: {},
  codexResetArmed: false,
  newRunArmed: false,
  lastSavedAt: null,
  tickers: [],
};

const chamberCanvases = new Map();
const corridorCanvases = new Map();
let inspectorDioramaCanvas = null;

function getCurrentTechMods() {
  return getTechModifiers(state.unlockedTechs);
}

function getFloor(code) {
  return state.floors.find((f) => f.code === code) || null;
}

function getFloorByIndex(idx) {
  return state.floors.find((f) => f.index === idx) || null;
}

function findChamber(chamberId) {
  for (const f of state.floors) {
    const ch = f.chambers.find((c) => c.id === chamberId);
    if (ch) return { floor: f, chamber: ch };
  }
  return null;
}

function getAllOccupiedChambers() {
  const list = [];
  state.floors.forEach((f) => {
    if (!f.unlocked) return;
    f.chambers.forEach((ch) => {
      if (ch.anomaly) list.push({ floor: f, chamber: ch });
    });
  });
  return list;
}

function getLivingStaff() {
  return state.staff.filter((s) => s.state !== 'dead');
}

function isChamberSraCovered(floor, chamber) {
  const eq = floor.equipment?.[chamber.wingSide];
  if (eq && !eq.damaged && (eq.protoId === 'sra' || eq.protoId === 'mega-sra')) return true;
  // R2 Wide-Area Hume Array extends SRA coverage across the ENTIRE floor!
  if (state.unlockedTechs.has('R2')) {
    const other = floor.equipment?.[chamber.wingSide === 'left' ? 'right' : 'left'];
    if (other && !other.damaged && (other.protoId === 'sra' || other.protoId === 'mega-sra')) return true;
  }
  return false;
}

function isChamberFaradayCovered(floor, chamber) {
  if (floor.role === 'isolation' && !floor.damaged) return true;
  const eq = floor.equipment?.[chamber.wingSide];
  if (eq && !eq.damaged && eq.protoId === 'faraday') return true;
  return false;
}

function isChamberAntimemeCloaked(chamber) {
  const a = chamber?.anomaly;
  if (!a || a.anomalyData?.metaTrait !== 'antimeme') return false;
  return computeAntimemeStage(a, false) === 'cloaked';
}

function isChamberAuroraBoosted(floor, chamber) {
  return floor.chambers.some(
    (other) => other.id !== chamber.id && other.wingSide === chamber.wingSide && other.anomaly?.anomalyData?.metaTrait === 'weather-spread' && !other.anomaly.anomalyData.breached,
  );
}

function computeChamberStipend(floor, chamber) {
  if (!chamber?.anomaly) return 0;
  const ad = chamber.anomaly.anomalyData;
  if (ad.breached || isChamberAntimemeCloaked(chamber)) return 0;
  const base = SCP_ECONOMY.tierCycleStipend[ad.tier] || 40;
  const lvMult = 1 + ((chamber.anomaly.level || 1) - 1) * 0.3;
  let floorMult = 1.0;
  if (floor.code === 'B1' && !floor.damaged) {
    floorMult = SCP_ECONOMY.wingUpgrades.B1[floor.level]?.stipendMult || 1.0;
  } else if (floor.code === 'B3' && !floor.damaged && (ad.tier === 'WAW' || ad.tier === 'ALEPH')) {
    floorMult = 1.25;
  }
  const auroraMult = isChamberAuroraBoosted(floor, chamber) ? 1.25 : 1.0;
  return Math.round(base * lvMult * floorMult * auroraMult);
}

function computeExpectedCycleNet() {
  const occ = getAllOccupiedChambers();
  let stipend = 0;
  occ.forEach(({ floor, chamber }) => {
    stipend += computeChamberStipend(floor, chamber);
  });
  const upkeep = computeSiteUpkeep({
    cycle: state.cycle,
    anomalyCount: Math.max(1, occ.length),
    staffCount: Math.max(1, getLivingStaff().length),
    techMods: getCurrentTechMods(),
  });
  return { stipend, upkeep, net: stipend - upkeep };
}

function getCurrentClearance() {
  const occ = getAllOccupiedChambers();
  const safeCount = occ.filter(({ chamber }) => !chamber.anomaly.anomalyData.breached && !isChamberAntimemeCloaked(chamber)).length;
  const decCount = occ.reduce((sum, { chamber }) => sum + (chamber.anomaly.anomalyData.rules?.filter((r) => r.revealed).length || 0), 0);
  return computeO5Clearance({
    safeAnomalyCount: safeCount,
    decryptedRulesCount: decCount,
    unlockedTechCount: state.unlockedTechs.size,
  });
}

function pushCorridorFx(floorCode, fx) {
  if (!state.corridorFx[floorCode]) state.corridorFx[floorCode] = [];
  state.corridorFx[floorCode].push({
    ...fx,
    startAt: performance.now(),
    duration: fx.duration || 450,
    seed: Math.random() * Math.PI * 2,
  });
}

/* =========================================================
   TICKER & AUTO-SAVE
   ========================================================= */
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
  const duration = type === 'warn' ? 8200 : 5400;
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

let saveTimer = null;
function clearSiteSave() {
  if (saveTimer) {
    clearTimeout(saveTimer);
    saveTimer = null;
  }
  state.lastSavedAt = null;
  try {
    localStorage.removeItem(SITE_SAVE_KEY);
  } catch {}
}

function saveSiteNow() {
  if (state.gameOver) return;
  try {
    const snap = {
      version: 8,
      savedAt: Date.now(),
      cycle: state.cycle,
      cycleElapsed: state.cycleElapsed,
      funds: state.funds,
      hume: state.hume,
      kclassLeft: state.kclassLeft,
      insights: state.insights,
      unlockedTechs: Array.from(state.unlockedTechs),
      warningLockedThisCycle: Array.from(state.warningLockedThisCycle),
      consecutiveDeficits: state.consecutiveDeficits,
      victoryShown: state.victoryShown,
      endlessMode: state.endlessMode,
      recruitCounter: state.recruitCounter,
      dclassCounter: state.dclassCounter,
      breachesSuppressedThisRun: state.breachesSuppressedThisRun,
      shelfStock: state.shelfStock,
      floors: state.floors,
      staff: state.staff,
      hand: state.hand,
      breaches: state.breaches,
      restBay: state.restBay,
      elevator: state.elevator,
      pendingAnomaly: state.pendingAnomaly,
    };
    localStorage.setItem(SITE_SAVE_KEY, JSON.stringify(snap));
    state.lastSavedAt = snap.savedAt;
  } catch {}
}

function scheduleSiteSave() {
  if (state.gameOver) return;
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    saveTimer = null;
    saveSiteNow();
  }, 280);
}

function tryRestoreSiteSave() {
  try {
    const raw = localStorage.getItem(SITE_SAVE_KEY);
    if (!raw) return false;
    const saved = JSON.parse(raw);
    if (!saved || saved.version !== 8 || !Array.isArray(saved.floors) || saved.floors.length < 4) return false;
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
    state.warningLockedThisCycle = new Set(Array.isArray(saved.warningLockedThisCycle) ? saved.warningLockedThisCycle : []);
    state.consecutiveDeficits = Number(saved.consecutiveDeficits || 0);
    state.victoryShown = Boolean(saved.victoryShown);
    state.endlessMode = Boolean(saved.endlessMode);
    state.recruitCounter = Number(saved.recruitCounter || 0);
    state.dclassCounter = Number(saved.dclassCounter || 2);
    state.breachesSuppressedThisRun = Number(saved.breachesSuppressedThisRun || 0);
    state.shelfStock = saved.shelfStock && typeof saved.shelfStock === 'object' ? saved.shelfStock : {};
    state.floors = saved.floors;
    const alignedDoors = [12, 35, 65, 88];
    state.floors.forEach((f) => {
      if (Array.isArray(f.chambers)) {
        f.chambers.forEach((ch, idx) => {
          if (alignedDoors[idx] !== undefined) ch.doorX = alignedDoors[idx];
        });
      }
    });
    state.staff = Array.isArray(saved.staff) ? saved.staff : createInitialStaff();
    state.hand = Array.isArray(saved.hand) ? saved.hand : [];
    state.breaches = Array.isArray(saved.breaches) ? saved.breaches : [];
    state.restBay = saved.restBay || { staffId: null, damaged: false };
    state.elevator = saved.elevator || { currentFloorPos: 0, targetFloorIdx: 0, riders: 0 };
    state.pendingAnomaly = saved.pendingAnomaly || null;
    state.lastSavedAt = Number(saved.savedAt || Date.now());
    return true;
  } catch {
    return false;
  }
}

/* =========================================================
   HUD & CONTEXT BANNER UPDATES
   ========================================================= */
function recordAnomalyCodex(code) {
  if (code && !state.meta.discoveredAnomalies.includes(code)) {
    state.meta.discoveredAnomalies.push(code);
    saveMeta();
  }
}

function recordDiscovery(recipeKey, label) {
  if (!state.meta.discoveredRecipes.includes(recipeKey)) {
    state.meta.discoveredRecipes.push(recipeKey);
    saveMeta();
    pushTicker(`[隐秘发现 ${state.meta.discoveredRecipes.length}/${getTotalRecipeCount()}] 触发未记载实验：${label}`, 'good');
  }
}

function updateHUD() {
  if ($('fundsVal')) $('fundsVal').textContent = `₵${state.funds}`;
  const { stipend, upkeep, net } = computeExpectedCycleNet();
  const netEl = $('netFlowVal');
  if (netEl) {
    netEl.textContent = `+${stipend}/-${upkeep}`;
    netEl.style.color = net < 0 ? 'var(--stamp-red)' : '#215b46';
  }
  const clearance = getCurrentClearance();
  if ($('clearanceVal')) $('clearanceVal').textContent = `O5 Lv.${clearance}`;
  if ($('insightSummary')) {
    const i = state.insights;
    $('insightSummary').textContent = `${i.reality}·${i.memetic}·${i.antimeme}·${i.entity}`;
  }
  if ($('techCountBadge')) $('techCountBadge').textContent = `${state.unlockedTechs.size}/${TECH_NODES.length}`;
  if ($('codexCount')) $('codexCount').textContent = `${state.meta.discoveredAnomalies.length}/${ALL_ANOMALIES.length}`;
  if ($('cycleNum')) $('cycleNum').textContent = String(state.cycle).padStart(2, '0');

  const anyReady = TECH_NODES.some(
    (n) => canUnlockTech(n.id, { funds: state.funds, insights: state.insights, unlockedTechs: state.unlockedTechs, clearance }).ok,
  );
  $('btnOpenTech')?.classList.toggle('gold', anyReady);

  updateCycleBarDOM();
  updateHumeHUD();
  renderContextStrip();
}

function updateCycleBarDOM() {
  const pct = Math.min(1, state.cycleElapsed / state.cycleDuration);
  if ($('cycleBarFill')) $('cycleBarFill').style.width = `${(pct * 100).toFixed(1)}%`;
  if ($('cycleSecLeft')) $('cycleSecLeft').textContent = `${Math.max(0, state.cycleDuration - state.cycleElapsed).toFixed(0)}s`;
}

function updateHumeHUD() {
  if ($('humeVal')) $('humeVal').textContent = `${state.hume.toFixed(2)} Hm`;
  const hasBreach = state.breaches.length > 0;
  document.body.classList.toggle('breach-active', hasBreach || state.kclassLeft !== null);
  document.body.classList.toggle('hume-warp', state.hume < 0.72);

  if (state.hume <= 0.25 && state.kclassLeft === null && !state.gameOver) {
    state.kclassLeft = 20;
    sound.playAlarm();
    pushTicker('[CK 级现实重构预警] 休谟低于 0.25！20 秒内未稳住将导致站点毁灭！', 'warn');
  } else if (state.hume > 0.28 && state.kclassLeft !== null) {
    state.kclassLeft = null;
    pushTicker('[CK 级警报解除] 休谟已回升至安全线以上！', 'good');
  }

  const kb = $('kclassBanner');
  if (kb) kb.classList.toggle('show', state.kclassLeft !== null && !state.gameOver);
  if (state.kclassLeft !== null && $('kclassCountdown')) {
    $('kclassCountdown').textContent = `${Math.max(0, state.kclassLeft).toFixed(1)}s`;
  }
}

function renderContextStrip() {
  const strip = $('siteContextStrip');
  const txt = $('siteContextText');
  const acts = $('siteContextActions');
  if (!strip || !txt || !acts) return;

  strip.classList.remove('show', 'is-breach-alert');
  acts.innerHTML = '';

  if (state.pendingAnomaly) {
    const a = state.pendingAnomaly;
    const domLabel = DOMAIN_META[getAnomalyDomain(a)]?.label || '异常';
    strip.classList.add('show');
    txt.textContent = `待入舱收容：【${a.name}】（${a.tier} · ${domLabel}）— 请点击下方任意高亮的空收容室入驻！`;
    const autoBtn = document.createElement('button');
    autoBtn.className = 'btn btn-gold';
    autoBtn.textContent = '自动分配最佳收容室';
    autoBtn.addEventListener('click', () => autoPlacePendingAnomaly());
    acts.appendChild(autoBtn);
    return;
  }

  if (state.armedHandId) {
    const item = state.hand.find((h) => h.id === state.armedHandId);
    if (item) {
      strip.classList.add('show');
      const hint = item.protoId === 'sra' || item.protoId === 'faraday'
        ? '请点击任意楼层顶部【左翼/右翼设备槽】或该翼收容室进行安装！'
        : item.protoId === 'amnestics'
          ? '请点击任意收容室（稳度+1）、底部特工（回满SAN）或失控走廊（大幅压制突破）！'
          : item.protoId === 'mnestics'
            ? '点击右侧按钮或任意楼层，立刻释放全站青色显影脉冲锁定逆模因！'
            : item.kind === 'ego'
              ? '请点击底部任意【站点特工】为其穿戴 E.G.O 武装！'
              : '请点击目标区域部署！';
      txt.textContent = `已选中手牌【${item.name}】— ${hint}`;
      if (item.protoId === 'mnestics') {
        const pulseBtn = document.createElement('button');
        pulseBtn.className = 'btn btn-gold';
        pulseBtn.textContent = '立即释放全站显影脉冲';
        pulseBtn.addEventListener('click', () => triggerMnesticPulseFromHand(item.id));
        acts.appendChild(pulseBtn);
      }
      const cancelBtn = document.createElement('button');
      cancelBtn.className = 'btn';
      cancelBtn.textContent = '取消选中';
      cancelBtn.addEventListener('click', () => {
        state.armedHandId = null;
        renderAll();
      });
      acts.appendChild(cancelBtn);
      return;
    }
  }

  if (state.selectedStaffId) {
    const st = state.staff.find((s) => s.id === state.selectedStaffId && s.state !== 'dead');
    if (st) {
      strip.classList.add('show');
      txt.textContent = `已选中外勤【${st.name}】（位于 ${st.floor} · SAN ${Math.round(st.san)}/${st.maxSan}）— 点击任意收容室派遣巡检，或点击突破走廊派往镇压！`;
      const cancelBtn = document.createElement('button');
      cancelBtn.className = 'btn';
      cancelBtn.textContent = '取消选中';
      cancelBtn.addEventListener('click', () => {
        state.selectedStaffId = null;
        renderAll();
      });
      acts.appendChild(cancelBtn);
      return;
    }
  }

  if (state.breaches.length > 0) {
    strip.classList.add('show', 'is-breach-alert');
    const summary = state.breaches
      .map((b) => `${b.shortName}（${b.floor}${b.phase === 'chamber_bash' ? '撞门中' : '走廊失控'}${b.domain === 'antimeme' && !b.revealed ? '·隐身' : ''}）`)
      .join(' / ');
    txt.textContent = `收容突破警报（${state.breaches.length}/${SCP_ECONOMY.maxSimultaneousBreachesForNuke} 核爆阈值）：${summary}`;
    const dispatchBtn = document.createElement('button');
    dispatchBtn.className = 'btn btn-gold';
    dispatchBtn.textContent = '全员紧急出警镇压';
    dispatchBtn.addEventListener('click', () => dispatchBestResponseToBreach(state.breaches[0].id));
    acts.appendChild(dispatchBtn);
  }
}

/* =========================================================
   HAND, STAFF & PROCUREMENT HELPERS
   ========================================================= */
function addHandItem(spec) {
  const stackable = spec.kind === 'protocol' || spec.kind === 'pouch' || spec.kind === 'clue';
  if (stackable) {
    const existing = state.hand.find((h) => h.kind === spec.kind && h.protoId === spec.protoId && h.packId === spec.packId && h.name === spec.name);
    if (existing) {
      existing.count = (existing.count || 1) + (spec.count || 1);
      return existing;
    }
  }
  const created = { id: uid('hand'), count: 1, ...spec };
  state.hand.push(created);
  return created;
}

function consumeHandItem(handId) {
  const idx = state.hand.findIndex((h) => h.id === handId);
  if (idx === -1) return null;
  const item = state.hand[idx];
  if ((item.count || 1) > 1) {
    item.count -= 1;
  } else {
    state.hand.splice(idx, 1);
    if (state.armedHandId === handId) state.armedHandId = null;
  }
  return item;
}

function addStaffMember(kind, customName = null) {
  let name = customName;
  let tier = 'TETH';
  let maxSan = 100;
  if (kind === 'dclass') {
    state.dclassCounter += 1;
    name = name || `D 级小队 #${state.dclassCounter}`;
    tier = 'ZAYIN';
    maxSan = 60;
  } else if (kind === 'mtf') {
    name = name || `MTF 九尾狐 #${state.staff.filter((s) => s.kind === 'mtf').length + 1}`;
    tier = 'WAW';
    maxSan = 120;
  } else {
    const pick = SCP_ECONOMY.agentRoster[state.recruitCounter % SCP_ECONOMY.agentRoster.length];
    state.recruitCounter += 1;
    name = name || pick.name;
  }
  const unit = {
    id: uid('st'),
    name,
    kind,
    tier,
    san: maxSan,
    maxSan,
    equippedEgo: null,
    floor: 'G0',
    x: 18 + Math.random() * 64,
    facing: Math.random() > 0.5 ? 1 : -1,
    state: 'idle',
    targetFloor: null,
    targetX: null,
    targetChamberId: null,
    targetBreachId: null,
    blockedByGate: false,
    attackCd: 0,
  };
  state.staff.push(unit);
  return unit;
}

function restockPackShelf() {
  Object.values(PACK_DEFS).forEach((def) => {
    const unlocked = state.cycle >= (def.unlockCycle || 1);
    state.shelfStock[def.id] = unlocked ? (def.stockPerCycle || 1) : 0;
  });
}

function buyPackFromG0(packId) {
  const def = getPackDef(packId);
  if (state.cycle < (def.unlockCycle || 1)) {
    pushTicker(`【${def.short}】将于第 ${def.unlockCycle} 周期解锁调拨。`, 'info');
    return;
  }
  if ((state.shelfStock[packId] || 0) <= 0) {
    pushTicker(`【${def.short}】本周期调拨配额已用尽，下一周期自动补货。`, 'warn');
    return;
  }
  const cost = def.costFunds || 90;
  if (state.funds < cost) {
    pushTicker(`预算不足：调拨【${def.short}】需 ₵${cost}（当前 ₵${state.funds}）。`, 'warn');
    return;
  }
  state.funds -= cost;
  state.shelfStock[packId] -= 1;
  sound.playStamp();
  pushTicker(`[O5 调拨] 消耗 ₵${cost}，取出【${def.short}】—— 滑动或点击撕开封条！`, 'good');
  renderAll();
  openPackTearModal(packId);
}

function buyDirectProcurement(itemId) {
  const item = SCP_ECONOMY.procurementCatalog.find((x) => x.id === itemId);
  if (!item) return;
  if (item.reqTech && !state.unlockedTechs.has(item.reqTech)) {
    pushTicker(`【${item.label}】需先在科技树研发前置科技「${item.reqTech}」！`, 'info');
    openTechModal();
    return;
  }
  if (state.funds < item.cost) {
    pushTicker(`预算不足：采购【${item.label}】需要 ₵${item.cost}。`, 'warn');
    return;
  }
  state.funds -= item.cost;
  if (item.id === 'dclass') {
    addStaffMember('dclass');
    addStaffMember('dclass');
  } else if (item.id === 'agent') {
    addStaffMember('agent');
  } else if (item.id === 'mtf') {
    addStaffMember('mtf');
  } else if (item.kind === 'protocol') {
    const proto = PROTOCOLS.find((p) => p.id === item.protoId) || PROTOCOLS[0];
    addHandItem({
      kind: 'protocol',
      protoId: proto.id,
      tier: proto.id === 'mnestics' ? 'HE' : 'TETH',
      name: proto.name,
      subtitle: proto.id === 'sra'
        ? '安装至楼层翼区 · 休谟稳态场'
        : proto.id === 'faraday'
          ? '安装至楼层翼区 · 屏蔽模因'
          : proto.id === 'mnestics'
            ? '全站显影脉冲 · 锁定逆模因'
            : '回稳+1 / 满SAN / 压制突破',
      sigil: proto.icon,
      count: 1,
    });
  }
  sound.playStamp();
  pushTicker(`[明码直采] 花费 ₵${item.cost}，【${item.label}】已入列 G0 整备大厅！`, 'good');
  renderAll();
}

/* =========================================================
   3-TIER LOCKDOWN & FLOOR ACTIONS
   ========================================================= */
function toggleChamberDoorSeal(chamberId) {
  const found = findChamber(chamberId);
  if (!found) return;
  const { chamber } = found;
  if (chamber.doorBroken) {
    if (state.funds < CHAMBER_DOOR_REPAIR_COST) {
      pushTicker(`预算不足：抢修 ${chamber.id} 气密门需 ₵${CHAMBER_DOOR_REPAIR_COST}。`, 'warn');
      return;
    }
    state.funds -= CHAMBER_DOOR_REPAIR_COST;
    chamber.doorBroken = false;
    chamber.doorHp = chamber.doorMaxHp;
    chamber.doorSealed = true;
    sound.playStamp();
    pushTicker(`[单室门抢修] ${chamber.id} 重型气密门已焊复并锁闭！`, 'good');
    renderAll();
    return;
  }
  chamber.doorSealed = !chamber.doorSealed;
  sound.playStamp();
  pushTicker(
    chamber.doorSealed
      ? `[一级封锁] ${chamber.id} 单室气密门已锁闭（突破时需撞碎舱门才可逃入走廊）。`
      : `[门禁开启] ${chamber.id} 单室气密门已解锁。`,
    'info',
  );
  renderAll();
}

function toggleBulkheadGate(floorCode, side) {
  const floor = getFloor(floorCode);
  const gate = floor?.bulkheads?.[side];
  if (!gate) return;
  const sideLabel = side === 'left' ? '左翼' : '右翼';
  if (gate.broken) {
    if (state.funds < BULKHEAD_REPAIR_COST) {
      pushTicker(`预算不足：抢修 ${floorCode} ${sideLabel}防爆闸需 ₵${BULKHEAD_REPAIR_COST}。`, 'warn');
      return;
    }
    state.funds -= BULKHEAD_REPAIR_COST;
    gate.broken = false;
    gate.hp = gate.maxHp;
    gate.closed = true;
    sound.playStamp();
    pushTicker(`[走廊闸抢修] ${floorCode} ${sideLabel}防爆闸已修复并落下！`, 'good');
    renderAll();
    return;
  }
  gate.closed = !gate.closed;
  sound.playStamp();
  pushTicker(
    gate.closed
      ? `[二级封锁] ${floorCode} ${sideLabel}走廊防爆闸已落下！物理阻断该侧走廊与电梯井通行。`
      : `[走廊开启] ${floorCode} ${sideLabel}走廊防爆闸已升起。`,
    gate.closed ? 'good' : 'info',
  );
  renderAll();
}

function activateElevatorLockdown(floorCode) {
  const floor = getFloor(floorCode);
  if (!floor || floor.elevatorLockLeft > 0) return;
  const cost = SCP_ECONOMY.lockdownCost;
  if (state.funds < cost) {
    pushTicker(`预算不足：启动 ${floorCode} 电梯井熔断封锁需 ₵${cost}。`, 'warn');
    return;
  }
  state.funds -= cost;
  floor.elevatorLockLeft = 20;
  sound.playStamp();
  pushTicker(`[三级封层] ${floorCode} 电梯井防爆闸已落下（20s）！彻底阻断异常抢夺电梯跨层扩散（期间人员也无法进出本层电梯）。`, 'good');
  renderAll();
}

function upgradeOrRepairFloor(floorCode) {
  const floor = getFloor(floorCode);
  if (!floor) return;
  if (floor.damaged) {
    const cost = SCP_ECONOMY.repairWingCost;
    if (state.funds < cost) {
      pushTicker(`预算不足：抢修 ${floorCode} 结构需 ₵${cost}。`, 'warn');
      return;
    }
    state.funds -= cost;
    floor.damaged = false;
    sound.playStamp();
    pushTicker(`[楼层抢修] ${floorCode} 结构与屏蔽系统已恢复正常！`, 'good');
    renderAll();
    return;
  }
  const techMods = getCurrentTechMods();
  if (!techMods.canUpgradeWings) {
    pushTicker('请先在【科技树】研发「F1 · 翼区工程强化」再升级地下收容层！', 'info');
    openTechModal();
    return;
  }
  const mapKey = floorCode === 'B2' ? 'B2' : 'B1';
  const upgDef = SCP_ECONOMY.wingUpgrades[mapKey]?.[floor.level];
  if (!upgDef || !upgDef.upgradeCost) return;
  if (state.funds < upgDef.upgradeCost) {
    pushTicker(`预算不足：升级 ${floorCode} 需 ₵${upgDef.upgradeCost}。`, 'warn');
    return;
  }
  state.funds -= upgDef.upgradeCost;
  floor.level += 1;
  sound.playUnlock();
  pushTicker(`[设施强化] ${floorCode} 已升级至 Lv.${floor.level}！`, 'good');
  renderAll();
}

function unlockAbyssFloorB3() {
  const b3 = getFloor('B3');
  if (!b3 || b3.unlocked) return;
  if (state.funds < B3_UNLOCK_COST) {
    pushTicker(`预算不足：施工扩建 B3 极危深渊层需 ₵${B3_UNLOCK_COST}。`, 'warn');
    return;
  }
  state.funds -= B3_UNLOCK_COST;
  b3.unlocked = true;
  sound.playReveal('HE');
  pushTicker('[深层扩建完工] B3 极危深渊收容层（-90m）已通电启用！WAW/ALEPH 收容津贴 +25%，配备重型气密门！', 'good');
  renderAll();
}

function handleFloorEquipmentClick(floorCode, side) {
  const floor = getFloor(floorCode);
  if (!floor || !floor.equipment) return;
  const cur = floor.equipment[side];

  // If armed with SRA or Faraday, install onto this wing!
  if (state.armedHandId) {
    const item = state.hand.find((h) => h.id === state.armedHandId);
    if (item && (item.protoId === 'sra' || item.protoId === 'faraday')) {
      consumeHandItem(item.id);
      floor.equipment[side] = { protoId: item.protoId, name: item.name, damaged: false };
      sound.playStamp();
      pushTicker(`[设备安装] 已将【${item.name}】部署至 ${floorCode} ${side === 'left' ? '左翼' : '右翼'}，覆盖该翼全部收容室！`, 'good');
      renderAll();
      return;
    }
  }

  // If existing equipment is damaged, click to repair!
  if (cur && cur.damaged) {
    const cost = SCP_ECONOMY.repairEquipmentCost;
    if (state.funds < cost) {
      pushTicker(`预算不足：抢修【${cur.name}】需 ₵${cost}。`, 'warn');
      return;
    }
    state.funds -= cost;
    cur.damaged = false;
    sound.playStamp();
    pushTicker(`[设备抢修] ${floorCode} ${side === 'left' ? '左翼' : '右翼'}的【${cur.name}】已恢复上线！`, 'good');
    renderAll();
  }
}

/* =========================================================
   ANOMALY PLACEMENT & FIELDWORK DISPATCH
   ========================================================= */
function placePendingAnomalyInChamber(chamberId) {
  if (!state.pendingAnomaly) return;
  const found = findChamber(chamberId);
  if (!found || found.chamber.anomaly) return;
  const anom = state.pendingAnomaly;
  state.pendingAnomaly = null;
  found.chamber.anomaly = {
    code: anom.code,
    name: anom.name,
    tier: anom.tier,
    level: 1,
    anomalyData: structuredClone(anom),
    antimemeState: null,
  };
  found.chamber.doorBroken = false;
  found.chamber.doorHp = found.chamber.doorMaxHp;
  recordAnomalyCodex(anom.code);
  sound.playStamp();
  pushTicker(`[入舱收容] ${anom.name} 已正式收容进 ${chamberId} 收容室！`, 'good');
  renderAll();
}

function autoPlacePendingAnomaly() {
  if (!state.pendingAnomaly) return;
  const anom = state.pendingAnomaly;
  const preferB2 = anom.metaTrait === 'memetic' || anom.tier === 'WAW' || anom.tier === 'ALEPH';
  const order = preferB2 ? ['B2', 'B3', 'B1'] : ['B1', 'B2', 'B3'];
  for (const code of order) {
    const f = getFloor(code);
    if (!f || !f.unlocked) continue;
    const empty = f.chambers.find((c) => !c.anomaly);
    if (empty) {
      placePendingAnomalyInChamber(empty.id);
      return;
    }
  }
  pushTicker('当前已开放楼层暂无空收容室！请扩建 B3 深渊层，或在【研究/外交】中将低阶异常转交 O5 腾出舱位。', 'warn');
}

function receiveAnomalyIntoSite(anom) {
  recordAnomalyCodex(anom.code);
  // Check if duplicate already contained -> auto ascend Lv+1!
  for (const { chamber } of getAllOccupiedChambers()) {
    if (chamber.anomaly.code === anom.code) {
      chamber.anomaly.level = (chamber.anomaly.level || 1) + 1;
      chamber.anomaly.anomalyData.maxStability += 1;
      chamber.anomaly.anomalyData.stability = chamber.anomaly.anomalyData.maxStability;
      touchAntimemeCard(chamber.anomaly);
      sound.playUnlock();
      pushTicker(`[收容升阶] 重复接管 ${anom.name}！${chamber.id} 异常升格为 Lv.${chamber.anomaly.level}（津贴 +30%、稳度上限 +1）！`, 'good');
      renderAll();
      return;
    }
  }
  const hasEmpty = state.floors.some((f) => f.unlocked && f.chambers.some((c) => !c.anomaly));
  if (!hasEmpty) {
    state.funds += 110;
    pushTicker(`[满舱转交] 所有收容室已满，总部自动接管 ${anom.name} 并拨付代管津贴 +₵110！`, 'info');
    renderAll();
    return;
  }
  state.pendingAnomaly = structuredClone(anom);
  renderAll();
}

function pickBestStaffForFieldwork(chamberFloorCode) {
  if (state.selectedStaffId) {
    const picked = state.staff.find((s) => s.id === state.selectedStaffId && s.state === 'idle');
    if (picked) return picked;
  }
  const idle = state.staff.filter((s) => s.state === 'idle');
  if (idle.length === 0) return null;
  const score = (s) => {
    let sc = s.kind === 'agent' ? 50 : s.kind === 'mtf' ? 35 : 20;
    if (s.equippedEgo) sc += 25;
    if (s.floor === chamberFloorCode) sc += 15;
    sc += (s.san / (s.maxSan || 100)) * 20;
    return sc;
  };
  return idle.sort((a, b) => score(b) - score(a))[0];
}

function dispatchFieldworkToChamber(chamberId) {
  const found = findChamber(chamberId);
  if (!found || !found.chamber.anomaly) return;
  const { floor, chamber } = found;
  if (chamber.anomaly.anomalyData.breached) {
    pushTicker(`${chamber.id} 异常已突破收容，请直接派兵往走廊镇压！`, 'warn');
    return;
  }
  if (isChamberAntimemeCloaked(chamber)) {
    pushTicker(`[认知盲区] ${chamber.id} 逆模因已隐身，请先使用【W级记忆强化剂】显影后再巡检！`, 'warn');
    return;
  }
  if (chamber.fieldwork) {
    pushTicker(`${chamber.id} 正在进行现场巡检中。`, 'info');
    return;
  }
  // Check if another staff is already en route to this chamber
  const enRoute = state.staff.find((s) => s.targetChamberId === chamberId && s.state !== 'dead');
  if (enRoute) {
    pushTicker(`${enRoute.name} 已在前往 ${chamber.id} 巡检途中。`, 'info');
    return;
  }
  const worker = pickBestStaffForFieldwork(floor.code);
  if (!worker) {
    pushTicker('当前暂无空闲外勤人员！请等待巡检完成、将休养室人员归队或在 G0 采购人员。', 'warn');
    return;
  }
  state.selectedStaffId = null;
  worker.targetFloor = floor.code;
  worker.targetX = chamber.doorX;
  worker.targetChamberId = chamber.id;
  worker.targetBreachId = null;
  worker.blockedByGate = false;
  worker.state = 'moving';
  sound.playClick();
  pushTicker(`[派遣巡检] ${worker.name} 正前往 ${chamber.id}（${chamber.anomaly.name}）开展现场观测！`, 'info');
  renderAll();
}

function dispatchBestResponseToBreach(breachId, explicitStaffId = null) {
  const breach = state.breaches.find((b) => b.id === breachId);
  if (!breach) return;
  if (breach.domain === 'antimeme' && !breach.revealed) {
    const mn = state.hand.find((h) => h.protoId === 'mnestics');
    if (mn) {
      triggerMnesticPulseFromHand(mn.id);
      return;
    }
    pushTicker('[逆模因隐身拦截] 无法锁定目标！请先在 G0 采购并释放【W级记忆强化剂】显影脉冲！', 'warn');
    return;
  }

  let units = [];
  if (explicitStaffId) {
    const u = state.staff.find((s) => s.id === explicitStaffId && s.state !== 'dead' && s.state !== 'resting');
    if (u) units = [u];
  } else {
    // Dispatch up to 2 best available combat units!
    const rank = (s) => (s.kind === 'mtf' ? 100 : s.equippedEgo ? 85 : s.kind === 'agent' ? 60 : 25);
    units = state.staff
      .filter((s) => s.state === 'idle' || (s.state === 'moving' && !s.targetBreachId))
      .sort((a, b) => rank(b) - rank(a))
      .slice(0, 2);
  }

  if (units.length === 0) {
    pushTicker('暂无空闲战斗人员可出警！请在 G0 采购栏紧急征召或先落下防爆闸拖延！', 'warn');
    return;
  }

  units.forEach((u) => {
    u.targetFloor = breach.floor;
    u.targetX = breach.x;
    u.targetBreachId = breach.id;
    u.targetChamberId = null;
    u.blockedByGate = false;
    u.state = 'moving';
  });
  state.selectedStaffId = null;
  sound.playStamp();
  pushTicker(`[紧急出警] ${units.map((u) => u.name).join('、')} 正奔赴 ${breach.floor} 走廊拦截【${breach.shortName}】！`, 'warn');
  renderAll();
}

function sendStaffToRest(staffId) {
  if (state.restBay.damaged) {
    pushTicker('G0 心理休养舱断电受损，请先抢修供电！', 'warn');
    return;
  }
  if (state.restBay.staffId) {
    pushTicker('心理休养舱已满，请先让当前特工归队。', 'info');
    return;
  }
  const st = state.staff.find((s) => s.id === staffId && s.state !== 'dead' && s.state !== 'fieldwork');
  if (!st) return;
  st.state = 'resting';
  st.floor = 'G0';
  st.x = 76;
  st.targetFloor = null;
  st.targetChamberId = null;
  st.targetBreachId = null;
  state.restBay.staffId = st.id;
  if (state.selectedStaffId === st.id) state.selectedStaffId = null;
  sound.playStamp();
  pushTicker(`[轮休恢复] ${st.name} 已进入 G0 心理休养舱恢复理智。`, 'info');
  renderAll();
}

function ejectStaffFromRest() {
  if (!state.restBay.staffId) return;
  const st = state.staff.find((s) => s.id === state.restBay.staffId);
  if (st && st.state === 'resting') {
    st.state = 'idle';
    st.floor = 'G0';
    st.x = 64;
  }
  state.restBay.staffId = null;
  sound.playClick();
  renderAll();
}

function repairRestBay() {
  if (!state.restBay.damaged) return;
  const cost = SCP_ECONOMY.repairRestBayCost;
  if (state.funds < cost) {
    pushTicker(`预算不足：抢修心理休养舱供电需 ₵${cost}。`, 'warn');
    return;
  }
  state.funds -= cost;
  state.restBay.damaged = false;
  sound.playStamp();
  pushTicker('[设施抢修] G0 心理休养舱供电已恢复！', 'good');
  renderAll();
}

/* =========================================================
   HAND CARD DEPLOYMENT (AMNESTICS / MNESTICS / E.G.O / EQUIPMENT)
   ========================================================= */
function triggerMnesticPulseFromHand(handId) {
  const consumed = consumeHandItem(handId);
  if (!consumed) return;
  sound.playMnesticPulse();
  state.floors.forEach((f) => {
    if (f.unlocked) pushCorridorFx(f.code, { type: 'sonar', duration: 950 });
  });

  const lockCycles = ANTIMEME_CONFIG.mnesticPulseLockCycles * (getCurrentTechMods().mnesticLockMult || 1);
  let revealedChambers = 0;
  let revealedBreaches = 0;
  getAllOccupiedChambers().forEach(({ chamber }) => {
    if (chamber.anomaly.anomalyData?.metaTrait === 'antimeme') {
      touchAntimemeCard(chamber.anomaly);
      chamber.anomaly.antimemeState.mnesticLockCycles = lockCycles;
      revealedChambers += 1;
    }
  });
  state.breaches.forEach((b) => {
    if (b.domain === 'antimeme' && !b.revealed) {
      b.revealed = true;
      revealedBreaches += 1;
    }
  });
  recordDiscovery('work_mnestics_antimeme', 'W级记忆强化剂显影锁定逆模因');
  if (revealedBreaches > 0) {
    pushTicker(`[W级显影脉冲] 青色声呐波扫过全站各层！强制显形 ${revealedBreaches} 处隐身逆模因突破，立刻出警围剿！`, 'good');
  } else if (revealedChambers > 0) {
    pushTicker(`[W级显影脉冲] 已为 ${revealedChambers} 间逆模因收容室注入抗遗忘锚定（${lockCycles} 周期）！`, 'good');
  } else {
    pushTicker('[W级显影脉冲] 全站各层扫描完毕，未发现隐身逆模因信号。', 'info');
  }
  renderAll();
}

function applyArmedHandToChamber(chamberId) {
  const item = state.hand.find((h) => h.id === state.armedHandId);
  const found = findChamber(chamberId);
  if (!item || !found) return false;
  const { floor, chamber } = found;

  if (item.protoId === 'sra' || item.protoId === 'faraday') {
    handleFloorEquipmentClick(floor.code, chamber.wingSide);
    return true;
  }
  if (item.protoId === 'amnestics' && chamber.anomaly && !chamber.anomaly.anomalyData.breached) {
    consumeHandItem(item.id);
    const ad = chamber.anomaly.anomalyData;
    ad.stability = Math.min(ad.maxStability, ad.stability + 1);
    recordDiscovery('work_safe_amnestics', '记忆删除剂紧急稳控异常');
    sound.playUnlock();
    pushTicker(`[记忆清洗] 对 ${chamber.id} 注入 A级记忆删除剂，稳定度恢复至 ${ad.stability}/${ad.maxStability}！`, 'good');
    renderAll();
    return true;
  }
  if (item.protoId === 'mnestics') {
    triggerMnesticPulseFromHand(item.id);
    return true;
  }
  return false;
}

function applyArmedHandToStaff(staffId) {
  const item = state.hand.find((h) => h.id === state.armedHandId);
  const st = state.staff.find((s) => s.id === staffId && s.state !== 'dead');
  if (!item || !st) return false;

  if (item.protoId === 'amnestics') {
    consumeHandItem(item.id);
    st.san = st.maxSan;
    sound.playUnlock();
    pushTicker(`[创伤清洗] ${st.name} 服用 A级记忆删除剂，理智瞬间回满！`, 'good');
    renderAll();
    return true;
  }
  if (item.kind === 'ego') {
    if (!getCurrentTechMods().canEquipEgo) {
      pushTicker('请先在【科技树】研发「C2 · 异常逆向 E.G.O 穿戴」再武装特工！', 'info');
      openTechModal();
      return true;
    }
    consumeHandItem(item.id);
    st.equippedEgo = item.name.replace(/^E\.G\.O\s*·\s*/, '');
    recordDiscovery('work_with_ego', '特工穿戴逆向 E.G.O 武装');
    sound.playReveal('WAW');
    pushTicker(`[E.G.O 武装] ${st.name} 穿戴了【${st.equippedEgo}】！巡检 +50%、SAN 损耗减半、高危镇压免伤！`, 'good');
    renderAll();
    return true;
  }
  return false;
}

/* =========================================================
   PHYSICAL SIMULATION: WALKING, ELEVATOR, FIELDWORK & BREACHES
   ========================================================= */
function isPathBlockedByBulkhead(floor, x1, x2) {
  if (!floor?.bulkheads) return false;
  const lo = Math.min(x1, x2);
  const hi = Math.max(x1, x2);
  if (floor.bulkheads.left.closed && !floor.bulkheads.left.broken && lo < 43.5 && hi > 43.5) return 'left';
  if (floor.bulkheads.right.closed && !floor.bulkheads.right.broken && lo < 56.5 && hi > 56.5) return 'right';
  return false;
}

function stepPersonnelAndElevator(simDt) {
  let dirty = false;
  const elev = state.elevator;

  // 1. Move Elevator Cab toward highest priority caller/rider
  const riders = state.staff.filter((s) => s.state === 'elevator_ride');
  const waiters = state.staff.filter((s) => s.state === 'elevator_wait');
  elev.riders = riders.length;

  let desiredFloorIdx = elev.targetFloorIdx;
  if (riders.length > 0) {
    desiredFloorIdx = getFloor(riders[0].targetFloor)?.index ?? 0;
  } else if (waiters.length > 0) {
    desiredFloorIdx = getFloor(waiters[0].floor)?.index ?? 0;
  }
  elev.targetFloorIdx = desiredFloorIdx;

  const elevDiff = desiredFloorIdx - elev.currentFloorPos;
  if (Math.abs(elevDiff) > 0.02) {
    const step = Math.sign(elevDiff) * Math.min(Math.abs(elevDiff), 2.3 * simDt);
    elev.currentFloorPos += step;
  } else {
    elev.currentFloorPos = desiredFloorIdx;
    const curFloor = getFloorByIndex(desiredFloorIdx);
    // Disembark riders whose destination is this floor (if elevator isn't locked down!)
    riders.forEach((r) => {
      if (r.targetFloor === curFloor?.code && curFloor.elevatorLockLeft <= 0) {
        r.floor = curFloor.code;
        r.x = 50;
        r.state = 'moving';
        r.blockedByGate = false;
        dirty = true;
      }
    });
    // Board waiters on this floor (if elevator isn't locked down!)
    waiters.forEach((w) => {
      const destF = getFloor(w.targetFloor);
      if (w.floor === curFloor?.code && curFloor.elevatorLockLeft <= 0 && (!destF || destF.elevatorLockLeft <= 0)) {
        w.state = 'elevator_ride';
        w.blockedByGate = false;
        dirty = true;
      } else if (w.floor === curFloor?.code) {
        w.blockedByGate = true;
      }
    });
  }

  // 2. Step each living staff member
  state.staff.forEach((st) => {
    if (st.state === 'dead' || st.state === 'resting' || st.state === 'fieldwork' || st.state === 'elevator_ride') return;
    if (st.attackCd > 0) st.attackCd = Math.max(0, st.attackCd - simDt);

    // If targeting a breach, dynamically track its floor & x!
    if (st.targetBreachId) {
      const br = state.breaches.find((b) => b.id === st.targetBreachId);
      if (!br || (br.domain === 'antimeme' && !br.revealed)) {
        st.targetBreachId = null;
        st.state = 'idle';
        dirty = true;
        return;
      }
      st.targetFloor = br.floor;
      st.targetX = br.x;
    }

    if (st.state === 'moving') {
      const curFloor = getFloor(st.floor);
      if (!curFloor) return;
      const needElevator = st.targetFloor && st.targetFloor !== st.floor;
      const goalX = needElevator ? 50 : (st.targetX ?? 50);

      // Combat engagement check if on same floor as target breach
      if (st.targetBreachId && !needElevator) {
        const br = state.breaches.find((b) => b.id === st.targetBreachId);
        if (br && !isPathBlockedByBulkhead(curFloor, st.x, br.x) && Math.abs(st.x - br.x) <= 13) {
          st.facing = br.x >= st.x ? 1 : -1;
          st.blockedByGate = false;
          engageBreachCombat(st, br, simDt);
          return;
        }
      }

      const dist = goalX - st.x;
      if (Math.abs(dist) > 1.4) {
        const speed = st.kind === 'mtf' ? 28 : st.equippedEgo ? 25 : 21;
        const nextX = st.x + Math.sign(dist) * Math.min(Math.abs(dist), speed * simDt);
        const blocked = isPathBlockedByBulkhead(curFloor, st.x, nextX);
        if (blocked) {
          st.blockedByGate = true;
          return;
        }
        st.blockedByGate = false;
        st.facing = dist >= 0 ? 1 : -1;
        st.x = nextX;
        return;
      }

      // Reached goalX!
      st.x = goalX;
      if (needElevator) {
        if (curFloor.elevatorLockLeft > 0) {
          st.blockedByGate = true;
          return;
        }
        st.state = 'elevator_wait';
        dirty = true;
        return;
      }

      // Arrived at target Chamber for Fieldwork!
      if (st.targetChamberId) {
        const found = findChamber(st.targetChamberId);
        if (found && found.chamber.anomaly && !found.chamber.anomaly.anomalyData.breached && !found.chamber.fieldwork) {
          const { floor, chamber } = found;
          const b1Speed = floor.code === 'B1' && !floor.damaged
            ? (SCP_ECONOMY.wingUpgrades.B1[floor.level]?.fieldworkSpeedMult || 1.2)
            : 1.0;
          const egoSpeed = st.equippedEgo ? 1.5 : 1.0;
          const duration = Math.max(2.4, SCP_ECONOMY.fieldworkDurationSec / (b1Speed * egoSpeed));
          chamber.fieldwork = {
            staffId: st.id,
            staffName: st.name,
            elapsed: 0,
            duration,
          };
          touchAntimemeCard(chamber.anomaly);
          st.state = 'fieldwork';
          sound.playStamp();
          dirty = true;
        } else {
          st.targetChamberId = null;
          st.state = 'idle';
          dirty = true;
        }
      } else if (!st.targetBreachId) {
        st.state = 'idle';
        dirty = true;
      }
    }
  });

  // 3. Step active Chamber Fieldworks
  state.floors.forEach((floor) => {
    floor.chambers.forEach((ch) => {
      if (!ch.fieldwork) return;
      ch.fieldwork.elapsed += simDt;
      const fill = document.querySelector(`[data-ch-fw="${ch.id}"]`);
      const txt = document.querySelector(`[data-ch-fw-rem="${ch.id}"]`);
      if (fill) fill.style.width = `${Math.min(100, (ch.fieldwork.elapsed / ch.fieldwork.duration) * 100).toFixed(1)}%`;
      if (txt) txt.textContent = `${Math.max(0, ch.fieldwork.duration - ch.fieldwork.elapsed).toFixed(1)}s`;
      if (ch.fieldwork.elapsed >= ch.fieldwork.duration) {
        const fw = ch.fieldwork;
        ch.fieldwork = null;
        completeChamberFieldwork(floor, ch, fw);
        dirty = true;
      }
    });
  });

  // 4. Step Rest Bay SAN Recovery
  if (state.restBay.staffId && !state.restBay.damaged) {
    const st = state.staff.find((s) => s.id === state.restBay.staffId);
    if (st && st.san < st.maxSan) {
      const rate = getCurrentTechMods().restRatePerSec || 15;
      st.san = Math.min(st.maxSan, st.san + rate * simDt);
      if (st.san >= st.maxSan) {
        sound.playUnlock();
        pushTicker(`[休养完毕] ${st.name} 理智已恢复至 100%，可点击归队！`, 'good');
        dirty = true;
      }
    }
  }

  // 5. Step Floor Elevator Lockdowns
  state.floors.forEach((f) => {
    if (f.elevatorLockLeft > 0) {
      f.elevatorLockLeft = Math.max(0, f.elevatorLockLeft - simDt);
      if (f.elevatorLockLeft === 0) {
        pushTicker(`[封层解除] ${f.code} 电梯井防爆闸已自动升起。`, 'info');
        dirty = true;
      }
    }
  });

  if (dirty) renderAll();
}

function completeChamberFieldwork(floor, chamber, fw) {
  const worker = state.staff.find((s) => s.id === fw.staffId);
  if (worker && worker.state !== 'dead') {
    worker.state = 'idle';
    worker.targetChamberId = null;
    worker.floor = floor.code;
    worker.x = chamber.doorX;
  }
  if (!chamber.anomaly) return;

  const ad = chamber.anomaly.anomalyData;
  const domain = getAnomalyDomain(ad);
  const domLabel = DOMAIN_META[domain]?.short || '异常';
  const techMods = getCurrentTechMods();

  if (!ad.breached && ad.stability < ad.maxStability) {
    ad.stability = Math.min(ad.maxStability, ad.stability + 1);
  }

  const hidden = ad.rules.find((r) => !r.revealed);
  if (hidden) {
    hidden.revealed = true;
    ad.observation = Math.min(3, ad.observation + 1);
    const grant = SCP_ECONOMY.tierDecryptGrant[ad.tier] || 60;
    state.funds += grant;
    state.insights[domain] = (state.insights[domain] || 0) + 1;
    sound.playReveal(ad.tier);
    pushTicker(`[解密拨款] ${fw.staffName} 揭开 ${chamber.id}（${ad.name}）黑条（${ad.observation}/3），获 +₵${grant} 与【${domLabel}洞察 +1】！`, 'good');
  } else {
    const grant = SCP_ECONOMY.tierMaintGrant[ad.tier] || 24;
    state.funds += grant;
    if (Math.random() < 0.35) state.insights[domain] = (state.insights[domain] || 0) + 1;
    sound.playClick();
    pushTicker(`[巡检完成] ${fw.staffName} 稳固了 ${chamber.id}（${ad.name}），获维护拨款 +₵${grant}。`, 'good');
  }

  if (worker) {
    const b2SanMult = floor.code === 'B2' && !floor.damaged
      ? (SCP_ECONOMY.wingUpgrades.B2[floor.level]?.sanMult || 0.85)
      : 1.0;
    const sraSanMult = isChamberSraCovered(floor, chamber) ? 0.72 : 1.0;
    const egoSanMult = worker.equippedEgo ? 0.5 : 1.0;
    const rawDrain = SCP_ECONOMY.tierFieldSanDrain[ad.tier] || 14;
    const drain = Math.max(3, Math.round(rawDrain * techMods.sanDrainMult * b2SanMult * sraSanMult * egoSanMult));
    worker.san = Math.max(0, worker.san - drain);
    if (worker.san <= 0) {
      sound.playAlarm();
      pushTicker(`[理智崩溃] ${worker.name} 在 ${chamber.id} 巡检时 SAN 归零！请送回 G0 休养舱（稳度 -2）！`, 'warn');
      adjustChamberStability(floor, chamber, -2, '特工巡检理智崩溃');
    }
  }
}

/* =========================================================
   PHYSICAL MULTI-STAGE BREACH ENGINE (DOOR -> CORRIDOR -> ELEVATOR)
   ========================================================= */
function adjustChamberStability(floor, chamber, delta, reason = '') {
  if (!chamber?.anomaly) return;
  const ad = chamber.anomaly.anomalyData;
  if (ad.breached) return;

  const techMods = getCurrentTechMods();
  if (delta < 0 && ad.stability + delta <= 1 && ad.stability >= 1 && techMods.autoWarningLock && !state.warningLockedThisCycle.has(chamber.id)) {
    state.warningLockedThisCycle.add(chamber.id);
    ad.stability = Math.max(1, ad.stability);
    sound.playUnlock();
    pushTicker(`[F3 自动化预警锁] 紧急拦截了 ${chamber.id}（${ad.name}）的掉稳冲击！`, 'good');
    renderAll();
    return;
  }

  const prev = ad.stability;
  ad.stability = Math.max(0, Math.min(ad.maxStability, ad.stability + delta));
  if (ad.stability === prev) return;

  if (delta < 0 && ad.stability === 1) {
    sound.playMemeticGlitch();
    pushTicker(`[收容危急] ${chamber.id}（${ad.name}）稳度跌至 1/${ad.maxStability}（${reason || '收容波动'}），建议立刻封门或派人巡检！`, 'warn');
  } else if (ad.stability <= 0) {
    triggerChamberBreach(floor, chamber, reason || '稳定度归零');
    return;
  }
  renderAll();
}

function triggerChamberBreach(floor, chamber, reason = '') {
  if (state.gameOver || !chamber?.anomaly) return;
  if (state.breaches.some((b) => b.originChamberId === chamber.id)) return;

  // Cancel active fieldwork (worker knocked back injured)
  if (chamber.fieldwork) {
    const w = state.staff.find((s) => s.id === chamber.fieldwork.staffId);
    if (w) {
      w.state = 'idle';
      w.san = Math.max(0, w.san - 25);
      w.floor = floor.code;
      w.x = chamber.doorX;
      w.targetChamberId = null;
    }
    chamber.fieldwork = null;
  }

  const ad = chamber.anomaly.anomalyData;
  const domain = getAnomalyDomain(ad);
  ad.breached = true;
  ad.stability = 0;

  const fine = SCP_ECONOMY.tierBreachFine[ad.tier] || 45;
  state.funds = Math.max(0, state.funds - fine);
  state.hume = Math.max(0.05, state.hume - 0.12);

  // If Chamber Airlock Door is sealed & unbroken, anomaly starts in 'chamber_bash' phase!
  const trappedInside = Boolean(chamber.doorSealed && !chamber.doorBroken && chamber.doorHp > 0);
  if (!trappedInside) {
    chamber.doorBroken = true;
    chamber.doorHp = 0;
  }

  const breach = {
    id: uid('br'),
    originChamberId: chamber.id,
    originFloor: floor.code,
    floor: floor.code,
    x: chamber.doorX,
    dir: chamber.wingSide === 'left' ? 1 : -1,
    domain,
    tier: ad.tier,
    sprite: ad.sprite,
    shortName: ad.name.slice(0, 5),
    phase: trappedInside ? 'chamber_bash' : 'corridor',
    revealed: domain !== 'antimeme',
    suppressProgress: 0,
    abilityCd: 4.5,
    elevatorCd: 4.0,
    bashSparkCd: 0,
  };
  state.breaches.push(breach);

  sound.playAlarm();
  pushCorridorFx(floor.code, { type: 'sparks', x: chamber.doorX, duration: 550 });
  eventBus.emit('breach', { chamber, breach, reason });
  pushTicker(
    trappedInside
      ? `[收容突破 · 气密门阻截!] ${chamber.id}（${ad.name}）正在狂暴撞击封锁气密门！快落下走廊防爆闸或派兵守门！（罚金 -₵${fine}）`
      : `[收容突破 · 破门冲入走廊!] ${chamber.id}（${ad.name}）已冲入 ${floor.code} 走廊！（罚金 -₵${fine}，${domain === 'antimeme' ? '已隐身，需W级显影脉冲!' : '快落闸封锁并出警!'}）`,
    'warn',
  );

  if (state.breaches.length >= SCP_ECONOMY.maxSimultaneousBreachesForNuke) {
    triggerGameOver('nuke');
    return;
  }
  renderAll();
}

function engageBreachCombat(actor, breach, simDt) {
  const isHighRisk = breach.tier === 'WAW' || breach.tier === 'ALEPH';
  const techMods = getCurrentTechMods();

  // Visual suppression beam every 0.45s
  if (actor.attackCd <= 0) {
    actor.attackCd = 0.45;
    pushCorridorFx(breach.floor, {
      type: 'beam',
      x1: actor.x,
      x2: breach.x,
      color: actor.kind === 'mtf' ? '#68e8f5' : actor.equippedEgo ? '#f1c253' : '#f4d9a6',
      width: actor.kind === 'mtf' ? 3 : 2,
      duration: 240,
    });
  }

  // Suppression DPS & Staff SAN / Casualty Risk
  let supDps = 15;
  let sanDps = isHighRisk ? 14 : 7;
  if (actor.kind === 'mtf') {
    supDps = 28;
    sanDps = techMods.mtfImmuneCasualty ? 3 : 6;
  } else if (actor.equippedEgo) {
    supDps = 24;
    sanDps = 5;
  } else if (actor.kind === 'dclass') {
    supDps = isHighRisk ? 4 : 13;
    sanDps = isHighRisk ? 16 : 11;
    // D-Class pins monster briefly
    breach._pinned = true;
  }

  breach.suppressProgress = Math.min(100, breach.suppressProgress + supDps * simDt);
  actor.san = Math.max(0, actor.san - sanDps * simDt);

  if (actor.san <= 0) {
    if (actor.kind === 'dclass') {
      actor.state = 'dead';
      sound.playAlarm();
      pushTicker(`[D 级战损] ${actor.name} 在 ${breach.floor} 走廊阻挡 ${breach.shortName} 时牺牲！`, 'warn');
      checkStaffWipeDefeat();
      renderAll();
      return;
    }
    if (actor.kind === 'agent' && !actor.equippedEgo && isHighRisk) {
      actor.state = 'dead';
      sound.playAlarm();
      pushTicker(`[惨烈战损 MIA] 无 E.G.O 护甲的普通特工 ${actor.name} 在强压高危 ${breach.shortName} 时阵亡！`, 'warn');
      checkStaffWipeDefeat();
      renderAll();
      return;
    }
    // Survives injured & retreats to G0
    actor.targetBreachId = null;
    actor.targetFloor = 'G0';
    actor.targetX = 76;
    actor.state = 'moving';
    pushTicker(`[重伤撤退] ${actor.name} 理智归零，正在撤往 G0 心理休养舱！`, 'warn');
    renderAll();
    return;
  }

  if (breach.suppressProgress >= 100) {
    completeBreachSuppression(breach);
  }
}

function completeBreachSuppression(breach) {
  state.breaches = state.breaches.filter((b) => b.id !== breach.id);
  const found = findChamber(breach.originChamberId);
  if (found?.chamber?.anomaly) {
    const ad = found.chamber.anomaly.anomalyData;
    ad.breached = false;
    ad.stability = ad.maxStability;
  }
  state.staff.forEach((s) => {
    if (s.targetBreachId === breach.id) {
      s.targetBreachId = null;
      if (s.state === 'moving') s.state = 'idle';
    }
  });

  const bonus = Math.round(SCP_ECONOMY.breachSuppressBonus * (getCurrentTechMods().breachBonusMult || 1));
  state.funds += bonus;
  state.hume = Math.min(1.0, state.hume + 0.18);
  state.breachesSuppressedThisRun += 1;
  state.meta.totalBreachesSuppressed += 1;
  saveMeta();
  sound.playReveal('WAW');
  pushTicker(`[镇压成功 +₵${bonus}] 【${breach.shortName}】已被重新押回 ${breach.originChamberId} 收容室！休谟 +0.18！`, 'good');
  renderAll();
}

function stepBreaches(simDt) {
  if (state.breaches.length === 0 || state.gameOver) return;
  let dirty = false;

  for (const b of [...state.breaches]) {
    if (state.gameOver) break;
    const floor = getFloor(b.floor);
    if (!floor) continue;
    b.bashSparkCd = Math.max(0, (b.bashSparkCd || 0) - simDt);

    // Phase 1: Bashing Sealed Chamber Airlock Door!
    if (b.phase === 'chamber_bash') {
      const found = findChamber(b.originChamberId);
      const ch = found?.chamber;
      if (!ch || !ch.doorSealed || ch.doorBroken || ch.doorHp <= 0) {
        b.phase = 'corridor';
        if (ch) {
          ch.doorBroken = true;
          ch.doorHp = 0;
        }
        pushCorridorFx(floor.code, { type: 'sparks', x: b.x, duration: 600 });
        sound.playAlarm();
        pushTicker(`[破门而出!] ${b.shortName} 撞碎了 ${b.originChamberId} 气密门，冲入 ${floor.code} 走廊！`, 'warn');
        dirty = true;
        continue;
      }
      const dps = (b.domain === 'entity' ? 24 : 15) * (b.tier === 'ALEPH' ? 1.45 : b.tier === 'WAW' ? 1.2 : 1.0);
      ch.doorHp = Math.max(0, ch.doorHp - dps * simDt);
      const hpBar = document.querySelector(`[data-ch-doorhp="${ch.id}"]`);
      if (hpBar) hpBar.style.width = `${Math.max(0, (ch.doorHp / ch.doorMaxHp) * 100).toFixed(0)}%`;
      if (b.bashSparkCd <= 0) {
        b.bashSparkCd = 0.7;
        pushCorridorFx(floor.code, { type: 'sparks', x: ch.doorX, duration: 380 });
      }
      continue;
    }

    // Phase 2: Free-Roaming Corridor Rampage!
    const pinned = Boolean(b._pinned);
    b._pinned = false;
    const moveSpeed = pinned ? 1.5 : (b.domain === 'entity' ? 13 : b.domain === 'antimeme' ? 10 : 8.5);
    const nextX = b.x + b.dir * moveSpeed * simDt;

    // Check Bulkhead collision!
    const hitGateKey = isPathBlockedByBulkhead(floor, b.x, nextX);
    if (hitGateKey) {
      const gate = floor.bulkheads[hitGateKey];
      const gateDps = (b.domain === 'entity' ? 26 : 16) * (b.tier === 'ALEPH' ? 1.4 : 1.0);
      gate.hp = Math.max(0, gate.hp - gateDps * simDt);
      if (b.bashSparkCd <= 0) {
        b.bashSparkCd = 0.55;
        pushCorridorFx(floor.code, { type: 'sparks', x: hitGateKey === 'left' ? 43.5 : 56.5, duration: 380 });
      }
      if (gate.hp <= 0) {
        gate.broken = true;
        gate.closed = false;
        sound.playAlarm();
        pushTicker(`[防爆闸击穿!] ${b.shortName} 砸碎了 ${floor.code} ${hitGateKey === 'left' ? '左翼' : '右翼'}走廊防爆闸！`, 'warn');
        dirty = true;
      }
    } else {
      b.x = nextX;
      if (b.x <= 7) {
        b.x = 7;
        b.dir = 1;
      } else if (b.x >= 93) {
        b.x = 93;
        b.dir = -1;
      }
    }

    // Phase 3: Cross-Floor Elevator Hijack Check!
    b.elevatorCd = Math.max(0, b.elevatorCd - simDt);
    if (b.elevatorCd <= 0 && Math.abs(b.x - 50) < 3.2) {
      b.elevatorCd = 11;
      if (floor.elevatorLockLeft > 0) {
        pushCorridorFx(floor.code, { type: 'sparks', x: 50, duration: 480 });
        b.dir = -b.dir;
        pushTicker(`[封层闸立功] ${floor.code} 电梯井封锁挡住了 ${b.shortName} 的跨层逃窜！`, 'good');
      } else {
        const unlockedFloors = state.floors.filter((f) => f.unlocked && f.code !== b.floor);
        if (unlockedFloors.length > 0) {
          const dest = unlockedFloors[Math.floor(Math.random() * unlockedFloors.length)];
          const prevCode = b.floor;
          b.floor = dest.code;
          b.x = 50;
          b.dir = Math.random() > 0.5 ? 1 : -1;
          sound.playAlarm();
          pushTicker(`[跨层突破!] ${b.shortName} 抢夺中央电梯从 ${prevCode} 窜入 ${dest.code} 走廊！`, 'warn');
          if (dest.code === 'G0' && !state.restBay.damaged) {
            state.restBay.damaged = true;
            state.funds = Math.max(0, state.funds - 35);
            pushTicker('[指挥层遇袭] 突破实体破坏了 G0 心理休养舱供电并造成紧急损失 -₵35！', 'warn');
          }
          dirty = true;
          continue;
        }
      }
    }

    // 4-Domain Distinct Corridor Abilities Pulse (every ~5.5s)
    b.abilityCd -= simDt;
    if (b.abilityCd <= 0) {
      b.abilityCd = 5.8;
      if (b.domain === 'reality') {
        state.hume = Math.max(0.04, state.hume - 0.06);
        pushCorridorFx(floor.code, { type: 'shockwave', x: b.x, color: '#5da8ff', duration: 680 });
        const side = b.x < 50 ? 'left' : 'right';
        const eq = floor.equipment?.[side];
        if (eq && !eq.damaged) {
          eq.damaged = true;
          pushTicker(`[现实震荡波] ${b.shortName} 震瘫了 ${floor.code} 的【${eq.name}】（需抢修 ₵${SCP_ECONOMY.repairEquipmentCost}）！`, 'warn');
        }
        updateHumeHUD();
        dirty = true;
      } else if (b.domain === 'memetic') {
        state.hume = Math.max(0.04, state.hume - 0.05);
        pushCorridorFx(floor.code, { type: 'shockwave', x: b.x, color: '#b86bff', duration: 680 });
        state.staff.forEach((s) => {
          if (s.floor === floor.code && s.state !== 'dead' && s.state !== 'resting') {
            s.san = Math.max(0, s.san - 12);
          }
        });
        updateHumeHUD();
        dirty = true;
      } else if (b.domain === 'antimeme') {
        state.hume = Math.max(0.04, state.hume - 0.05);
        state.funds = Math.max(0, state.funds - 22);
        updateHUD();
      } else if (b.domain === 'entity') {
        state.hume = Math.max(0.04, state.hume - 0.05);
        // Slam nearest occupied unbreached chamber on this wing -> Domino Chain Breach risk!
        const side = b.x < 50 ? 'left' : 'right';
        const victim = floor.chambers.find(
          (c) => c.wingSide === side && c.id !== b.originChamberId && c.anomaly && !c.anomaly.anomalyData.breached,
        );
        if (victim) {
          pushCorridorFx(floor.code, { type: 'sparks', x: victim.doorX, duration: 500 });
          pushTicker(`[多米诺连锁冲击] ${b.shortName} 狂暴撞击了邻室 ${victim.id}（${victim.anomaly.name}）大门！`, 'warn');
          adjustChamberStability(floor, victim, -1, `${b.shortName} 走廊撞门冲击`);
        }
        updateHumeHUD();
        dirty = true;
      }
    }
  }

  if (dirty && !state.gameOver) renderAll();
}

/* =========================================================
   CYCLE SETTLEMENT & GAME OVER
   ========================================================= */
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

  state.funds += net;
  let hadDeficit = false;
  if (state.funds < 0) {
    state.funds = 0;
    hadDeficit = true;
    state.consecutiveDeficits += 1;
  } else {
    state.consecutiveDeficits = 0;
  }

  // Antimeme fade per cycle
  let newlyCloaked = 0;
  getAllOccupiedChambers().forEach(({ chamber }) => {
    if (chamber.anomaly.anomalyData?.metaTrait === 'antimeme') {
      const st = ensureAntimemeState(chamber.anomaly);
      if (st.mnesticLockCycles > 0) {
        st.mnesticLockCycles -= 1;
      } else {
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
    pushTicker('[逆模因隐身] 某间收容室档案已淡隐（停发津贴并偷吸休谟），请释放【W级记忆强化剂】显影！', 'warn');
  }

  if (!hadDeficit) {
    sound.playStamp();
    pushTicker(
      `[周期 ${String(state.cycle).padStart(2, '0')} 结算] O5 收容津贴 +₵${stipend}，扣除维护费 -₵${upkeep}（净 ${net >= 0 ? `+₵${net}` : `-₵${Math.abs(net)}`}），G0 调拨台已补货。`,
      net >= 0 ? 'good' : 'info',
    );
  } else {
    state.hume = Math.max(0.05, state.hume - 0.14);
    sound.playAlarm();
    pushTicker(`[预算赤字预警 ${state.consecutiveDeficits}/2] 维护费超支导致安保降级！休谟 -0.14！`, 'warn');
    if (state.consecutiveDeficits >= 2 && state.breaches.length > 0) {
      triggerGameOver('terminated');
      return;
    }
    const target = getAllOccupiedChambers().find(({ chamber }) => !chamber.anomaly.anomalyData.breached);
    if (target) adjustChamberStability(target.floor, target.chamber, -1, '预算赤字安保降级');
  }

  // Tech R3: Auto-heal SRA-covered anomalies
  if (techMods.sraAutoHeal && !state.gameOver) {
    getAllOccupiedChambers().forEach(({ floor, chamber }) => {
      const ad = chamber.anomaly.anomalyData;
      if (!ad.breached && isChamberSraCovered(floor, chamber) && ad.stability < ad.maxStability && Math.random() < 0.65) {
        ad.stability += 1;
      }
    });
  }

  // Periodic Containment Pressure (Cycle >= 2)
  if (!state.gameOver && state.cycle >= 2) {
    getAllOccupiedChambers().forEach(({ floor, chamber }) => {
      if (state.gameOver) return;
      const ad = chamber.anomaly.anomalyData;
      if (ad.breached) return;
      const domain = getAnomalyDomain(ad);
      if (domain === 'memetic' && techMods.faradayImmuneMemetic && isChamberFaradayCovered(floor, chamber)) return;
      const b2Mult = floor.code === 'B2' && !floor.damaged
        ? (SCP_ECONOMY.wingUpgrades.B2[floor.level]?.pressureMult || 0.65)
        : 1.0;
      let chance = (SCP_ECONOMY.tierCyclePressureChance[ad.tier] || 0.15) * b2Mult;
      if (isChamberSraCovered(floor, chamber)) {
        chance *= (1 - techMods.sraProtectChance);
      }
      if (Math.random() < chance) {
        adjustChamberStability(floor, chamber, -1, '周期收容压迫');
      }
    });
  }

  restockPackShelf();
  if (!state.gameOver && state.cycle % 2 === 0) {
    if ($('packModal')?.classList.contains('open') || state.activePackSession) {
      state.pendingMandatoryChoice = true;
      pushTicker('[总部指派排队] 偶数周期三选一匿名袋将在启封完当前补给袋后弹出。', 'info');
    } else {
      setSpeed(0);
      openThreeChoiceModal(false);
    }
  }

  checkStaffWipeDefeat();
  renderAll();
}

function checkStaffWipeDefeat() {
  if (state.gameOver) return;
  const alive = getLivingStaff().length;
  const minHire = SCP_ECONOMY.procurementCatalog.find((x) => x.id === 'dclass')?.cost || 45;
  if (alive <= 0 && state.funds < minHire) {
    triggerGameOver('terminated');
  }
}

function triggerGameOver(endingType = 'ck') {
  if (state.gameOver) return;
  state.gameOver = true;
  state.speed = 0;
  clearSiteSave();
  sound.playAlarm();
  $('kclassBanner')?.classList.remove('show');

  const endings = {
    ck: {
      kicker: 'CK-CLASS REALITY RESTRUCTURING',
      title: 'SITE-09 站点现实失稳结案报告',
      desc: '站点休谟指数持续坍塌，暖白蓝图站点已折叠入高维裂隙。永久档案馆记录已保留。',
    },
    nuke: {
      kicker: 'O5 ALPHA WARHEAD DETONATION // SITE-09 LOST',
      title: '连锁收容全面失守 — O5 启动原地核弹清洗',
      desc: '同时爆发 3 处以上收容突破引发地下多米诺雪崩，O5 议会引爆了站底核弹。',
    },
    terminated: {
      kicker: 'O5 COUNCIL ADMINISTRATIVE TAKEOVER',
      title: '站点全员覆灭 / 连续赤字 — 主管权限已撤销',
      desc: '站点失去作战编制或陷入连续赤字叠加收容事故，O5 总部已解除你的主管职务。',
    },
  };
  const info = endings[endingType] || endings.ck;
  if ($('gameoverKicker')) $('gameoverKicker').textContent = info.kicker;
  if ($('gameoverTitle')) $('gameoverTitle').textContent = info.title;
  if ($('gameoverDesc')) $('gameoverDesc').textContent = info.desc;
  if ($('gameoverStats')) {
    $('gameoverStats').innerHTML = `
      <div class="codex-stat-box"><small>存活周期</small><strong>${state.cycle}</strong></div>
      <div class="codex-stat-box"><small>镇压突破</small><strong>${state.breachesSuppressedThisRun}</strong></div>
      <div class="codex-stat-box"><small>已点亮科技</small><strong>${state.unlockedTechs.size}/${TECH_NODES.length}</strong></div>
    `;
  }
  $('gameoverModal')?.classList.add('open');
}

/* =========================================================
   BUILDING, STAFF ROSTER & TACTICAL HAND RENDERERS
   ========================================================= */
function renderBuilding() {
  const mount = $('siteBuilding');
  if (!mount) return;
  mount.innerHTML = '';
  chamberCanvases.clear();
  corridorCanvases.clear();

  const armedItem = state.armedHandId ? state.hand.find((h) => h.id === state.armedHandId) : null;
  const armingEquip = Boolean(armedItem && (armedItem.protoId === 'sra' || armedItem.protoId === 'faraday'));
  const armingAmn = Boolean(armedItem && armedItem.protoId === 'amnestics');
  const techMods = getCurrentTechMods();

  state.floors.forEach((floor) => {
    const fBreaches = state.breaches.filter((b) => b.floor === floor.code);
    const hasAlarm = fBreaches.length > 0 || floor.chambers.some((c) => c.anomaly?.anomalyData?.breached);

    // Locked Blueprint Floor (B3 before excavation)
    if (!floor.unlocked) {
      const sec = document.createElement('section');
      sec.className = 'site-floor floor-locked-blueprint';
      sec.innerHTML = `
        <div class="floor-title-group">
          <span class="floor-depth-tag">${floor.depth}</span>
          <span class="floor-name">${floor.name} [未开挖蓝图]</span>
          <span class="floor-buff-pill">解锁 4 间极危重型收容室 · WAW/ALEPH 津贴 +25% · 160HP 气密门</span>
        </div>
        <button class="btn btn-gold" id="btnUnlockB3" ${state.funds >= B3_UNLOCK_COST ? '' : 'disabled'}>施工扩建 B3（₵${B3_UNLOCK_COST}）</button>
      `;
      sec.querySelector('#btnUnlockB3')?.addEventListener('click', unlockAbyssFloorB3);
      mount.appendChild(sec);
      return;
    }

    const sec = document.createElement('section');
    sec.className = [
      'site-floor',
      floor.role === 'surface' ? 'floor-surface' : floor.role === 'isolation' ? 'floor-isolated' : floor.role === 'abyss' ? 'floor-abyss' : '',
      hasAlarm ? 'floor-alarm' : '',
      floor.elevatorLockLeft > 0 ? 'floor-elevator-locked' : '',
    ].filter(Boolean).join(' ');

    if (floor.code === 'G0') {
      renderSurfaceFloorG0(sec, floor, fBreaches);
      mount.appendChild(sec);
      return;
    }

    // Containment Floor Header (B1 / B2 / B3)
    const mapKey = floor.code === 'B2' ? 'B2' : 'B1';
    const upgDef = SCP_ECONOMY.wingUpgrades[mapKey]?.[floor.level];
    const buffText = floor.code === 'B1'
      ? `观测巡检 ×${(SCP_ECONOMY.wingUpgrades.B1[floor.level]?.fieldworkSpeedMult || 1.2).toFixed(2)}`
      : floor.code === 'B2'
        ? `双层铅壁 · 阻断模因 · 压迫 ×${(SCP_ECONOMY.wingUpgrades.B2[floor.level]?.pressureMult || 0.65).toFixed(2)}`
        : '重型深渊舱 · WAW/ALEPH 津贴 +25%';

    const renderEquipChip = (side) => {
      const eq = floor.equipment[side];
      const lbl = side === 'left' ? '左翼' : '右翼';
      if (!eq) {
        return `<button class="floor-equip-chip is-empty ${armingEquip ? 'is-target' : ''}" data-eq="${side}" title="选中底部稳定锚/法拉第笼手牌后点击此处安装">${lbl}设备：空位</button>`;
      }
      if (eq.damaged) {
        return `<button class="floor-equip-chip is-damaged" data-eq="${side}" title="点击抢修离线设备">${lbl}：${eq.name} 离线 · 抢修₵${SCP_ECONOMY.repairEquipmentCost}</button>`;
      }
      return `<button class="floor-equip-chip ${armingEquip ? 'is-target' : ''}" data-eq="${side}" title="${eq.name} 正在覆盖${lbl}全部收容室">${sigil(eq.protoId)} ${lbl}：${eq.name}</button>`;
    };

    const leftGate = floor.bulkheads.left;
    const rightGate = floor.bulkheads.right;
    const upgBtnHtml = floor.damaged
      ? `<button class="f-ctrl-btn is-danger" data-fact="upgrade">抢修楼层 ₵${SCP_ECONOMY.repairWingCost}</button>`
      : upgDef?.upgradeCost
        ? `<button class="f-ctrl-btn" data-fact="upgrade" ${techMods.canUpgradeWings && state.funds >= upgDef.upgradeCost ? '' : 'disabled'} title="${techMods.canUpgradeWings ? '升级本层收容设施' : '需科技 F1'}">${techMods.canUpgradeWings ? `升Lv${floor.level + 1} ₵${upgDef.upgradeCost}` : '需科技 F1'}</button>`
        : '<span class="floor-buff-pill">MAX</span>';

    sec.innerHTML = `
      <div class="floor-header">
        <div class="floor-title-group">
          <span class="floor-depth-tag">${floor.depth}</span>
          <span class="floor-name">${floor.name} Lv.${floor.level}${floor.damaged ? ' [受损]' : ''}</span>
          <span class="floor-buff-pill">${buffText}</span>
          ${renderEquipChip('left')}
          ${renderEquipChip('right')}
        </div>
        <div class="floor-controls">
          ${upgBtnHtml}
          <button class="f-ctrl-btn ${leftGate.broken ? 'is-danger' : leftGate.closed ? 'is-closed' : ''}" data-gate="left" title="二级封锁：落下/升起左翼走廊防爆闸">
            ${sigil('bulkhead')} ${leftGate.broken ? `修左闸 ₵${BULKHEAD_REPAIR_COST}` : leftGate.closed ? '左闸已落' : '落左闸'}
          </button>
          <button class="f-ctrl-btn ${floor.elevatorLockLeft > 0 ? 'is-sealed' : ''}" data-fact="elevlock" ${floor.elevatorLockLeft > 0 || state.funds < SCP_ECONOMY.lockdownCost ? 'disabled' : ''} title="三级封层：焊死本层电梯井 20s，彻底阻断跨层突破">
            ${sigil('elevator')} ${floor.elevatorLockLeft > 0 ? `封层中 ${Math.ceil(floor.elevatorLockLeft)}s` : `封层 ₵${SCP_ECONOMY.lockdownCost}`}
          </button>
          <button class="f-ctrl-btn ${rightGate.broken ? 'is-danger' : rightGate.closed ? 'is-closed' : ''}" data-gate="right" title="二级封锁：落下/升起右翼走廊防爆闸">
            ${sigil('bulkhead')} ${rightGate.broken ? `修右闸 ₵${BULKHEAD_REPAIR_COST}` : rightGate.closed ? '右闸已落' : '落右闸'}
          </button>
        </div>
      </div>
      <div class="chambers-row" data-chambers-row="${floor.code}"></div>
      <div class="floor-corridor-wrap" data-corridor-floor="${floor.code}" title="点击走廊左侧/右侧防爆闸可开关闸门；突破时点击走廊可派兵拦截">
        <canvas class="floor-corridor-canvas" width="960" height="58"></canvas>
        ${fBreaches.length > 0 ? `<button class="corridor-breach-cta" data-breach-cta="${fBreaches[0].id}">${sigil('breach')} 走廊失控 · 点击出警镇压</button>` : ''}
      </div>
    `;

    // Bind Header Controls
    sec.querySelectorAll('[data-eq]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        handleFloorEquipmentClick(floor.code, btn.dataset.eq);
      });
    });
    sec.querySelector('[data-fact="upgrade"]')?.addEventListener('click', () => upgradeOrRepairFloor(floor.code));
    sec.querySelector('[data-fact="elevlock"]')?.addEventListener('click', () => activateElevatorLockdown(floor.code));
    sec.querySelectorAll('[data-gate]').forEach((btn) => {
      btn.addEventListener('click', () => toggleBulkheadGate(floor.code, btn.dataset.gate));
    });

    // Populate 4 Chambers + Center Elevator Shaft Spine!
    const row = sec.querySelector(`[data-chambers-row="${floor.code}"]`);
    const renderChamberCard = (ch) => {
      const cell = document.createElement('div');
      if (!ch.anomaly) {
        const isPlaceTarget = Boolean(state.pendingAnomaly);
        cell.className = `chamber-cell is-empty ${isPlaceTarget ? 'is-target' : ''}`;
        cell.innerHTML = `
          <div style="font-family:var(--mono);font-size:10.5px;font-weight:800;color:var(--blueprint-blue);">${ch.id}</div>
          <div style="font-size:10px;">${isPlaceTarget ? `点击将【${state.pendingAnomaly.name}】收容入舱` : '空置收容室'}</div>
        `;
        if (isPlaceTarget) {
          cell.addEventListener('click', () => placePendingAnomalyInChamber(ch.id));
        } else if (armingEquip) {
          cell.classList.add('is-target');
          cell.addEventListener('click', () => handleFloorEquipmentClick(floor.code, ch.wingSide));
        }
        return cell;
      }

      const anomObj = ch.anomaly;
      const ad = anomObj.anomalyData;
      const w = WEATHERS[ad.breached ? 'embers' : ad.weather] || WEATHERS.clear;
      const stipend = computeChamberStipend(floor, ch);
      const cloaked = isChamberAntimemeCloaked(ch);
      const isFading = ad.metaTrait === 'antimeme' && computeAntimemeStage(anomObj, false) === 'fading';
      const memGlitch = !cloaked && !isChamberFaradayCovered(floor, ch) && floor.chambers.some((o) => o.id !== ch.id && o.anomaly?.anomalyData?.metaTrait === 'memetic');
      const sraOn = isChamberSraCovered(floor, ch);

      const displayName = cloaked
        ? ANTIMEME_CONFIG.cloakedMask.name
        : isFading
          ? ANTIMEME_CONFIG.fadingMask.name
          : memGlitch
            ? getMemeticCorruptedDisplay({ name: ad.name, subtitle: ad.code }, 'mimic', state.metaPhase).name
            : `${ad.name}${anomObj.level > 1 ? ` Lv.${anomObj.level}` : ''}`;

      const isTarget = Boolean(
        armingEquip ||
        (armingAmn && !ad.breached) ||
        (armedItem?.protoId === 'mnestics') ||
        (state.selectedStaffId && !ad.breached),
      );

      cell.dataset.tier = ad.tier || 'ZAYIN';
      cell.className = [
        'chamber-cell',
        ad.breached ? 'is-breached' : '',
        !ad.breached && ad.stability <= 1 ? 'is-low-stability' : '',
        cloaked ? 'is-antimeme-cloaked' : isFading ? 'is-antimeme-fading' : '',
        memGlitch ? 'is-memetic-glitch' : '',
        isTarget ? 'is-target' : '',
      ].filter(Boolean).join(' ');

      const obsDots = [0, 1, 2].map((i) => (ad.rules[i]?.revealed ? '●' : '○')).join('');
      const doorHpPct = Math.max(0, Math.min(100, (ch.doorHp / ch.doorMaxHp) * 100));
      const fwHtml = ch.fieldwork
        ? `<div class="ch-fw-bar"><span>${ch.fieldwork.staffName}</span><span class="ch-fw-track"><i data-ch-fw="${ch.id}" style="width:${Math.min(100, (ch.fieldwork.elapsed / ch.fieldwork.duration) * 100).toFixed(1)}%"></i></span><span data-ch-fw-rem="${ch.id}">${Math.max(0, ch.fieldwork.duration - ch.fieldwork.elapsed).toFixed(1)}s</span></div>`
        : '';

      cell.innerHTML = `
        <div class="ch-monitor" data-inspect="${ch.id}" title="点击展开右侧 1:2 3D 实体档案卡">
          <canvas width="96" height="52"></canvas>
          <span class="ch-pill-tl ${stipend <= 0 ? 'frozen' : ''}">${stipend > 0 ? `+₵${stipend}/期` : '停发'}</span>
          <span class="ch-pill-tr">${ad.tier} · ${ad.breached ? '突破' : w.short}</span>
          <span class="ch-pill-bl ${ad.stability <= 1 ? 'low' : ''}">稳 ${ad.stability}/${ad.maxStability}</span>
          ${sraOn ? '<span class="ch-pill-br">休谟庇护</span>' : ''}
          ${ch.doorSealed && !ch.doorBroken ? `<div class="ch-door-shutter"><span class="ch-door-shutter-tag">气密门封锁</span><span class="ch-door-hp-bar"><i data-ch-doorhp="${ch.id}" style="width:${doorHpPct}%"></i></span></div>` : ''}
        </div>
        <div class="ch-meta-row">
          <span class="ch-name">${displayName}</span>
          <span class="ch-obs-dots" title="黑条解密进度 ${ad.observation}/3">${obsDots}</span>
        </div>
        ${fwHtml}
        <div class="ch-actions">
          <button class="ch-btn primary" data-act="work" ${ad.breached || ch.fieldwork ? 'disabled' : ''} title="派遣外勤乘电梯前来现场巡检（稳度+1、揭黑条赚拨款与洞察）">
            ${sigil('dispatch')} ${ch.fieldwork ? '巡检中' : '巡检'}
          </button>
          <button class="ch-btn ${ch.doorBroken ? 'danger' : ch.doorSealed ? 'sealed' : ''}" data-act="door" title="一级封锁：锁闭/开启单室气密门">
            ${sigil(ch.doorSealed && !ch.doorBroken ? 'lock' : 'door')} ${ch.doorBroken ? `修门₵${CHAMBER_DOOR_REPAIR_COST}` : ch.doorSealed ? '已封门' : '封门'}
          </button>
          <button class="ch-btn" data-act="inspect" title="查看 1:2 3D 实体档案">档案</button>
        </div>
      `;

      const cv = cell.querySelector('canvas');
      chamberCanvases.set(ch.id, cv);
      renderStyledDiorama(cv, ad, state.tick);

      cell.querySelector('[data-inspect]')?.addEventListener('click', (e) => {
        e.stopPropagation();
        if (state.armedHandId && applyArmedHandToChamber(ch.id)) return;
        if (state.selectedStaffId && !ad.breached) {
          dispatchFieldworkToChamber(ch.id);
          return;
        }
        openInspectorForChamber(ch.id);
      });
      cell.querySelector('[data-act="work"]')?.addEventListener('click', (e) => {
        e.stopPropagation();
        if (state.armedHandId && applyArmedHandToChamber(ch.id)) return;
        dispatchFieldworkToChamber(ch.id);
      });
      cell.querySelector('[data-act="door"]')?.addEventListener('click', (e) => {
        e.stopPropagation();
        toggleChamberDoorSeal(ch.id);
      });
      cell.querySelector('[data-act="inspect"]')?.addEventListener('click', (e) => {
        e.stopPropagation();
        openInspectorForChamber(ch.id);
      });
      return cell;
    };

    row.appendChild(renderChamberCard(floor.chambers[0]));
    row.appendChild(renderChamberCard(floor.chambers[1]));

    // Central Elevator Shaft Spine Cell
    const shaft = document.createElement('div');
    shaft.className = `shaft-pillar ${floor.elevatorLockLeft > 0 ? 'is-locked' : ''}`;
    shaft.innerHTML = `
      <span>${sigil('elevator')}</span>
      <span>${floor.code}</span>
      <span style="font-size:8px;opacity:0.8;">${floor.elevatorLockLeft > 0 ? '已封层' : '电梯井'}</span>
    `;
    row.appendChild(shaft);

    row.appendChild(renderChamberCard(floor.chambers[2]));
    row.appendChild(renderChamberCard(floor.chambers[3]));

    // Corridor Canvas Registration & Click Interaction
    const corWrap = sec.querySelector(`[data-corridor-floor="${floor.code}"]`);
    const corCanvas = corWrap.querySelector('canvas');
    corridorCanvases.set(floor.code, corCanvas);

    corWrap.querySelector('[data-breach-cta]')?.addEventListener('click', (e) => {
      e.stopPropagation();
      dispatchBestResponseToBreach(e.currentTarget.dataset.breachCta, state.selectedStaffId);
    });

    corWrap.addEventListener('click', (e) => {
      const rect = corWrap.getBoundingClientRect();
      const pctX = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 100;

      // Armed Mnestics or Amnestics on corridor!
      if (state.armedHandId) {
        const item = state.hand.find((h) => h.id === state.armedHandId);
        if (item?.protoId === 'mnestics') {
          triggerMnesticPulseFromHand(item.id);
          return;
        }
        if (item?.protoId === 'amnestics' && fBreaches.length > 0) {
          const targetB = fBreaches[0];
          if (targetB.domain === 'antimeme' && !targetB.revealed) {
            pushTicker('逆模因处于隐身态，需先释放 W级记忆强化剂显影！', 'warn');
            return;
          }
          consumeHandItem(item.id);
          targetB.suppressProgress = Math.min(100, targetB.suppressProgress + 60);
          pushCorridorFx(floor.code, { type: 'shockwave', x: targetB.x, color: '#4ca688', duration: 600 });
          sound.playUnlock();
          pushTicker(`[记忆清洗弹] 对 ${floor.code} 走廊的 ${targetB.shortName} 注入 A级记忆删除剂，压制进度 +60%！`, 'good');
          if (targetB.suppressProgress >= 100) completeBreachSuppression(targetB);
          else renderAll();
          return;
        }
      }

      // Click near Left/Right Bulkhead Gate -> direct physical toggle!
      if (Math.abs(pctX - 43.5) < 3.5) {
        toggleBulkheadGate(floor.code, 'left');
        return;
      }
      if (Math.abs(pctX - 56.5) < 3.5) {
        toggleBulkheadGate(floor.code, 'right');
        return;
      }
      // Click on a breaching floor corridor -> dispatch staff!
      if (fBreaches.length > 0) {
        dispatchBestResponseToBreach(fBreaches[0].id, state.selectedStaffId);
        return;
      }
      // Otherwise if a staff is selected, send them to patrol this corridor spot!
      if (state.selectedStaffId) {
        const st = state.staff.find((s) => s.id === state.selectedStaffId && s.state === 'idle');
        if (st) {
          st.targetFloor = floor.code;
          st.targetX = Math.max(8, Math.min(92, pctX));
          st.targetChamberId = null;
          st.targetBreachId = null;
          st.state = 'moving';
          state.selectedStaffId = null;
          sound.playClick();
          renderAll();
        }
      }
    });

    mount.appendChild(sec);
  });

  renderCorridorCanvasesNow();
}

function renderSurfaceFloorG0(sec, floor, fBreaches) {
  const techMods = getCurrentTechMods();
  const restStaff = state.restBay.staffId ? state.staff.find((s) => s.id === state.restBay.staffId) : null;

  const packsHtml = Object.values(PACK_DEFS)
    .map((def) => {
      const unlocked = state.cycle >= (def.unlockCycle || 1);
      const stock = state.shelfStock[def.id] || 0;
      const cost = def.costFunds || 90;
      const ok = unlocked && stock > 0 && state.funds >= cost;
      return `
        <button class="g0-pack-btn" data-g0-pack="${def.id}" ${ok ? '' : 'disabled'} title="${def.desc}">
          <canvas width="130" height="188" data-g0-pack-cv="${def.id}"></canvas>
          <span class="g0-pack-meta">
            <span class="g0-pack-name">${def.short}</span>
            <span class="g0-pack-sub">₵${cost}</span>
            <span class="g0-pack-stock">${!unlocked ? `第${def.unlockCycle}期解锁` : stock > 0 ? `余 ${stock}/${def.stockPerCycle}` : '售罄'}</span>
          </span>
        </button>
      `;
    })
    .join('');

  const procHtml = SCP_ECONOMY.procurementCatalog
    .map((item) => {
      const unlocked = !item.reqTech || state.unlockedTechs.has(item.reqTech);
      const ok = unlocked && state.funds >= item.cost;
      const upTag = unlocked && item.upkeepDelta ? ` · +₵${item.upkeepDelta}` : '';
      return `
        <button class="g0-proc-btn ${unlocked ? '' : 'is-locked'}" data-g0-buy="${item.id}" ${unlocked && !ok ? 'disabled' : ''} title="${item.desc}">
          <span class="g0-proc-btn-lbl">${item.label}</span>
          <span class="g0-proc-btn-cost">${unlocked ? `₵${item.cost}${upTag}` : `锁 ${item.reqTech}`}</span>
        </button>
      `;
    })
    .join('');

  let restHtml = '';
  if (state.restBay.damaged) {
    restHtml = `
      <div class="g0-rest-box damaged" id="g0RestBox">
        <strong style="font-size:10px;color:var(--stamp-red);">休养舱断电</strong>
        <button class="ch-btn danger" id="btnG0RepairRest">抢修 ₵${SCP_ECONOMY.repairRestBayCost}</button>
      </div>
    `;
  } else if (restStaff) {
    const pct = Math.max(0, Math.min(100, (restStaff.san / restStaff.maxSan) * 100));
    restHtml = `
      <div class="g0-rest-box filled" id="g0RestBox">
        <div style="display:flex;justify-content:space-between;font-size:9.5px;font-weight:800;">
          <span>${restStaff.name}</span>
          <span style="font-family:var(--mono);color:#215b46;">${Math.round(restStaff.san)}/${restStaff.maxSan}</span>
        </div>
        <div class="san-bar-track"><i class="san-bar-fill" style="width:${pct.toFixed(0)}%"></i></div>
        <button class="ch-btn" id="btnG0EjectRest">${pct >= 99 ? '满SAN·归队' : '撤出归队'}</button>
      </div>
    `;
  } else {
    restHtml = `
      <div class="g0-rest-box" id="g0RestBox" title="点击将理智最低的外勤送入心理休养舱">
        <strong style="font-size:10px;color:#215b46;">心理休养舱</strong>
        <span style="font-size:9px;color:var(--muted);">+${techMods.restRatePerSec} SAN/秒 · 点击轮休</span>
      </div>
    `;
  }

  sec.innerHTML = `
    <div class="floor-header">
      <div class="floor-title-group">
        <span class="floor-depth-tag">0m</span>
        <span class="floor-name">G0 · 地表指挥与后勤整备大厅</span>
        <span class="floor-buff-pill">点击转运袋撕箔收容 · 明码采购设备自动入底部手牌</span>
      </div>
      <div class="floor-controls">
        <button class="f-ctrl-btn ${floor.elevatorLockLeft > 0 ? 'is-sealed' : ''}" data-g0-elevlock ${floor.elevatorLockLeft > 0 || state.funds < SCP_ECONOMY.lockdownCost ? 'disabled' : ''}>
          ${sigil('elevator')} ${floor.elevatorLockLeft > 0 ? `封层中 ${Math.ceil(floor.elevatorLockLeft)}s` : `封锁 G0 电梯 ₵${SCP_ECONOMY.lockdownCost}`}
        </button>
      </div>
    </div>
    <div class="g0-deck-grid">
      <div class="g0-panel">
        <div class="g0-panel-head">
          <span>O5 REQUISITION LIFT // 转运袋调拨升降台</span>
          <span>每周期补货</span>
        </div>
        <div class="g0-pack-row">${packsHtml}</div>
      </div>
      <div class="shaft-pillar ${floor.elevatorLockLeft > 0 ? 'is-locked' : ''}">
        <span>${sigil('elevator')}</span>
        <span>G0</span>
        <span style="font-size:8px;opacity:0.8;">电梯机房</span>
      </div>
      <div class="g0-panel">
        <div class="g0-panel-head">
          <span>DIRECT PROCUREMENT // 休养舱 &amp; 科技明码直采</span>
          <span style="color:var(--gold);">预算 ₵${state.funds}</span>
        </div>
        <div class="g0-right-split">
          ${restHtml}
          <div class="g0-proc-grid">${procHtml}</div>
        </div>
      </div>
    </div>
    <div class="floor-corridor-wrap" data-corridor-floor="G0">
      <canvas class="floor-corridor-canvas" width="960" height="44"></canvas>
      ${fBreaches.length > 0 ? `<button class="corridor-breach-cta" data-breach-cta="${fBreaches[0].id}">${sigil('breach')} G0 遇袭 · 立即拦截</button>` : ''}
    </div>
  `;

  Object.values(PACK_DEFS).forEach((def) => {
    const cv = sec.querySelector(`[data-g0-pack-cv="${def.id}"]`);
    if (cv) renderFoilPack(cv, { theme: def.foilTheme, tear: 0, title: def.short });
  });
  sec.querySelectorAll('[data-g0-pack]').forEach((btn) => {
    btn.addEventListener('click', () => buyPackFromG0(btn.dataset.g0Pack));
  });
  sec.querySelectorAll('[data-g0-buy]').forEach((btn) => {
    btn.addEventListener('click', () => buyDirectProcurement(btn.dataset.g0Buy));
  });
  sec.querySelector('[data-g0-elevlock]')?.addEventListener('click', () => activateElevatorLockdown('G0'));
  sec.querySelector('#btnG0RepairRest')?.addEventListener('click', (e) => { e.stopPropagation(); repairRestBay(); });
  sec.querySelector('#btnG0EjectRest')?.addEventListener('click', (e) => { e.stopPropagation(); ejectStaffFromRest(); });
  if (!restStaff && !state.restBay.damaged) {
    sec.querySelector('#g0RestBox')?.addEventListener('click', () => {
      const target = state.selectedStaffId
        ? state.staff.find((s) => s.id === state.selectedStaffId && s.state !== 'dead' && s.state !== 'fieldwork')
        : state.staff.filter((s) => s.state === 'idle').sort((a, b) => (a.san / a.maxSan) - (b.san / b.maxSan))[0];
      if (target) sendStaffToRest(target.id);
      else pushTicker('暂无待命外勤可送入心理休养舱。', 'info');
    });
  }
  const corWrap = sec.querySelector('[data-corridor-floor="G0"]');
  corridorCanvases.set('G0', corWrap.querySelector('canvas'));
  corWrap.querySelector('[data-breach-cta]')?.addEventListener('click', (e) => {
    e.stopPropagation();
    dispatchBestResponseToBreach(e.currentTarget.dataset.breachCta, state.selectedStaffId);
  });
}

function renderBottomDock() {
  const staffStrip = $('staffRosterStrip');
  const handStrip = $('tacticalHandStrip');
  if (!staffStrip || !handStrip) return;

  const alive = getLivingStaff();
  if ($('staffSummaryTag')) $('staffSummaryTag').textContent = `在线 ${alive.length} 人`;

  const armedItem = state.armedHandId ? state.hand.find((h) => h.id === state.armedHandId) : null;
  const armingForStaff = Boolean(armedItem && (armedItem.protoId === 'amnestics' || armedItem.kind === 'ego'));

  staffStrip.innerHTML = alive
    .map((st) => {
      const pct = Math.max(0, Math.min(100, (st.san / st.maxSan) * 100));
      const sanCls = pct <= 30 ? 'low' : pct <= 60 ? 'mid' : '';
      const stTxt = st.state === 'idle'
        ? '待命'
        : st.state === 'resting'
          ? '休养中'
          : st.state === 'fieldwork'
            ? '巡检中'
            : st.targetBreachId
              ? '出警中'
              : st.blockedByGate
                ? '闸门阻挡'
                : '移动中';
      const egoTag = st.equippedEgo ? ` · ${st.equippedEgo}` : '';
      return `
        <div class="staff-pill ${state.selectedStaffId === st.id ? 'is-selected' : ''} ${st.state !== 'idle' ? 'is-busy' : ''} ${armingForStaff ? 'is-target' : ''}" data-staff-id="${st.id}">
          <div class="staff-pill-top">
            <span>${st.name}</span>
            <span class="staff-loc-badge">${st.floor}</span>
          </div>
          <div class="san-bar-track"><i class="san-bar-fill ${sanCls}" style="width:${pct.toFixed(0)}%"></i></div>
          <div class="staff-pill-sub">
            <span>SAN ${Math.round(st.san)}/${st.maxSan}${egoTag}</span>
            <span>${stTxt}</span>
          </div>
        </div>
      `;
    })
    .join('');

  staffStrip.querySelectorAll('[data-staff-id]').forEach((el) => {
    el.addEventListener('click', () => {
      const sid = el.dataset.staffId;
      if (state.armedHandId && applyArmedHandToStaff(sid)) return;
      state.selectedStaffId = state.selectedStaffId === sid ? null : sid;
      state.armedHandId = null;
      sound.playClick();
      renderAll();
    });
  });

  const totalCards = state.hand.reduce((sum, h) => sum + (h.count || 1), 0);
  if ($('handSummaryTag')) $('handSummaryTag').textContent = `${totalCards} 张`;

  if (state.hand.length === 0) {
    handStrip.innerHTML = '<div class="hand-empty-hint">暂无待部署协议或设备手牌（可在 G0 明码采购或开启转运袋获取）</div>';
  } else {
    handStrip.innerHTML = state.hand
      .map((item) => `
        <div class="hand-card ${state.armedHandId === item.id ? 'is-armed' : ''}" data-hand-id="${item.id}" title="${item.subtitle || ''}">
          <div class="hand-card-top">
            <span>${sigil(item.sigil || 'protocol')} ${item.name}</span>
            ${(item.count || 1) > 1 ? `<span class="hand-card-count">×${item.count}</span>` : ''}
          </div>
          <div class="hand-card-sub">${item.subtitle || ''}</div>
        </div>
      `)
      .join('');

    handStrip.querySelectorAll('[data-hand-id]').forEach((el) => {
      el.addEventListener('click', () => {
        const hid = el.dataset.handId;
        const item = state.hand.find((h) => h.id === hid);
        if (!item) return;
        if (item.kind === 'pouch') {
          const pid = item.packId || 'standard';
          consumeHandItem(item.id);
          renderAll();
          openPackTearModal(pid);
          return;
        }
        if (item.kind === 'clue') {
          openOpsModal();
          return;
        }
        if (state.armedHandId === hid && item.protoId === 'mnestics') {
          triggerMnesticPulseFromHand(hid);
          return;
        }
        state.armedHandId = state.armedHandId === hid ? null : hid;
        state.selectedStaffId = null;
        sound.playClick();
        renderAll();
      });
    });
  }
}

function renderCorridorCanvasesNow() {
  const now = performance.now();
  state.floors.forEach((floor) => {
    if (!floor.unlocked) return;
    const cv = corridorCanvases.get(floor.code);
    if (!cv) return;
    const actors = state.staff.filter((s) => s.floor === floor.code && s.state !== 'dead');
    const breaches = state.breaches.filter((b) => b.floor === floor.code);
    const fx = (state.corridorFx[floor.code] || []).filter((item) => now - item.startAt <= item.duration);
    state.corridorFx[floor.code] = fx;
    renderFloorCorridor(cv, {
      floor,
      actors,
      breaches,
      elevatorState: state.elevator,
      fxList: fx,
      tick: state.tick,
      now,
    });
  });
}

function renderAll() {
  updateHUD();
  renderBuilding();
  renderBottomDock();
  scheduleSiteSave();
}

/* =========================================================
   CROSS-RESEARCH (16 PURE-CULTIST RECIPES) & O5 DIPLOMACY LAB
   ========================================================= */
function openOpsModal() {
  sound.playClick();
  const slotA = $('opsSlotA');
  const slotB = $('opsSlotB');
  const talkSel = $('opsTalkSelect');
  if (!slotA || !slotB || !talkSel) return;

  const items = [];
  getAllOccupiedChambers().forEach(({ chamber }) => {
    const ad = chamber.anomaly.anomalyData;
    if (!ad.breached) {
      items.push({
        key: `ch:${chamber.id}`,
        label: `[异常] ${chamber.id} · ${ad.name}（解密 ${ad.observation}/3）`,
        cardLike: {
          id: chamber.id,
          kind: 'anomaly',
          tier: ad.tier,
          name: ad.name,
          aspects: ['anomaly'],
          anomalyData: ad,
        },
      });
    }
  });
  state.hand.forEach((h) => {
    if (h.kind === 'protocol' || h.kind === 'clue' || h.kind === 'ego') {
      items.push({
        key: `hand:${h.id}`,
        label: `[手牌] ${h.name}${h.count > 1 ? ` ×${h.count}` : ''}`,
        cardLike: {
          id: h.id,
          kind: h.kind,
          protoId: h.protoId,
          tier: h.tier || 'TETH',
          name: h.name,
          aspects: [h.kind],
        },
      });
    }
  });
  getLivingStaff().forEach((st) => {
    items.push({
      key: `st:${st.id}`,
      label: `[外勤] ${st.name}（SAN ${Math.round(st.san)}/${st.maxSan}）`,
      cardLike: {
        id: st.id,
        kind: 'personnel',
        tier: st.tier,
        name: st.name,
        aspects: ['personnel', ...(st.kind !== 'dclass' ? ['suppression'] : [])],
      },
    });
  });

  const optHtml = items.length > 0
    ? items.map((it) => `<option value="${it.key}">${it.label}</option>`).join('')
    : '<option value="">（暂无可用样本）</option>';

  slotA.innerHTML = optHtml;
  slotB.innerHTML = `<option value="">（不投入样本 B）</option>${optHtml}`;
  talkSel.innerHTML = optHtml;

  if ($('opsStudyTitle')) $('opsStudyTitle').innerHTML = `${sigil('study')} 交叉研究 / E.G.O 提取`;
  if ($('opsTalkTitle')) $('opsTalkTitle').innerHTML = `${sigil('talk')} O5 / GoI 外交调度`;
  $('opsModal')?.classList.add('open');
}

function resolveOpsKey(key) {
  if (!key) return null;
  if (key.startsWith('ch:')) {
    const found = findChamber(key.slice(3));
    if (!found?.chamber?.anomaly) return null;
    const ad = found.chamber.anomaly.anomalyData;
    return {
      source: 'chamber',
      chamber: found.chamber,
      floor: found.floor,
      card: { id: found.chamber.id, kind: 'anomaly', tier: ad.tier, name: ad.name, aspects: ['anomaly'], anomalyData: ad },
    };
  }
  if (key.startsWith('hand:')) {
    const h = state.hand.find((x) => x.id === key.slice(5));
    if (!h) return null;
    return {
      source: 'hand',
      hand: h,
      card: { id: h.id, kind: h.kind, protoId: h.protoId, tier: h.tier || 'TETH', name: h.name, aspects: [h.kind] },
    };
  }
  if (key.startsWith('st:')) {
    const s = state.staff.find((x) => x.id === key.slice(3) && x.state !== 'dead');
    if (!s) return null;
    return {
      source: 'staff',
      staff: s,
      card: { id: s.id, kind: 'personnel', tier: s.tier, name: s.name, aspects: ['personnel', ...(s.kind !== 'dclass' ? ['suppression'] : [])] },
    };
  }
  return null;
}

function buildSiteRecipeApi() {
  return {
    spawn: (spec) => {
      if (!spec) return null;
      if (spec.kind === 'ego') {
        return addHandItem({ kind: 'ego', tier: spec.tier || 'WAW', name: spec.name, subtitle: '拖/点给特工穿戴（需科技 C2）', sigil: 'ego', count: 1 });
      }
      if (spec.kind === 'protocol') {
        return addHandItem({ kind: 'protocol', protoId: spec.protoId, tier: spec.tier || 'TETH', name: spec.name, subtitle: spec.subtitle || '收容协议', sigil: spec.sigil || 'protocol', count: spec.count || 1 });
      }
      if (spec.kind === 'pouch') {
        return addHandItem({ kind: 'pouch', packId: spec.packId || 'standard', tier: spec.tier || 'TETH', name: spec.name, subtitle: '点击撕开', sigil: 'pouch', count: 1 });
      }
      if (spec.kind === 'clue') {
        return addHandItem({ kind: 'clue', tier: spec.tier || 'HE', name: spec.name, subtitle: '可外交征召 MTF 或交叉研究', sigil: 'clue', count: 1 });
      }
      return null;
    },
    addFunds: (delta) => { state.funds = Math.max(0, state.funds + delta); },
    addInsight: (domain, amount = 1) => {
      const k = DOMAIN_META[domain] ? domain : 'reality';
      state.insights[k] = (state.insights[k] || 0) + amount;
    },
    spawnEnergy: (count) => { state.funds += count * 70; },
    spawnSingularity: () => { state.funds += 220; },
    spawnPouch: (packId) => {
      const def = getPackDef(packId);
      addHandItem({ kind: 'pouch', packId: def.id, tier: def.tier, name: def.name, subtitle: '点击撕开', sigil: 'pouch', count: 1 });
    },
    spawnMtf: (_x, _y, name) => addStaffMember('mtf', name),
    spawnClue: (name, sub, tier) => addHandItem({ kind: 'clue', tier: tier || 'HE', name, subtitle: sub || '机密密文', sigil: 'clue', count: 1 }),
    spawnProtocol: (protoId) => {
      const proto = PROTOCOLS.find((p) => p.id === protoId) || PROTOCOLS[0];
      addHandItem({ kind: 'protocol', protoId: proto.id, tier: proto.id === 'mnestics' ? 'HE' : 'TETH', name: proto.name, subtitle: '收容协议', sigil: proto.icon, count: 1 });
    },
    addHume: (delta) => { state.hume = Math.max(0.04, Math.min(1.08, state.hume + delta)); },
    triggerBreach: (_target, reason) => {
      const occ = getAllOccupiedChambers().find(({ chamber }) => !chamber.anomaly.anomalyData.breached);
      if (occ) triggerChamberBreach(occ.floor, occ.chamber, reason || '交叉实验失控');
    },
    recordDiscovery,
    log: pushTicker,
  };
}

function executeCrossStudy() {
  const keyA = $('opsSlotA')?.value;
  const keyB = $('opsSlotB')?.value;
  if (!keyA) return;
  if (keyA === keyB) {
    pushTicker('样本 A 与样本 B 不能为同一对象。', 'warn');
    return;
  }
  const a = resolveOpsKey(keyA);
  const b = resolveOpsKey(keyB);
  if (!a) return;

  const syntheticVerb = {
    kind: 'study',
    x: 600,
    y: 500,
    slots: [
      { key: 'a', card: a.card },
      { key: 'b', card: b ? b.card : null },
    ],
  };

  const api = buildSiteRecipeApi();
  const matched = matchAndExecuteRecipe(syntheticVerb, api);

  if (matched) {
    // Consume any hand items used in recipe
    if (a.source === 'hand') consumeHandItem(a.hand.id);
    if (b?.source === 'hand') consumeHandItem(b.hand.id);
    sound.playReveal('HE');
  } else if (a.card.kind === 'anomaly' && b?.card?.kind === 'anomaly') {
    b.card.anomalyData.weather = a.card.anomalyData.weather;
    addHandItem({ kind: 'clue', tier: 'HE', name: '机密交叉实验报告', subtitle: '外交征召 MTF 或交叉合成', sigil: 'clue', count: 1 });
    sound.playUnlock();
    pushTicker(`[交叉实验] ${a.card.name} × ${b.card.name} 同步了收容室氛围并产出【机密交叉实验报告】！`, 'good');
  } else {
    sound.playClick();
    pushTicker('[无特殊反应] 这组样本未触发隐藏配方（提示：满解密 3/3 异常单独投入可提取 E.G.O，或尝试不同协议/线索组合）。', 'info');
  }

  $('opsModal')?.classList.remove('open');
  renderAll();
}

function executeDiplomacyTalk() {
  const key = $('opsTalkSelect')?.value;
  const item = resolveOpsKey(key);
  if (!item) return;

  const syntheticVerb = {
    kind: 'talk',
    x: 800,
    y: 500,
    slots: [{ key: 'envoy', card: item.card }],
  };
  const api = buildSiteRecipeApi();
  const matched = matchAndExecuteRecipe(syntheticVerb, api);

  if (matched) {
    if (item.source === 'hand') consumeHandItem(item.hand.id);
    sound.playReveal('HE');
  } else if (item.source === 'chamber') {
    const ad = item.chamber.anomaly.anomalyData;
    const gain = ad.tier === 'ALEPH' ? 240 : ad.tier === 'WAW' ? 185 : 135;
    item.chamber.anomaly = null;
    state.funds += gain;
    sound.playStamp();
    pushTicker(`[异常转交] 已将 ${item.chamber.id} 的 ${ad.name} 移交 O5 总部，腾出收容室并获拨款 +₵${gain}！`, 'good');
  } else {
    state.funds += 75;
    const proto = getRandomProtocol();
    addHandItem({ kind: 'protocol', protoId: proto.id, tier: 'TETH', name: proto.name, subtitle: 'O5 外交拨付协议', sigil: proto.icon, count: 1 });
    sound.playUnlock();
    pushTicker(`[O5 外交] 争取到专项补贴 +₵75 并带回【${proto.name}】！`, 'good');
  }

  $('opsModal')?.classList.remove('open');
  renderAll();
}

/* =========================================================
   13-NODE TECH TREE, 3D INSPECTOR & CODEX MODALS
   ========================================================= */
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
      const chk = canUnlockTech(node.id, { funds: state.funds, insights: state.insights, unlockedTechs: state.unlockedTechs, clearance });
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
  const capChk = canUnlockTech('Z0', { funds: state.funds, insights: state.insights, unlockedTechs: state.unlockedTechs, clearance });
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
  const chk = canUnlockTech(nodeId, { funds: state.funds, insights: state.insights, unlockedTechs: state.unlockedTechs, clearance });
  if (!node || !chk.ok) return;

  state.funds -= node.costFunds;
  state.unlockedTechs.add(node.id);
  sound.playReveal(node.id === 'Z0' ? 'ALEPH' : 'HE');
  pushTicker(`[科技研发完成] 已点亮【${node.id} · ${node.name}】！${node.summary}`, 'good');
  renderAll();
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

function openInspectorForChamber(chamberId) {
  const found = findChamber(chamberId);
  if (!found?.chamber?.anomaly) return;
  const { chamber } = found;
  state.inspectedChamberId = chamberId;
  touchAntimemeCard(chamber.anomaly);
  sound.playClick();

  const drawer = $('inspectDrawer');
  const mount = $('inspectMount');
  const extra = $('inspectExtraControls');
  mount.innerHTML = '';
  extra.innerHTML = '';
  inspectorDioramaCanvas = null;

  $('inspectHeaderCode').textContent = `${chamber.id} · ${chamber.anomaly.code} 3D档案`;
  const fullCard = createFullCardElement(chamber.anomaly.anomalyData, state.tick, null, state.artStyle);
  fullCard.style.width = '276px';
  inspectorDioramaCanvas = fullCard.querySelector('.full-diorama-canvas');
  mount.appendChild(fullCard);

  extra.innerHTML = WEATHER_ORDER.map((wid) => {
    const w = WEATHERS[wid];
    return `<button class="w-mini-btn ${chamber.anomaly.anomalyData.weather === wid ? 'active' : ''}" data-w="${wid}">${sigil(w.icon)} ${w.short}</button>`;
  }).join('');
  extra.querySelectorAll('.w-mini-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      sound.playClick();
      chamber.anomaly.anomalyData.weather = btn.dataset.w;
      openInspectorForChamber(chamberId);
      renderBuilding();
    });
  });

  drawer?.classList.add('open');
}

function closeInspectorDrawer() {
  state.inspectedChamberId = null;
  inspectorDioramaCanvas = null;
  $('inspectDrawer')?.classList.remove('open');
}

function updateCodexFooterButtons() {
  const newBtn = $('btnNewRunFromCodex');
  const rstBtn = $('btnResetCodex');
  const statusEl = $('codexSaveStatus');
  if (newBtn) {
    newBtn.innerHTML = state.newRunArmed ? `${sigil('reset')} 再次点击确认新局` : `${sigil('reset')} 开启新局`;
    newBtn.classList.toggle('btn-danger', state.newRunArmed);
  }
  if (rstBtn) {
    rstBtn.innerHTML = state.codexResetArmed ? `${sigil('danger')} 再次点击确认清空` : `${sigil('danger')} 重置档案馆`;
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
  $('codexModal')?.classList.add('open');
}

/* =========================================================
   3-CHOOSE-1 & TACTILE FOIL PACK TEARING CEREMONY (100% PRESERVED!)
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
    renderFoilPack(el.querySelector('canvas'), { theme: offer.foilTheme, tear: 0, title: `匿名档案 [${offer.tier}]` });
    el.addEventListener('click', () => {
      $('choiceModal').classList.remove('open');
      openPackTearModal(offer.packId, offer.anomaly, true);
    });
    grid.appendChild(el);
  });
  $('choiceModal').classList.add('open');
}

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
  if (!packFx && $('packFxCanvas')) packFx = new PackRevealFX($('packFxCanvas'));
  return packFx;
}

function getPackFxAnchorRect() {
  const hero = $('heroPackCanvas');
  if (hero && hero.style.display !== 'none') {
    const r = hero.getBoundingClientRect();
    if (r.width > 0 && r.height > 0) return r;
  }
  const stage = $('packStageWrap');
  return stage ? stage.getBoundingClientRect() : null;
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
  $('packModalBox')?.classList.remove('shake-light', 'shake-med', 'shake-heavy');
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
  $('packModal')?.classList.remove('open');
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
    const travel = Math.max(0, track.clientWidth - (thumb.offsetWidth || 32) - 6);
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
  const pendingRoll = isMandatoryDirective && presetAnomaly
    ? { primaryAnomaly: structuredClone(presetAnomaly), extras: [] }
    : def.roll();
  if (presetAnomaly && !isMandatoryDirective) pendingRoll.primaryAnomaly = structuredClone(presetAnomaly);
  const revealTier = pendingRoll.primaryAnomaly ? pendingRoll.primaryAnomaly.tier : def.id === 'blackmarket' ? 'HE' : 'SUPPLY';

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
  if ($('packFlashVeil')) $('packFlashVeil').dataset.revealTier = revealTier;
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

  $('packModalKicker').textContent = isMandatoryDirective ? 'MANDATORY CONTAINMENT DIRECTIVE · 强制收容' : `CLASSIFIED POUCH · ${def.badge}`;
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

    sess.rolled = sess.pendingRoll;
    const tier = sess.revealTier;
    const pal = TIER_FX_PALETTES[tier] || TIER_FX_PALETTES.TETH;

    sound.playFoilRip(tier);
    getPackFx()?.burst(tier, getPackFxAnchorRect());
    $('packBurst').classList.add('boom');
    $('packFlashVeil')?.classList.add('flash');
    $('tearControls').style.display = 'none';
    if (pal.shake !== 'none') $('packModalBox')?.classList.add(`shake-${pal.shake}`);

    const dropStart = performance.now();
    const animateDrop = (ts) => {
      if (state.activePackSession !== sess) return;
      const dt = Math.min(1, (ts - dropStart) / 175);
      renderActivePackPouch(1, dt * dt);
      if (dt < 1) packAnimRaf = requestAnimationFrame(animateDrop);
      else {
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
    const isDup = getAllOccupiedChambers().some(({ chamber }) => chamber.anomaly.code === anom.code);
    const isNewCodex = !state.meta.discoveredAnomalies.includes(anom.code);
    const cardEl = createFullCardElement(anom, state.tick, null, state.artStyle);
    cardEl.style.width = '296px';
    const innerCard = cardEl.querySelector('.archival-card');
    if (innerCard) {
      innerCard.classList.add('is-revealing');
      packRevealTimers.push(setTimeout(() => innerCard.classList.remove('is-revealing'), 880));
    }
    mount.appendChild(cardEl);

    if (isDup) {
      stampText = 'ASCENDED · 升阶 Lv+1';
      stampKind = 'ascend';
    } else if (isNewCodex) {
      stampText = 'NEW ARCHIVE · 首次收录';
      stampKind = 'new';
    } else {
      stampText = 'CONTAINED · 核准入舱';
      stampKind = 'supply';
    }

    $('packModalKicker').textContent = `${anom.code} · ${anom.tier} / ${anom.scpClass}${isDup ? ' · 重复升阶 Lv+1' : ''}`;
    $('packModalTitle').textContent = anom.name;
    $('packRevealQuote').textContent = `${anom.quote}（${anom.type}）`;
    $('packLootList').innerHTML = `
      <div style="font-family:var(--mono);font-size:10px;font-weight:700;color:var(--bronze);margin-bottom:2px;">签收后请选择地下收容室安置：</div>
      <div class="pack-loot-row" style="--stagger-i:0;"><strong>1. ${anom.name}${isDup ? '（自动升阶）' : ''}</strong><span class="dc-tier" data-tier="${anom.tier}">${anom.tier} 异常</span></div>
      ${rolled.extras.map((ex, i) => `<div class="pack-loot-row" style="--stagger-i:${i + 1};"><span>${i + 2}. ${ex.label}</span><span style="font-family:var(--mono);font-size:10.5px;color:var(--blueprint-blue);">入站补给</span></div>`).join('')}
    `;
  } else {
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
      .map((ex, i) => `<div class="pack-loot-row" style="--stagger-i:${i};"><strong>${i + 1}. ${ex.label}</strong><span style="font-family:var(--mono);font-size:10.5px;color:var(--gold);">入底部手牌/编制</span></div>`)
      .join('');
  }

  sound.playCardWhoosh();
  sound.playReveal(tier);
  mount.style.display = 'block';
  const box = $('packModalBox');
  box.classList.add('is-revealed');
  box.scrollTop = 0;
  $('packPostActions').style.display = 'flex';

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
    }, 460),
  );
}

function deployPackSessionToSite() {
  const sess = state.activePackSession;
  if (!sess?.rolled) return;
  const { primaryAnomaly, extras } = sess.rolled;

  extras.forEach((ex) => {
    if (ex.type === 'grant') state.funds += ex.amount || 180;
    else if (ex.type === 'protocol' && ex.proto) {
      addHandItem({
        kind: 'protocol',
        protoId: ex.proto.id,
        tier: ex.proto.id === 'mnestics' ? 'HE' : 'TETH',
        name: ex.proto.name,
        subtitle: ex.proto.id === 'sra'
          ? '安装至楼层翼区 · 休谟稳态场'
          : ex.proto.id === 'faraday'
            ? '安装至楼层翼区 · 屏蔽模因'
            : ex.proto.id === 'mnestics'
              ? '全站显影脉冲 · 锁定逆模因'
              : '回稳+1 / 满SAN / 压制突破',
        sigil: ex.proto.icon,
        count: 1,
      });
    } else if (ex.type === 'mtf') addStaffMember('mtf');
    else if (ex.type === 'dclass') {
      for (let i = 0; i < (ex.count || 2); i++) addStaffMember('dclass');
    } else if (ex.type === 'clue') {
      addHandItem({ kind: 'clue', tier: 'WAW', name: '黑市禁忌密文', subtitle: '外交征召 MTF / 交叉研究', sigil: 'clue', count: 1 });
    } else if (ex.type === 'fear') {
      state.hume = Math.max(0.06, state.hume - 0.08);
      pushTicker('[黑市反噬] 走私件残留精神污染，站点休谟 -0.08！', 'warn');
    }
  });

  sound.playStamp();
  eventBus.emit('packOpened', sess);
  closePackModal();
  if (primaryAnomaly) {
    receiveAnomalyIntoSite(primaryAnomaly);
  } else {
    pushTicker(`[签收入站] ${sess.title} 全部战术装备与编制已送达 G0 及底部手牌栏！`, 'good');
    renderAll();
  }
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
    $('opsModal')?.classList.contains('open') ||
    $('victoryModal')?.classList.contains('open') ||
    $('gameoverModal')?.classList.contains('open'),
  );
}

function setSpeed(spd) {
  if (state.gameOver) return;
  state.speed = spd;
  $('btnPause')?.classList.toggle('active', spd === 0);
  $('btnSpeed1')?.classList.toggle('active', spd === 1);
  $('btnSpeed2')?.classList.toggle('active', spd === 2);
  $('pausedPill')?.classList.toggle('show', spd === 0);
  sound.playClick();
}

let lastFrame = performance.now();
let pixelAccum = 0;

function gameLoop(now) {
  const dt = Math.min(0.1, (now - lastFrame) / 1000);
  lastFrame = now;

  pixelAccum += dt;
  if (pixelAccum >= 0.09) {
    pixelAccum = 0;
    state.tick += 1;
    chamberCanvases.forEach((cv, chId) => {
      const found = findChamber(chId);
      if (found?.chamber?.anomaly) {
        renderStyledDiorama(cv, found.chamber.anomaly.anomalyData, state.tick);
      }
    });
    if (inspectorDioramaCanvas && state.inspectedChamberId) {
      const found = findChamber(state.inspectedChamberId);
      if (found?.chamber?.anomaly) renderStyledDiorama(inspectorDioramaCanvas, found.chamber.anomaly.anomalyData, state.tick);
    }
    if (state.activePackSession?.rolled?.primaryAnomaly) {
      const pcv = $('packRevealedCardMount')?.querySelector('.full-diorama-canvas');
      if (pcv) renderStyledDiorama(pcv, state.activePackSession.rolled.primaryAnomaly, state.tick);
    }
  }

  state.metaPhaseAccum += dt;
  if (state.metaPhaseAccum >= 1.8) {
    state.metaPhaseAccum = 0;
    state.metaPhase += 1;
  }

  if (state.speed > 0 && !state.gameOver && !isBlockingModalOpen()) {
    const simDt = dt * state.speed;

    // Cycle progression
    state.cycleElapsed += simDt;
    if (state.cycleElapsed >= state.cycleDuration) {
      resolveTimeCycle();
    } else {
      updateCycleBarDOM();
    }

    // Real-time personnel walking, elevator, fieldwork & physical breaches!
    stepPersonnelAndElevator(simDt);
    stepBreaches(simDt);

    // Periodic ambient Hume regen / unshielded hazard checks
    state.hazardAccum += simDt;
    if (state.hazardAccum >= 10) {
      state.hazardAccum = 0;
      const occ = getAllOccupiedChambers();
      const cloakedCount = occ.filter(({ chamber }) => isChamberAntimemeCloaked(chamber)).length;
      const unshieldedMemetic = occ.filter(
        ({ floor, chamber }) => chamber.anomaly.anomalyData.metaTrait === 'memetic' && !isChamberFaradayCovered(floor, chamber),
      );
      if (cloakedCount > 0 || unshieldedMemetic.length > 0) {
        state.hume = Math.max(0.03, state.hume - cloakedCount * 0.03 - unshieldedMemetic.length * 0.02);
        if (unshieldedMemetic.length > 0) {
          pushTicker(getMemeticWhisper(unshieldedMemetic[0].chamber.anomaly.anomalyData.sprite, state.whisperIdx++), 'warn');
        }
        updateHumeHUD();
      } else if (state.breaches.length === 0 && state.hume < 1.0) {
        const sraCount = state.floors.reduce(
          (sum, f) => sum + (f.equipment?.left && !f.equipment.left.damaged ? 1 : 0) + (f.equipment?.right && !f.equipment.right.damaged ? 1 : 0),
          0,
        );
        if (sraCount > 0) {
          state.hume = Math.min(1.0, state.hume + 0.02);
          updateHumeHUD();
        }
      }
    }

    if (state.kclassLeft !== null) {
      state.kclassLeft -= simDt;
      if ($('kclassCountdown')) $('kclassCountdown').textContent = `${Math.max(0, state.kclassLeft).toFixed(1)}s`;
      if (state.kclassLeft <= 0) triggerGameOver('ck');
    }
  }

  renderCorridorCanvasesNow();
  requestAnimationFrame(gameLoop);
}

function hydrateHudSigils() {
  if ($('btnPause')) $('btnPause').innerHTML = `${sigil('pause')} 暂停`;
  if ($('btnSpeed1')) $('btnSpeed1').innerHTML = `${sigil('play')} 1×`;
  if ($('btnSpeed2')) $('btnSpeed2').innerHTML = `${sigil('fast')} 2×`;
  if ($('btnOpenTech')) $('btnOpenTech').innerHTML = `${sigil('study')} 科技树 <strong id="techCountBadge">${state.unlockedTechs.size}/${TECH_NODES.length}</strong>`;
  if ($('btnOpenOps')) $('btnOpenOps').innerHTML = `${sigil('talk')} 研究/外交`;
  if ($('btnOpenCodex')) $('btnOpenCodex').innerHTML = `${sigil('archive')} 档案馆 <strong id="codexCount">${state.meta.discoveredAnomalies.length}/${ALL_ANOMALIES.length}</strong>`;
  if ($('btnNextCycleNow')) $('btnNextCycleNow').innerHTML = `${sigil('time')} 结算`;
}

function bindEvents() {
  $('btnPause')?.addEventListener('click', () => setSpeed(state.speed === 0 ? 1 : 0));
  $('btnSpeed1')?.addEventListener('click', () => setSpeed(1));
  $('btnSpeed2')?.addEventListener('click', () => setSpeed(2));
  $('btnNextCycleNow')?.addEventListener('click', () => { if (!state.gameOver) resolveTimeCycle(); });

  $('btnOpenTech')?.addEventListener('click', openTechModal);
  $('btnCloseTech')?.addEventListener('click', () => $('techModal')?.classList.remove('open'));
  $('techModal')?.addEventListener('click', (e) => { if (e.target === $('techModal')) $('techModal').classList.remove('open'); });

  $('btnOpenOps')?.addEventListener('click', openOpsModal);
  $('btnCloseOps')?.addEventListener('click', () => $('opsModal')?.classList.remove('open'));
  $('opsModal')?.addEventListener('click', (e) => { if (e.target === $('opsModal')) $('opsModal').classList.remove('open'); });
  $('btnRunStudy')?.addEventListener('click', executeCrossStudy);
  $('btnRunTalk')?.addEventListener('click', executeDiplomacyTalk);

  $('btnOpenCodex')?.addEventListener('click', openCodexModal);
  $('btnCloseCodex')?.addEventListener('click', () => $('codexModal')?.classList.remove('open'));
  $('codexModal')?.addEventListener('click', (e) => { if (e.target === $('codexModal')) $('codexModal').classList.remove('open'); });

  $('btnNewRunFromCodex')?.addEventListener('click', () => {
    if (!state.newRunArmed) {
      state.newRunArmed = true;
      state.codexResetArmed = false;
      sound.playClick();
      updateCodexFooterButtons();
      return;
    }
    clearSiteSave();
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
    state.meta = { discoveredAnomalies: [INITIAL_ANOMALIES[0].code], discoveredRecipes: [], bestCycle: 1, totalBreachesSuppressed: 0 };
    saveMeta();
    updateHUD();
    openCodexModal();
    pushTicker('[档案馆已重置] 永久图鉴与隐秘配方计数已重置为初始状态。', 'info');
  });

  $('btnContinueEndless')?.addEventListener('click', () => {
    state.endlessMode = true;
    $('victoryModal')?.classList.remove('open');
    setSpeed(1);
    pushTicker('[无尽模式启动] SITE-09 已进入无尽扩张阶段！', 'good');
  });
  $('btnVictoryRestart')?.addEventListener('click', () => { clearSiteSave(); location.reload(); });
  $('btnRestartRun')?.addEventListener('click', () => { clearSiteSave(); location.reload(); });

  $('btnCloseInspect')?.addEventListener('click', closeInspectorDrawer);
  $('btnCloseChoice')?.addEventListener('click', () => $('choiceModal')?.classList.remove('open'));
  $('btnClosePack')?.addEventListener('click', closePackModal);
  $('btnPlaceOnDesk')?.addEventListener('click', deployPackSessionToSite);

  // Foil Pack Swipe / Tap Tearing
  const heroPack = $('heroPackCanvas');
  heroPack?.addEventListener('pointermove', (e) => {
    const sess = state.activePackSession;
    if (!sess || sess.isCompleting || sess.rolled) return;
    const rect = heroPack.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    packTilt.x = (Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width)) - 0.5) * 2;
    packTilt.y = (Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height)) - 0.5) * 2;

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
  heroPack?.addEventListener('pointerleave', () => {
    if (isCanvasSwiping) return;
    packTilt = { x: 0, y: 0 };
    heroPack.classList.remove('is-interactive');
    heroPack.style.transform = '';
    if (state.activePackSession && !state.activePackSession.isCompleting && !state.activePackSession.rolled) {
      renderActivePackPouch(tearVal * 0.85, 0);
    }
  });
  heroPack?.addEventListener('pointerdown', (e) => {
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
  const endSwipe = () => {
    if (!isCanvasSwiping) return;
    isCanvasSwiping = false;
    heroPack?.classList.remove('is-ripping');
    if (canvasSwipeMaxDist < 32 || tearVal >= 0.12) finishTear();
    else {
      tearVal = 0;
      lastTearTickVal = 0;
      updateTearUi(0);
      renderActivePackPouch(0, 0);
    }
  };
  heroPack?.addEventListener('pointerup', endSwipe);
  heroPack?.addEventListener('pointercancel', endSwipe);
  heroPack?.addEventListener('click', () => {
    const sess = state.activePackSession;
    if (sess && !sess.isCompleting && !sess.rolled) finishTear();
  });

  const track = $('tearTrack');
  track?.addEventListener('pointerdown', (e) => {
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
  track?.addEventListener('pointermove', (e) => {
    if (!isTearing) return;
    const sess = state.activePackSession;
    if (!sess || sess.isCompleting || sess.rolled) return;
    const rect = track.getBoundingClientRect();
    tearVal = Math.max(0, Math.min(1, (e.clientX - rect.left) / Math.max(1, rect.width)));
    updateTearUi(tearVal);
    renderActivePackPouch(tearVal * 0.85, 0);
    if (tearVal > 0.70) {
      isTearing = false;
      finishTear();
    }
  });
  const endTrack = () => {
    if (!isTearing) return;
    isTearing = false;
    track?.classList.remove('is-tearing');
    finishTear();
  };
  track?.addEventListener('pointerup', endTrack);
  track?.addEventListener('pointercancel', endTrack);
  track?.addEventListener('click', () => {
    const sess = state.activePackSession;
    if (sess && !sess.isCompleting && !sess.rolled) finishTear();
  });

  window.addEventListener('keydown', (e) => {
    if (e.code === 'Space' && !e.repeat) {
      e.preventDefault();
      setSpeed(state.speed === 0 ? 1 : 0);
    } else if (e.key === 'Escape') {
      state.selectedStaffId = null;
      state.armedHandId = null;
      closeInspectorDrawer();
      closePackModal();
      $('codexModal')?.classList.remove('open');
      $('techModal')?.classList.remove('open');
      $('opsModal')?.classList.remove('open');
      $('choiceModal')?.classList.remove('open');
      renderAll();
    }
  });

  window.addEventListener('beforeunload', () => saveSiteNow());
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') saveSiteNow();
  });
}

function init() {
  document.body.dataset.art = 'styleA';
  const restored = tryRestoreSiteSave();
  hydrateHudSigils();
  if (!restored || Object.keys(state.shelfStock || {}).length === 0) {
    restockPackShelf();
  }
  bindEvents();
  renderAll();
  if (restored) {
    setSpeed(0);
    pushTicker(`[自动续档] 已恢复第 ${String(state.cycle).padStart(2, '0')} 周期 SITE-09 地下多层站点（已暂停，点击 1× 或按 Space 继续）。`, 'good');
  } else {
    pushTicker('SITE-09 地下多层剖面站点上线！点收容室【巡检】派特工乘电梯下楼揭黑条；点底部转运袋撕箔收容新异常；用【封门 / 落闸 / 封层】三道物理防线遏制突破！', 'good');
    saveSiteNow();
  }
  requestAnimationFrame(gameLoop);
}

init();
