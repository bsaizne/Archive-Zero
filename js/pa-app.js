/* ARCHIVE ZERO v0.9.0 — SITE-09 ARCHITECT (Prison Architect × SCP Foundation)
   Full-Viewport 2D Top-Down Canvas Simulation | A* Pathfinding | Power Grid | Lockdown | Foil Packs | 13-Node Tech Tree */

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
} from './registries/facility-registry.js';
import {
  ANTIMEME_CONFIG,
  ensureAntimemeState,
  touchAntimemeCard,
  computeAntimemeStage,
} from './registries/meta-ui-registry.js';
import {
  TILE_SIZE,
  GRID_W,
  GRID_H,
  T_BEDROCK,
  T_FLOOR,
  T_WALL,
  T_ISOLATION,
  DOOR_SPECS,
  OBJECT_SPECS,
  inBounds,
  createInitialSiteWorld,
  recomputePowerGrid,
  getDoorAt,
  getObjectAt,
  getCellAt,
  isDoorBlocking,
  findPath,
  tryZoneContainmentCell,
} from './pa-world.js';
import { renderSiteCanvas } from './pa-renderer.js';
import { renderStyledDiorama } from './pixel-art.js';
import { sigil } from './sigils.js';
import { renderFoilPack, PackRevealFX, TIER_FX_PALETTES } from './pack.js';
import { createFullCardElement } from './card.js';
import { sound } from './audio.js';

const $ = (id) => document.getElementById(id);
const WEATHER_ORDER = ['clear', 'dusk', 'rain', 'aurora', 'embers'];
const META_KEY = 'archive_zero_meta_v3';
const PA_SAVE_KEY = 'archive_zero_pa_v9';

export const eventBus = {
  listeners: {},
  on(ev, fn) { (this.listeners[ev] ||= []).push(fn); },
  emit(ev, p) { (this.listeners[ev] || []).forEach((fn) => fn(p)); },
};

function uid(prefix = 'id') {
  return `${prefix}-${Math.random().toString(36).slice(2, 8)}`;
}

function loadMeta() {
  try {
    const raw = localStorage.getItem(META_KEY);
    if (raw) {
      const p = JSON.parse(raw);
      return {
        discoveredAnomalies: Array.isArray(p.discoveredAnomalies) ? p.discoveredAnomalies : [INITIAL_ANOMALIES[0].code],
        discoveredRecipes: Array.isArray(p.discoveredRecipes) ? p.discoveredRecipes : [],
        bestCycle: Number(p.bestCycle || 1),
        totalBreachesSuppressed: Number(p.totalBreachesSuppressed || 0),
      };
    }
  } catch {}
  return { discoveredAnomalies: [INITIAL_ANOMALIES[0].code], discoveredRecipes: [], bestCycle: 1, totalBreachesSuppressed: 0 };
}

function saveMeta() {
  try { localStorage.setItem(META_KEY, JSON.stringify(state.meta)); } catch {}
}

function createInitialStaff() {
  return [
    {
      id: 'st-lin', name: '特工 · 林恪', kind: 'agent', tier: 'TETH',
      san: 100, maxSan: 100, equippedEgo: null,
      x: 18.5, y: 5.5, angle: 0, state: 'idle', path: [],
      targetCellId: null, targetBreachId: null, targetBedId: null,
      workElapsed: 0, workDuration: 5, attackCd: 0,
    },
    {
      id: 'st-d1', name: 'D 级人员 #1', kind: 'dclass', tier: 'ZAYIN',
      san: 60, maxSan: 60, equippedEgo: null,
      x: 21.5, y: 5.5, angle: 0, state: 'idle', path: [],
      targetCellId: null, targetBreachId: null, targetBedId: null,
      workElapsed: 0, workDuration: 5, attackCd: 0,
    },
    {
      id: 'st-d2', name: 'D 级人员 #2', kind: 'dclass', tier: 'ZAYIN',
      san: 60, maxSan: 60, equippedEgo: null,
      x: 23.5, y: 5.5, angle: 0, state: 'idle', path: [],
      targetCellId: null, targetBreachId: null, targetBedId: null,
      workElapsed: 0, workDuration: 5, attackCd: 0,
    },
  ];
}

const state = {
  artStyle: 'styleA',
  meta: loadMeta(),
  world: createInitialSiteWorld(INITIAL_ANOMALIES[0]),
  staff: createInitialStaff(),
  inventory: {
    amnestics: 1,
    mnestics: 0,
    egos: [], // [{ id, name, tier }]
    clues: [], // [{ id, name, tier }]
  },
  breaches: [],
  fxList: [],
  camera: { x: 0, y: 0, scale: 0.85 },
  utilitiesView: false,
  activeCategory: 'select',
  activeTool: 'select',
  hoverTile: null,
  selectedStaffId: null,
  selectedCellId: null,
  pendingAnomaly: null,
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
  tick: 0,
  activePackSession: null,
  pendingMandatoryChoice: false,
  shelfStock: {},
  codexResetArmed: false,
  newRunArmed: false,
  lastSavedAt: null,
  tickers: [],
};

let inspectorDioramaCanvas = null;

function getCurrentTechMods() {
  return getTechModifiers(state.unlockedTechs);
}

function getLivingStaff() {
  return state.staff.filter((s) => s.state !== 'dead');
}

function getOccupiedCells() {
  return state.world.cells.filter((c) => Boolean(c.anomaly));
}

function cellCenter(cell) {
  return { x: (cell.x1 + cell.x2 + 1) / 2, y: (cell.y1 + cell.y2 + 1) / 2 };
}

function isCellCoveredBy(cell, objType) {
  const cc = cellCenter(cell);
  const spec = OBJECT_SPECS[objType];
  if (!spec) return false;
  const mult = objType === 'sra' ? (getCurrentTechMods().sraRadiusMult || 1) : 1;
  const r = spec.radius * mult;
  return state.world.objects.some(
    (o) => o.type === objType && o.powered && !o.damaged && Math.hypot((o.tx + 0.5) - cc.x, (o.ty + 0.5) - cc.y) <= r,
  );
}

function isCellCloakedAntimeme(cell) {
  if (!cell?.anomaly || cell.anomaly.anomalyData?.metaTrait !== 'antimeme') return false;
  const cloaked = computeAntimemeStage(cell.anomaly, false) === 'cloaked';
  cell.anomaly._cloaked = cloaked;
  return cloaked;
}

function computeCellStipend(cell) {
  if (!cell?.anomaly) return 0;
  const ad = cell.anomaly.anomalyData;
  if (ad.breached || isCellCloakedAntimeme(cell)) return 0;
  const base = SCP_ECONOMY.tierCycleStipend[ad.tier] || 40;
  const lvMult = 1 + ((cell.anomaly.level || 1) - 1) * 0.3;
  return Math.round(base * lvMult);
}

function computeExpectedNet() {
  const occ = getOccupiedCells();
  const stipend = occ.reduce((sum, c) => sum + computeCellStipend(c), 0);
  const upkeep = computeSiteUpkeep({
    cycle: state.cycle,
    anomalyCount: Math.max(1, occ.length),
    staffCount: Math.max(1, getLivingStaff().length),
    techMods: getCurrentTechMods(),
  });
  return { stipend, upkeep, net: stipend - upkeep };
}

function getCurrentClearance() {
  const occ = getOccupiedCells();
  const safe = occ.filter((c) => !c.anomaly.anomalyData.breached && !isCellCloakedAntimeme(c)).length;
  const dec = occ.reduce((sum, c) => sum + (c.anomaly.anomalyData.rules?.filter((r) => r.revealed).length || 0), 0);
  return computeO5Clearance({ safeAnomalyCount: safe, decryptedRulesCount: dec, unlockedTechCount: state.unlockedTechs.size });
}

function pushFx(fx) {
  state.fxList.push({
    ...fx,
    startAt: performance.now(),
    duration: fx.duration || 500,
    seed: Math.random() * Math.PI * 2,
  });
}

/* =========================================================
   CAMERA (AUTO-FIT, PAN & ZOOM)
   ========================================================= */
function fitCameraToSite() {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const worldPxW = GRID_W * TILE_SIZE;
  const worldPxH = GRID_H * TILE_SIZE;
  const padTop = vw <= 600 ? 132 : 56;
  const padBot = vw <= 600 ? 112 : 68;
  const availW = Math.max(200, vw - 16);
  const availH = Math.max(200, vh - padTop - padBot);
  const minS = vw <= 520 ? 0.23 : 0.32;
  const scale = Math.max(minS, Math.min(1.05, Math.min(availW / worldPxW, availH / worldPxH)));
  state.camera.scale = scale;
  state.camera.x = Math.round((vw - worldPxW * scale) / 2);
  state.camera.y = Math.round(padTop + (availH - worldPxH * scale) / 2);
}

function screenToWorldTile(clientX, clientY) {
  const wx = (clientX - state.camera.x) / state.camera.scale;
  const wy = (clientY - state.camera.y) / state.camera.scale;
  return { tx: Math.floor(wx / TILE_SIZE), ty: Math.floor(wy / TILE_SIZE), fx: wx / TILE_SIZE, fy: wy / TILE_SIZE };
}

function zoomCamera(factor, cx = window.innerWidth / 2, cy = window.innerHeight / 2) {
  const old = state.camera.scale;
  const next = Math.max(0.30, Math.min(1.85, old * factor));
  const wx = (cx - state.camera.x) / old;
  const wy = (cy - state.camera.y) / old;
  state.camera.scale = next;
  state.camera.x = cx - wx * next;
  state.camera.y = cy - wy * next;
}

/* =========================================================
   TICKER & AUTO-SAVE
   ========================================================= */
function renderTickersDOM() {
  const el = $('deskTicker');
  if (!el) return;
  el.innerHTML = state.tickers
    .map((t) => `<div class="ticker-item ${t.type}" data-tk-id="${t.id}" title="点击关闭">${t.text}</div>`)
    .join('');
  el.querySelectorAll('.ticker-item').forEach((n) => {
    n.addEventListener('click', (e) => {
      e.stopPropagation();
      dismissTicker(n.dataset.tkId);
    });
  });
}

function dismissTicker(id) {
  const i = state.tickers.findIndex((t) => t.id === id);
  if (i === -1) return;
  if (state.tickers[i]._timer) clearTimeout(state.tickers[i]._timer);
  state.tickers.splice(i, 1);
  renderTickersDOM();
}

function pushTicker(text, type = 'info') {
  const id = uid('tk');
  const dur = type === 'warn' ? 7600 : 5000;
  const item = { id, text, type, _timer: null };
  item._timer = setTimeout(() => {
    const dom = document.querySelector(`.ticker-item[data-tk-id="${id}"]`);
    if (dom) {
      dom.classList.add('is-fading');
      setTimeout(() => dismissTicker(id), 250);
    } else dismissTicker(id);
  }, dur);
  state.tickers.unshift(item);
  while (state.tickers.length > 2) {
    const old = state.tickers.pop();
    if (old?._timer) clearTimeout(old._timer);
  }
  renderTickersDOM();
}

let saveDebounce = null;
function clearSave() {
  if (saveDebounce) clearTimeout(saveDebounce);
  saveDebounce = null;
  state.lastSavedAt = null;
  try { localStorage.removeItem(PA_SAVE_KEY); } catch {}
}

function saveRunNow() {
  if (state.gameOver) return;
  try {
    const snap = {
      version: 9,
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
      inventory: state.inventory,
      staff: state.staff.map((s) => ({ ...s, path: [] })),
      breaches: state.breaches.map((b) => ({ ...b, path: [] })),
      pendingAnomaly: state.pendingAnomaly,
      world: {
        width: state.world.width,
        height: state.world.height,
        tiles: state.world.tiles.map((row) => Array.from(row)),
        cables: state.world.cables.map((row) => Array.from(row)),
        doors: state.world.doors,
        cells: state.world.cells,
        objects: state.world.objects,
        lockdown: state.world.lockdown,
      },
    };
    localStorage.setItem(PA_SAVE_KEY, JSON.stringify(snap));
    state.lastSavedAt = snap.savedAt;
  } catch {}
}

function scheduleSave() {
  if (state.gameOver) return;
  if (saveDebounce) clearTimeout(saveDebounce);
  saveDebounce = setTimeout(() => { saveDebounce = null; saveRunNow(); }, 300);
}

function tryRestoreSave() {
  try {
    const raw = localStorage.getItem(PA_SAVE_KEY);
    if (!raw) return false;
    const s = JSON.parse(raw);
    if (!s || s.version !== 9 || !s.world?.tiles) return false;
    state.cycle = Number(s.cycle || 1);
    state.cycleElapsed = Number(s.cycleElapsed || 0);
    state.funds = Number(s.funds ?? SCP_ECONOMY.initialFunds);
    state.hume = Number(s.hume ?? 0.96);
    state.kclassLeft = typeof s.kclassLeft === 'number' ? s.kclassLeft : null;
    state.insights = {
      reality: Number(s.insights?.reality || 0),
      memetic: Number(s.insights?.memetic || 0),
      antimeme: Number(s.insights?.antimeme || 0),
      entity: Number(s.insights?.entity || 0),
    };
    state.unlockedTechs = new Set(Array.isArray(s.unlockedTechs) ? s.unlockedTechs : []);
    state.warningLockedThisCycle = new Set(Array.isArray(s.warningLockedThisCycle) ? s.warningLockedThisCycle : []);
    state.consecutiveDeficits = Number(s.consecutiveDeficits || 0);
    state.victoryShown = Boolean(s.victoryShown);
    state.endlessMode = Boolean(s.endlessMode);
    state.recruitCounter = Number(s.recruitCounter || 0);
    state.dclassCounter = Number(s.dclassCounter || 2);
    state.breachesSuppressedThisRun = Number(s.breachesSuppressedThisRun || 0);
    state.shelfStock = s.shelfStock || {};
    state.inventory = s.inventory || { amnestics: 1, mnestics: 0, egos: [], clues: [] };
    state.staff = Array.isArray(s.staff) ? s.staff : createInitialStaff();
    state.breaches = Array.isArray(s.breaches) ? s.breaches : [];
    state.pendingAnomaly = s.pendingAnomaly || null;
    state.world = {
      width: GRID_W,
      height: GRID_H,
      tiles: s.world.tiles.map((row) => Uint8Array.from(row)),
      cables: s.world.cables.map((row) => Uint8Array.from(row)),
      powered: Array.from({ length: GRID_H }, () => new Uint8Array(GRID_W)),
      doors: s.world.doors || [],
      cells: s.world.cells || [],
      objects: s.world.objects || [],
      lockdown: Boolean(s.world.lockdown),
    };
    recomputePowerGrid(state.world);
    state.lastSavedAt = Number(s.savedAt || Date.now());
    return true;
  } catch {
    return false;
  }
}

/* =========================================================
   HUD, TOOLBAR & CONTEXT PILL RENDERERS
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
  const { stipend, upkeep, net } = computeExpectedNet();
  const netEl = $('netFlowVal');
  if (netEl) {
    netEl.textContent = `+${stipend}/-${upkeep}`;
    netEl.style.color = net < 0 ? 'var(--stamp-red)' : '#215b46';
  }
  if ($('insightSummary')) {
    const i = state.insights;
    $('insightSummary').textContent = `${i.reality}·${i.memetic}·${i.antimeme}·${i.entity}`;
  }
  if ($('techCountBadge')) $('techCountBadge').textContent = `${state.unlockedTechs.size}/${TECH_NODES.length}`;
  if ($('codexCount')) $('codexCount').textContent = `${state.meta.discoveredAnomalies.length}/${ALL_ANOMALIES.length}`;
  if ($('cycleNum')) $('cycleNum').textContent = String(state.cycle).padStart(2, '0');

  const clearance = getCurrentClearance();
  const anyReady = TECH_NODES.some((n) => canUnlockTech(n.id, { funds: state.funds, insights: state.insights, unlockedTechs: state.unlockedTechs, clearance }).ok);
  $('btnOpenTech')?.classList.toggle('gold', anyReady);

  $('btnUtilities')?.classList.toggle('is-on', state.utilitiesView);
  const ldBtn = $('btnLockdown');
  if (ldBtn) {
    ldBtn.classList.toggle('is-active', state.world.lockdown);
    ldBtn.innerHTML = `${sigil(state.world.lockdown ? 'lock' : 'bulkhead')} ${state.world.lockdown ? '解除封锁' : '紧急封锁'}`;
  }

  updateCycleBarDOM();
  updateHumeHUD();
  renderContextPill();
  renderSubbar();
}

function updateCycleBarDOM() {
  const pct = Math.min(1, state.cycleElapsed / state.cycleDuration);
  if ($('cycleBarFill')) $('cycleBarFill').style.width = `${(pct * 100).toFixed(1)}%`;
  if ($('cycleSecLeft')) $('cycleSecLeft').textContent = `${Math.max(0, state.cycleDuration - state.cycleElapsed).toFixed(0)}s`;
}

function updateHumeHUD() {
  if ($('humeVal')) $('humeVal').textContent = `${state.hume.toFixed(2)} Hm`;
  if (state.hume <= 0.25 && state.kclassLeft === null && !state.gameOver) {
    state.kclassLeft = 20;
    sound.playAlarm();
    pushTicker('[CK 级现实重构预警] 休谟低于 0.25！20 秒内未稳住将导致站点毁灭！', 'warn');
  } else if (state.hume > 0.28 && state.kclassLeft !== null) {
    state.kclassLeft = null;
    pushTicker('[CK 级警报解除] 休谟已回升至安全线以上！', 'good');
  }
  $('kclassBanner')?.classList.toggle('show', state.kclassLeft !== null && !state.gameOver);
  if (state.kclassLeft !== null && $('kclassCountdown')) {
    $('kclassCountdown').textContent = `${Math.max(0, state.kclassLeft).toFixed(1)}s`;
  }
}

function renderContextPill() {
  const pill = $('paContextPill');
  const txt = $('paContextText');
  const acts = $('paContextActions');
  if (!pill || !txt || !acts) return;

  pill.classList.remove('show', 'is-alert');
  acts.innerHTML = '';

  if (state.pendingAnomaly) {
    pill.classList.add('show');
    txt.textContent = `待入舱收容：【${state.pendingAnomaly.name}】(${state.pendingAnomaly.tier}) — 请点击地图上高亮的空收容室入驻！`;
    const btn = document.createElement('button');
    btn.className = 'btn btn-gold';
    btn.textContent = '自动入驻空舱';
    btn.addEventListener('click', autoAssignPendingAnomaly);
    acts.appendChild(btn);
    return;
  }

  if (state.breaches.length > 0) {
    pill.classList.add('show', 'is-alert');
    const summary = state.breaches.map((b) => `${b.shortName}${b.domain === 'antimeme' && !b.revealed ? '(隐身)' : ''}`).join(' / ');
    txt.textContent = `收容暴动（${state.breaches.length}/${SCP_ECONOMY.maxSimultaneousBreachesForNuke} 核爆阈值）：${summary}`;
    const btn = document.createElement('button');
    btn.className = 'btn btn-gold';
    btn.textContent = '全员出警拦截';
    btn.addEventListener('click', () => dispatchCombatToBreach(state.breaches[0].id));
    acts.appendChild(btn);
    return;
  }

  const genDown = state.world.objects.some((o) => o.type === 'generator' && o.damaged);
  if (genDown) {
    pill.classList.add('show', 'is-alert');
    txt.textContent = '全站断电警报：主发电机已损毁！远程电控闸已失锁，请点击发电机抢修（₵45）！';
  }
}

const SUBTOOLS_BY_CAT = {
  select: [],
  build: [
    { id: 'wall',        label: '混凝土墙',   cost: 10, desc: '建造厚墙围合新收容室或防线' },
    { id: 'demolish',    label: '开挖/拆墙',  cost: 5,  desc: '开挖基岩或拆除墙体铺为混凝土地板' },
    { id: 'isolation',   label: '铅壁隔离地', cost: 20, desc: '铺设防模因双层铅壁隔离地板' },
    { id: 'door_std',    label: '普通安保门', cost: 25, desc: '安装普通滑轨门（90 HP）' },
    { id: 'door_blast',  label: '重型防爆门', cost: 60, desc: '安装重型防爆门（260 HP，支持紧急封锁）' },
    { id: 'door_remote', label: '远程电控闸', cost: 90, desc: '通电防爆闸（380 HP，断电会失锁）' },
    { id: 'zone_cell',   label: '划定收容室', cost: 0,  desc: '点击任意带门封闭房间划定为新收容室' },
  ],
  objects: [
    { id: 'cable',         label: '供电电缆',     cost: 5,   desc: '铺设电缆将发电机电力送往防爆闸与稳定锚' },
    { id: 'obj_generator', label: '站点主发电机', cost: 120, desc: '为相连电缆网、远程闸与稳定锚供电' },
    { id: 'obj_sra',       label: '斯克兰顿锚',   cost: 75,  reqTech: 'R1', desc: 'R=5.8格休谟稳态力场（需供电）' },
    { id: 'obj_faraday',   label: '法拉第屏蔽笼', cost: 70,  reqTech: 'M1', desc: 'R=5.2格模因屏蔽场（需供电）' },
    { id: 'obj_bed',       label: '心理休养床',   cost: 80,  desc: '供低 SAN 特工自动躺下快速回理智' },
  ],
  staff: [
    { id: 'hire_dclass', label: 'D 级人员 ×1', cost: 25, desc: '廉价外勤，从入口大厅步入站点' },
    { id: 'hire_agent',  label: '站点特工 ×1', cost: 95, reqTech: 'C1', desc: '专业收容员，可巡检、穿戴 E.G.O 与镇压' },
    { id: 'hire_mtf',    label: 'MTF 九尾狐',  cost: 165, reqTech: 'C3', desc: '重装机动特遣队，无惧高危镇压' },
  ],
  protocols: [
    { id: 'use_amnestics', label: 'A级记忆删除剂', cost: 55, reqTech: 'M2', isInv: 'amnestics', desc: '点异常回稳+1 / 点特工满SAN / 点突破压制+55%' },
    { id: 'use_mnestics',  label: 'W级显影脉冲',   cost: 65, reqTech: 'M2', isInv: 'mnestics',  desc: '点地图任意处发射全站青色显影声呐波，照出隐身逆模因' },
    { id: 'use_ego',       label: '穿戴 E.G.O',    cost: 0,  reqTech: 'C2', isInv: 'egos',      desc: '点击地图上的站点特工为其穿戴已提取的 E.G.O 武装' },
  ],
};

function setCategory(cat) {
  state.activeCategory = cat;
  document.querySelectorAll('.pa-cat-btn').forEach((b) => b.classList.toggle('active', b.dataset.cat === cat));
  const tools = SUBTOOLS_BY_CAT[cat] || [];
  if (cat === 'select' || tools.length === 0) {
    state.activeTool = 'select';
  } else {
    state.activeTool = tools[0].id;
    // Auto-enable Utilities view when selecting cable or generator for effortless Prison-Architect wiring!
    if (cat === 'objects' && !state.utilitiesView) {
      state.utilitiesView = true;
    }
  }
  const cv = $('siteCanvas');
  cv?.classList.toggle('is-tool', state.activeTool !== 'select');
  updateHUD();
}

function renderSubbar() {
  const bar = $('paSubbar');
  if (!bar) return;
  const tools = SUBTOOLS_BY_CAT[state.activeCategory] || [];
  if (tools.length === 0) {
    bar.classList.remove('open');
    bar.innerHTML = '';
    return;
  }
  bar.classList.add('open');
  bar.innerHTML = tools
    .map((t) => {
      const invCount = t.isInv === 'egos'
        ? state.inventory.egos.length
        : t.isInv
          ? (state.inventory[t.isInv] || 0)
          : 0;
      const techOk = !t.reqTech || state.unlockedTechs.has(t.reqTech) || invCount > 0;
      const active = state.activeTool === t.id;
      const costText = invCount > 0
        ? `库存 ×${invCount}`
        : !techOk
          ? `锁 ${t.reqTech}`
          : t.cost > 0
            ? `₵${t.cost}`
            : '免费';
      return `
        <button class="pa-tool-btn ${active ? 'active' : ''}" data-tool="${t.id}" title="${t.desc}" ${!techOk ? 'disabled' : ''}>
          <span>${t.label}</span>
          <span class="pa-tool-cost">${costText}</span>
        </button>
      `;
    })
    .join('');

  bar.querySelectorAll('[data-tool]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const tid = btn.dataset.tool;
      if (tid.startsWith('hire_')) {
        hirePersonnelFromEntrance(tid);
        return;
      }
      state.activeTool = tid;
      $('siteCanvas')?.classList.toggle('is-tool', state.activeTool !== 'select');
      sound.playClick();
      renderSubbar();
    });
  });
}

function hirePersonnelFromEntrance(toolId) {
  const map = {
    hire_dclass: { kind: 'dclass', cost: 25, reqTech: null },
    hire_agent:  { kind: 'agent',  cost: 95, reqTech: 'C1' },
    hire_mtf:    { kind: 'mtf',    cost: 165, reqTech: 'C3' },
  };
  const cfg = map[toolId];
  if (!cfg) return;
  if (cfg.reqTech && !state.unlockedTechs.has(cfg.reqTech)) {
    pushTicker(`需先在科技树解锁「${cfg.reqTech}」！`, 'info');
    openTechModal();
    return;
  }
  if (state.funds < cfg.cost) {
    pushTicker(`预算不足：征召需要 ₵${cfg.cost}。`, 'warn');
    return;
  }
  state.funds -= cfg.cost;
  const st = spawnStaffAtEntrance(cfg.kind);
  sound.playStamp();
  pushTicker(`[人员报到] ${st.name} 已从南侧入口进入 SITE-09！`, 'good');
  updateHUD();
  scheduleSave();
}

function spawnStaffAtEntrance(kind, customName = null) {
  let name = customName;
  let tier = 'TETH';
  let maxSan = 100;
  if (kind === 'dclass') {
    state.dclassCounter += 1;
    name = name || `D 级人员 #${state.dclassCounter}`;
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
    id: uid('st'), name, kind, tier, san: maxSan, maxSan, equippedEgo: null,
    x: 20.5 + (Math.random() - 0.5) * 1.4, y: 22.2, angle: -Math.PI / 2,
    state: 'moving', path: [], targetCellId: null, targetBreachId: null, targetBedId: null,
    workElapsed: 0, workDuration: 5, attackCd: 0,
  };
  unit.path = findPath(state.world, unit.x, unit.y, 19 + Math.floor(Math.random() * 4), 5, { actorKind: 'staff' }) || [];
  state.staff.push(unit);
  return unit;
}

/* =========================================================
   MAP BUILD / PAINT / CLICK-IN-WORLD INTERACTION
   ========================================================= */
function applyToolAtTile(tx, ty, isDragPaint = false) {
  if (!inBounds(tx, ty)) return;
  const world = state.world;
  const tool = state.activeTool;

  // 0. Pending Anomaly Placement overrides normal clicks!
  if (state.pendingAnomaly) {
    const cell = getCellAt(world, tx, ty);
    if (cell && !cell.anomaly) {
      placePendingAnomalyInCell(cell.id);
    }
    return;
  }

  // 1. Build Tools
  if (tool === 'wall') {
    if (world.tiles[ty][tx] === T_WALL) return;
    if (getDoorAt(world, tx, ty) || getObjectAt(world, tx, ty) || getCellAt(world, tx, ty)?.anomaly) return;
    if (state.funds < 10) { if (!isDragPaint) pushTicker('预算不足（需 ₵10）。', 'warn'); return; }
    state.funds -= 10;
    world.tiles[ty][tx] = T_WALL;
    sound.playClick();
    updateHUD();
    scheduleSave();
    return;
  }

  if (tool === 'demolish') {
    const door = getDoorAt(world, tx, ty);
    if (door) {
      world.doors = world.doors.filter((d) => d.id !== door.id);
      world.tiles[ty][tx] = T_FLOOR;
      sound.playClick();
      scheduleSave();
      return;
    }
    if (world.tiles[ty][tx] !== T_WALL && world.tiles[ty][tx] !== T_BEDROCK) return;
    if (state.funds < 5) { if (!isDragPaint) pushTicker('预算不足（需 ₵5）。', 'warn'); return; }
    state.funds -= 5;
    world.tiles[ty][tx] = T_FLOOR;
    sound.playClick();
    updateHUD();
    scheduleSave();
    return;
  }

  if (tool === 'isolation') {
    if (world.tiles[ty][tx] === T_WALL || world.tiles[ty][tx] === T_BEDROCK || world.tiles[ty][tx] === T_ISOLATION) return;
    if (state.funds < 20) { if (!isDragPaint) pushTicker('预算不足（需 ₵20）。', 'warn'); return; }
    state.funds -= 20;
    world.tiles[ty][tx] = T_ISOLATION;
    const c = getCellAt(world, tx, ty);
    if (c) c.isolated = true;
    sound.playClick();
    updateHUD();
    scheduleSave();
    return;
  }

  if (tool === 'cable') {
    if (world.cables[ty][tx]) return;
    if (state.funds < 5) { if (!isDragPaint) pushTicker('预算不足（需 ₵5）。', 'warn'); return; }
    state.funds -= 5;
    world.cables[ty][tx] = 1;
    recomputePowerGrid(world);
    sound.playClick();
    updateHUD();
    scheduleSave();
    return;
  }

  if (isDragPaint) return; // Non-paintable tools only trigger on click!

  if (tool.startsWith('door_')) {
    const dType = tool.slice(5);
    const spec = DOOR_SPECS[dType];
    if (!spec) return;
    if (getDoorAt(world, tx, ty)) return;
    if (state.funds < spec.cost) { pushTicker(`预算不足：安装${spec.name}需 ₵${spec.cost}。`, 'warn'); return; }
    // Infer door orientation from neighboring walls
    const leftWall = inBounds(tx - 1, ty) && world.tiles[ty][tx - 1] === T_WALL;
    const rightWall = inBounds(tx + 1, ty) && world.tiles[ty][tx + 1] === T_WALL;
    const orient = (leftWall || rightWall) ? 'h' : 'v';
    state.funds -= spec.cost;
    world.tiles[ty][tx] = T_FLOOR;
    world.doors.push({
      id: `door-${tx}-${ty}-${uid('d')}`,
      tx, ty, type: dType, orient, label: spec.name,
      hp: spec.maxHp, maxHp: spec.maxHp, broken: false, mode: 'auto', openAmt: 0, powered: false,
    });
    recomputePowerGrid(world);
    sound.playStamp();
    pushTicker(`[安装门禁] 已安装【${spec.name}】${dType === 'remote' ? '（请确保接入供电电缆）' : ''}。`, 'good');
    updateHUD();
    scheduleSave();
    return;
  }

  if (tool === 'zone_cell') {
    const res = tryZoneContainmentCell(world, tx, ty);
    if (res.ok) {
      sound.playUnlock();
      pushTicker(`[收容室竣工] 已划定新收容室【${res.cell.id}】${res.cell.isolated ? '（铅壁隔离型）' : ''}！`, 'good');
      scheduleSave();
    } else {
      pushTicker(`[划定失败] ${res.reason}`, 'warn');
    }
    return;
  }

  if (tool.startsWith('obj_')) {
    const oType = tool.slice(4);
    const spec = OBJECT_SPECS[oType];
    if (!spec) return;
    if (spec.reqTech && !state.unlockedTechs.has(spec.reqTech)) {
      pushTicker(`【${spec.name}】需先在科技树解锁「${spec.reqTech}」！`, 'info');
      openTechModal();
      return;
    }
    if (world.tiles[ty][tx] === T_WALL || world.tiles[ty][tx] === T_BEDROCK || getObjectAt(world, tx, ty) || getDoorAt(world, tx, ty)) {
      pushTicker('请将设施放置在空旷的室内地板上。', 'warn');
      return;
    }
    if (state.funds < spec.cost) { pushTicker(`预算不足：建造${spec.name}需 ₵${spec.cost}。`, 'warn'); return; }
    state.funds -= spec.cost;
    world.objects.push({
      id: uid('obj'), type: oType, tx, ty, hp: spec.maxHp, maxHp: spec.maxHp, damaged: false, powered: false,
    });
    recomputePowerGrid(world);
    sound.playStamp();
    pushTicker(`[设施部署] 已安装【${spec.name}】${spec.needsPower ? '（需靠近通电电缆激活力场）' : ''}！`, 'good');
    updateHUD();
    scheduleSave();
    return;
  }

  // Tactical Protocols
  if (tool === 'use_mnestics') {
    fireMnesticSonarAt(tx + 0.5, ty + 0.5);
    return;
  }
  if (tool === 'use_amnestics') {
    applyAmnesticsAt(tx + 0.5, ty + 0.5);
    return;
  }
  if (tool === 'use_ego') {
    applyEgoAt(tx + 0.5, ty + 0.5);
    return;
  }

  // Default Select / Order Mode
  handleSelectClick(tx, ty);
}

function handleSelectClick(tx, ty) {
  const world = state.world;
  const fx = tx + 0.5;
  const fy = ty + 0.5;

  // 1. Check if clicking a damaged/broken Object or Door to repair!
  const obj = getObjectAt(world, tx, ty);
  if (obj && obj.damaged) {
    const cost = obj.type === 'generator' ? 45 : SCP_ECONOMY.repairEquipmentCost;
    if (state.funds < cost) { pushTicker(`预算不足：抢修需 ₵${cost}。`, 'warn'); return; }
    state.funds -= cost;
    obj.damaged = false;
    obj.hp = obj.maxHp;
    recomputePowerGrid(world);
    sound.playStamp();
    pushTicker(`[抢修完成] 【${OBJECT_SPECS[obj.type]?.name || '设备'}】已恢复上线供电！`, 'good');
    updateHUD();
    scheduleSave();
    return;
  }

  const door = getDoorAt(world, tx, ty);
  if (door) {
    if (door.broken) {
      if (state.funds < 30) { pushTicker('预算不足：抢修防爆门需 ₵30。', 'warn'); return; }
      state.funds -= 30;
      door.broken = false;
      door.hp = door.maxHp;
      door.mode = 'auto';
      sound.playStamp();
      pushTicker(`[门禁修复] ${door.label || '安保门'} 已焊复归位！`, 'good');
      updateHUD();
      scheduleSave();
      return;
    }
    door.mode = door.mode === 'locked' ? 'auto' : 'locked';
    if (door.mode === 'locked') door.openAmt = 0;
    sound.playStamp();
    pushTicker(door.mode === 'locked' ? `[门禁锁死] ${door.label || '安保门'} 已强制闭锁！` : `[门禁自动] ${door.label || '安保门'} 已恢复自动通行。`, 'info');
    scheduleSave();
    return;
  }

  // 2. Check if clicking a Breached Anomaly -> dispatch combat!
  const hitBreach = state.breaches.find((b) => {
    const anom = findAnomalyById(b.anomalyId);
    return anom && Math.hypot(anom.x - fx, anom.y - fy) < 1.3;
  });
  if (hitBreach) {
    dispatchCombatToBreach(hitBreach.id, state.selectedStaffId);
    state.selectedStaffId = null;
    return;
  }

  // 3. Check if clicking a Staff member -> select them!
  const hitStaff = getLivingStaff().find((s) => Math.hypot(s.x - fx, s.y - fy) < 0.9);
  if (hitStaff && hitStaff.id !== state.selectedStaffId) {
    state.selectedStaffId = hitStaff.id;
    state.selectedCellId = null;
    closeInspectorDrawer();
    sound.playClick();
    pushTicker(`已选中【${hitStaff.name}】（SAN ${Math.round(hitStaff.san)}/${hitStaff.maxSan}）— 点击任意收容室巡检，或点击地图移动/拦截！`, 'info');
    return;
  }

  // 4. Check if clicking a Containment Cell!
  const cell = getCellAt(world, tx, ty);
  if (cell && cell.anomaly) {
    if (state.selectedStaffId) {
      dispatchFieldworkToCell(cell.id, state.selectedStaffId);
      state.selectedStaffId = null;
      return;
    }
    state.selectedCellId = cell.id;
    openInspectorForCell(cell.id);
    return;
  }

  // 5. If a staff member is selected & player clicks a Medical Bed or Floor tile -> move/rest there!
  if (state.selectedStaffId) {
    const st = state.staff.find((s) => s.id === state.selectedStaffId && s.state !== 'dead');
    if (st && world.tiles[ty][tx] !== T_WALL && world.tiles[ty][tx] !== T_BEDROCK) {
      const path = findPath(world, st.x, st.y, tx, ty, { actorKind: 'staff' });
      if (path) {
        st.path = path;
        st.state = 'moving';
        st.targetCellId = null;
        st.targetBreachId = null;
        st.targetBedId = obj?.type === 'bed' ? obj.id : null;
        sound.playClick();
        state.selectedStaffId = null;
      } else {
        pushTicker(`${st.name} 无法到达该位置（检查门禁是否锁死或处于封锁状态）！`, 'warn');
      }
      return;
    }
  }

  state.selectedStaffId = null;
  state.selectedCellId = null;
  closeInspectorDrawer();
}

function fireMnesticSonarAt(fx, fy) {
  const hasInv = (state.inventory.mnestics || 0) > 0;
  if (!hasInv) {
    if (!state.unlockedTechs.has('M2')) { pushTicker('需先研发科技 M2 解锁 W级记忆强化剂！', 'info'); openTechModal(); return; }
    if (state.funds < 65) { pushTicker('预算不足（需 ₵65）。', 'warn'); return; }
    state.funds -= 65;
  } else {
    state.inventory.mnestics -= 1;
  }

  sound.playMnesticPulse();
  pushFx({ type: 'sonar', x: fx, y: fy, duration: 1050 });
  const lockCycles = ANTIMEME_CONFIG.mnesticPulseLockCycles * (getCurrentTechMods().mnesticLockMult || 1);
  let revB = 0;
  let revC = 0;
  getOccupiedCells().forEach((cell) => {
    if (cell.anomaly.anomalyData?.metaTrait === 'antimeme') {
      touchAntimemeCard(cell.anomaly);
      cell.anomaly.antimemeState.mnesticLockCycles = lockCycles;
      cell.anomaly._cloaked = false;
      revC += 1;
    }
  });
  state.breaches.forEach((b) => {
    if (b.domain === 'antimeme' && !b.revealed) {
      b.revealed = true;
      revB += 1;
    }
  });
  recordDiscovery('work_mnestics_antimeme', 'W级记忆强化剂显影锁定逆模因');
  pushTicker(
    revB > 0 ? `[W级显影声呐] 照出了 ${revB} 处隐身逆模因突破！立刻出警围剿！`
      : revC > 0 ? `[W级显影声呐] 已锁定 ${revC} 间逆模因档案（${lockCycles} 周期抗遗忘）！`
        : '[W级显影声呐] 全站扫描完毕，未发现隐身目标。',
    'good',
  );
  setCategory('select');
  scheduleSave();
}

function applyAmnesticsAt(fx, fy) {
  const hasInv = (state.inventory.amnestics || 0) > 0;
  const spend = () => {
    if (hasInv) { state.inventory.amnestics -= 1; return true; }
    if (!state.unlockedTechs.has('M2')) { pushTicker('需先研发科技 M2 解锁 A级记忆删除剂！', 'info'); openTechModal(); return false; }
    if (state.funds < 55) { pushTicker('预算不足（需 ₵55）。', 'warn'); return false; }
    state.funds -= 55;
    return true;
  };

  // Hit breached anomaly?
  const br = state.breaches.find((b) => {
    const a = findAnomalyById(b.anomalyId);
    return a && Math.hypot(a.x - fx, a.y - fy) < 1.8;
  });
  if (br) {
    if (br.domain === 'antimeme' && !br.revealed) { pushTicker('请先用 W级显影脉冲照出隐身逆模因！', 'warn'); return; }
    if (!spend()) return;
    br.suppressProgress = Math.min(100, br.suppressProgress + 60);
    pushFx({ type: 'shockwave', x: fx, y: fy, color: '#4cc793', maxRadius: 90, duration: 500 });
    sound.playUnlock();
    pushTicker(`[记忆清洗弹] ${br.shortName} 压制进度 +60%！`, 'good');
    if (br.suppressProgress >= 100) completeBreachSuppression(br);
    setCategory('select');
    scheduleSave();
    return;
  }

  // Hit staff?
  const st = getLivingStaff().find((s) => Math.hypot(s.x - fx, s.y - fy) < 1.2);
  if (st) {
    if (!spend()) return;
    st.san = st.maxSan;
    sound.playUnlock();
    pushFx({ type: 'floatText', x: st.x, y: st.y, text: 'SAN 100%' });
    pushTicker(`[创伤清洗] ${st.name} 理智瞬间回满！`, 'good');
    setCategory('select');
    scheduleSave();
    return;
  }

  // Hit containment cell?
  const cell = getCellAt(state.world, Math.floor(fx), Math.floor(fy));
  if (cell?.anomaly && !cell.anomaly.anomalyData.breached) {
    if (!spend()) return;
    const ad = cell.anomaly.anomalyData;
    ad.stability = Math.min(ad.maxStability, ad.stability + 1);
    recordDiscovery('work_safe_amnestics', '记忆删除剂紧急稳控异常');
    sound.playUnlock();
    pushFx({ type: 'floatText', x: cell.anomaly.x, y: cell.anomaly.y, text: '稳度 +1' });
    pushTicker(`[记忆清洗] ${cell.id}（${ad.name}）稳定度恢复至 ${ad.stability}/${ad.maxStability}！`, 'good');
    setCategory('select');
    scheduleSave();
    return;
  }

  pushTicker('请点击异常收容室（回稳+1）、特工（满SAN）或失控异常（压制+60%）使用！', 'info');
}

function applyEgoAt(fx, fy) {
  if (state.inventory.egos.length === 0) {
    pushTicker('库存暂无 E.G.O 武装！请在【研究/外交】中投入满解密（3/3）异常提取。', 'info');
    return;
  }
  if (!getCurrentTechMods().canEquipEgo) {
    pushTicker('请先在科技树解锁「C2 · 异常逆向 E.G.O 穿戴」！', 'info');
    openTechModal();
    return;
  }
  const st = getLivingStaff().find((s) => Math.hypot(s.x - fx, s.y - fy) < 1.3);
  if (!st) { pushTicker('请点击地图上的一名站点特工为其穿戴 E.G.O！', 'info'); return; }
  const ego = state.inventory.egos.shift();
  st.equippedEgo = ego.name.replace(/^E\.G\.O\s*·\s*/, '');
  recordDiscovery('work_with_ego', '特工穿戴逆向 E.G.O 武装');
  sound.playReveal('WAW');
  pushFx({ type: 'floatText', x: st.x, y: st.y, text: `已武装 ${st.equippedEgo}` });
  pushTicker(`[E.G.O 武装] ${st.name} 穿戴了【${st.equippedEgo}】！巡检 +50%、SAN 损耗减半、高危免伤！`, 'good');
  setCategory('select');
  scheduleSave();
}

/* =========================================================
   FIELDWORK, PLACEMENT & PRISON-RIOT BREACH SIMULATION
   ========================================================= */
function findAnomalyById(anomId) {
  for (const c of state.world.cells) {
    if (c.anomaly?.id === anomId) return c.anomaly;
  }
  return null;
}

function placePendingAnomalyInCell(cellId) {
  const cell = state.world.cells.find((c) => c.id === cellId);
  if (!cell || cell.anomaly || !state.pendingAnomaly) return;
  const a = structuredClone(state.pendingAnomaly);
  state.pendingAnomaly = null;
  const cc = cellCenter(cell);
  cell.anomaly = {
    id: uid('anom'),
    code: a.code,
    name: a.name,
    tier: a.tier,
    level: 1,
    cellId: cell.id,
    x: cc.x,
    y: cc.y,
    anomalyData: a,
    antimemeState: null,
  };
  recordAnomalyCodex(a.code);
  sound.playStamp();
  pushTicker(`[入舱收容] ${a.name} 已押送进 ${cell.id} 收容室！`, 'good');
  updateHUD();
  scheduleSave();
}

function autoAssignPendingAnomaly() {
  if (!state.pendingAnomaly) return;
  const a = state.pendingAnomaly;
  const preferIso = a.metaTrait === 'memetic' || a.tier === 'WAW' || a.tier === 'ALEPH';
  const empty = state.world.cells.filter((c) => !c.anomaly);
  if (empty.length === 0) {
    pushTicker('当前所有收容室已满！请用【建造墙门】在南侧扩建区建新房并用【划定收容室】启用！', 'warn');
    return;
  }
  const pick = empty.find((c) => c.isolated === preferIso) || empty[0];
  placePendingAnomalyInCell(pick.id);
}

function receiveAnomalyIntoSite(anom) {
  recordAnomalyCodex(anom.code);
  const existing = state.world.cells.find((c) => c.anomaly?.code === anom.code);
  if (existing) {
    existing.anomaly.level = (existing.anomaly.level || 1) + 1;
    existing.anomaly.anomalyData.maxStability += 1;
    existing.anomaly.anomalyData.stability = existing.anomaly.anomalyData.maxStability;
    touchAntimemeCard(existing.anomaly);
    sound.playUnlock();
    pushTicker(`[收容升阶] 重复接管 ${anom.name}！${existing.id} 升格为 Lv.${existing.anomaly.level}（津贴 +30%）！`, 'good');
    updateHUD();
    scheduleSave();
    return;
  }
  state.pendingAnomaly = structuredClone(anom);
  setCategory('select');
  updateHUD();
}

function dispatchFieldworkToCell(cellId, explicitStaffId = null) {
  const cell = state.world.cells.find((c) => c.id === cellId);
  if (!cell?.anomaly) return;
  if (cell.anomaly.anomalyData.breached) {
    const br = state.breaches.find((b) => b.anomalyId === cell.anomaly.id);
    if (br) dispatchCombatToBreach(br.id, explicitStaffId);
    return;
  }
  if (isCellCloakedAntimeme(cell)) {
    pushTicker('[认知盲区] 该逆模因已隐身，请先发射【W级显影脉冲】！', 'warn');
    return;
  }
  if (state.staff.some((s) => s.targetCellId === cellId && s.state !== 'dead')) {
    pushTicker(`已有外勤正在前往或巡检 ${cell.id}。`, 'info');
    return;
  }

  let worker = explicitStaffId
    ? state.staff.find((s) => s.id === explicitStaffId && s.state !== 'dead')
    : state.staff
        .filter((s) => s.state === 'idle')
        .sort((a, b) => (b.kind === 'agent' ? 50 : 20) + b.san - ((a.kind === 'agent' ? 50 : 20) + a.san))[0];

  if (!worker) {
    pushTicker('当前暂无空闲外勤！可在底部【编制征召】增派特工或 D级人员。', 'warn');
    return;
  }

  const cc = cellCenter(cell);
  const path = findPath(state.world, worker.x, worker.y, Math.floor(cc.x), Math.floor(cc.y), { actorKind: 'staff' });
  if (!path) {
    pushTicker(`${worker.name} 无法进入 ${cell.id}（请检查沿途门禁或紧急封锁状态）！`, 'warn');
    return;
  }
  worker.path = path;
  worker.state = 'moving';
  worker.targetCellId = cell.id;
  worker.targetBreachId = null;
  worker.targetBedId = null;
  sound.playClick();
  pushTicker(`[派遣巡检] ${worker.name} 正沿走廊前往 ${cell.id}（${cell.anomaly.name}）！`, 'info');
}

function dispatchCombatToBreach(breachId, explicitStaffId = null) {
  const br = state.breaches.find((b) => b.id === breachId);
  if (!br) return;
  if (br.domain === 'antimeme' && !br.revealed) {
    pushTicker('[逆模因隐身] 无法锁定！请点击【战术协议 → W级显影脉冲】扫出本体！', 'warn');
    return;
  }
  const anom = findAnomalyById(br.anomalyId);
  if (!anom) return;

  const rank = (s) => (s.kind === 'mtf' ? 100 : s.equippedEgo ? 85 : s.kind === 'agent' ? 60 : 25);
  const units = explicitStaffId
    ? state.staff.filter((s) => s.id === explicitStaffId && s.state !== 'dead')
    : state.staff.filter((s) => s.state !== 'dead' && !s.targetBreachId).sort((a, b) => rank(b) - rank(a)).slice(0, 2);

  if (units.length === 0) {
    pushTicker('无可用作战人员！请在【编制征召】紧急增援！', 'warn');
    return;
  }

  let dispatched = 0;
  units.forEach((u) => {
    const p = findPath(state.world, u.x, u.y, Math.floor(anom.x), Math.floor(anom.y), { actorKind: 'staff' });
    if (p) {
      u.path = p;
      u.state = 'moving';
      u.targetBreachId = br.id;
      u.targetCellId = null;
      u.targetBedId = null;
      dispatched += 1;
    }
  });
  if (dispatched > 0) {
    sound.playStamp();
    pushTicker(`[紧急出警] 已派遣 ${dispatched} 名外勤沿走廊包抄【${br.shortName}】！`, 'warn');
  } else {
    pushTicker('增援路线被封锁门阻挡！可临时解锁局部防爆门放进 MTF 再关门！', 'warn');
  }
}

function adjustCellStability(cell, delta, reason = '') {
  if (!cell?.anomaly) return;
  const ad = cell.anomaly.anomalyData;
  if (ad.breached) return;
  const techMods = getCurrentTechMods();
  if (delta < 0 && ad.stability + delta <= 1 && ad.stability >= 1 && techMods.autoWarningLock && !state.warningLockedThisCycle.has(cell.id)) {
    state.warningLockedThisCycle.add(cell.id);
    ad.stability = Math.max(1, ad.stability);
    sound.playUnlock();
    pushFx({ type: 'floatText', x: cell.anomaly.x, y: cell.anomaly.y, text: 'F3 预警拦截!' });
    return;
  }
  ad.stability = Math.max(0, Math.min(ad.maxStability, ad.stability + delta));
  if (delta < 0 && ad.stability === 1) {
    sound.playMemeticGlitch();
    pushFx({ type: 'floatText', x: cell.anomaly.x, y: cell.anomaly.y, text: '稳度危急 1!', warn: true });
    pushTicker(`[收容预警] ${cell.id}（${ad.name}）稳度跌至 1/${ad.maxStability}（${reason}）！`, 'warn');
  } else if (ad.stability <= 0) {
    triggerCellBreach(cell, reason || '稳定度归零');
  }
}

function triggerCellBreach(cell, reason = '') {
  if (state.gameOver || !cell?.anomaly) return;
  const anom = cell.anomaly;
  if (state.breaches.some((b) => b.anomalyId === anom.id)) return;

  const ad = anom.anomalyData;
  const domain = getAnomalyDomain(ad);
  ad.breached = true;
  ad.stability = 0;

  const fine = SCP_ECONOMY.tierBreachFine[ad.tier] || 45;
  state.funds = Math.max(0, state.funds - fine);
  state.hume = Math.max(0.05, state.hume - 0.12);

  state.breaches.push({
    id: uid('br'),
    anomalyId: anom.id,
    originCellId: cell.id,
    domain,
    tier: ad.tier,
    shortName: ad.name.slice(0, 5),
    revealed: domain !== 'antimeme',
    suppressProgress: 0,
    path: [],
    repathCd: 0,
    abilityCd: 4.5,
    sparkCd: 0,
  });

  sound.playAlarm();
  pushFx({ type: 'shockwave', x: anom.x, y: anom.y, color: '#e5484d', maxRadius: 120, duration: 700 });
  pushTicker(`[收容越狱 · 罚金-₵${fine}] ${cell.id}（${ad.name}）突破收容！正在砸门冲向走廊！（${reason}）`, 'warn');
  if (state.breaches.length >= SCP_ECONOMY.maxSimultaneousBreachesForNuke) {
    triggerGameOver('nuke');
    return;
  }
  updateHUD();
  scheduleSave();
}

function stepDoorsAnimation(simDt) {
  const world = state.world;
  world.doors.forEach((door) => {
    if (door.broken) { door.openAmt = 1; return; }
    const cx = door.tx + 0.5;
    const cy = door.ty + 0.5;
    const staffNear = !isDoorBlocking(world, door, 'staff') && getLivingStaff().some((s) => Math.hypot(s.x - cx, s.y - cy) < 1.35);
    const desired = door.mode === 'open' || (door.type === 'remote' && !door.powered) || staffNear ? 1 : 0;
    const diff = desired - door.openAmt;
    if (Math.abs(diff) > 0.01) {
      door.openAmt = Math.max(0, Math.min(1, door.openAmt + Math.sign(diff) * Math.min(Math.abs(diff), 4.2 * simDt)));
    }
  });
}

function stepStaffAI(simDt) {
  const world = state.world;
  const techMods = getCurrentTechMods();

  state.staff.forEach((st) => {
    if (st.state === 'dead') return;
    if (st.attackCd > 0) st.attackCd = Math.max(0, st.attackCd - simDt);

    // Resting in Psych Ward Bed
    if (st.state === 'resting') {
      const rate = techMods.restRatePerSec || 15;
      st.san = Math.min(st.maxSan, st.san + rate * simDt);
      if (st.san >= st.maxSan) {
        st.state = 'idle';
        st.targetBedId = null;
        pushFx({ type: 'floatText', x: st.x, y: st.y, text: 'SAN 已满' });
      }
      return;
    }

    // Active Fieldwork inside a Containment Cell
    if (st.state === 'fieldwork') {
      st.workElapsed += simDt;
      if (st.workElapsed >= st.workDuration) {
        completeStaffFieldwork(st);
      }
      return;
    }

    // Tracking a Breached Anomaly -> engage in combat or repath!
    if (st.targetBreachId) {
      const br = state.breaches.find((b) => b.id === st.targetBreachId);
      const anom = br ? findAnomalyById(br.anomalyId) : null;
      if (!br || !anom || (br.domain === 'antimeme' && !br.revealed)) {
        st.targetBreachId = null;
        st.state = 'idle';
        st.path = [];
        return;
      }
      const dist = Math.hypot(anom.x - st.x, anom.y - st.y);
      if (dist <= 2.3) {
        st.angle = Math.atan2(anom.y - st.y, anom.x - st.x);
        engageCombat(st, br, anom, simDt);
        return;
      }
      if (!st.path || st.path.length === 0) {
        st.path = findPath(world, st.x, st.y, Math.floor(anom.x), Math.floor(anom.y), { actorKind: 'staff' }) || [];
      }
    }

    // Follow A* Waypoints
    if (st.state === 'moving' && st.path && st.path.length > 0) {
      const wp = st.path[0];
      const door = getDoorAt(world, wp.tx, wp.ty);
      if (door && isDoorBlocking(world, door, 'staff')) {
        // Blocked by newly locked door / lockdown
        st.path = [];
        st.state = 'idle';
        return;
      }
      const gx = wp.tx + 0.5;
      const gy = wp.ty + 0.5;
      const dx = gx - st.x;
      const dy = gy - st.y;
      const dist = Math.hypot(dx, dy);
      const speed = st.kind === 'mtf' ? 4.4 : st.equippedEgo ? 3.8 : 3.2;
      if (dist > 0.08) {
        st.angle = Math.atan2(dy, dx);
        const step = Math.min(dist, speed * simDt);
        st.x += (dx / dist) * step;
        st.y += (dy / dist) * step;
      } else {
        st.x = gx;
        st.y = gy;
        st.path.shift();
      }
      if (st.path.length === 0) {
        onStaffArrived(st);
      }
      return;
    }

    // Auto-rest exhausted idle Agents at nearest Medical Bed!
    if (st.state === 'idle' && st.san <= st.maxSan * 0.35) {
      const bed = world.objects.find((o) => o.type === 'bed' && !o.damaged);
      if (bed) {
        const p = findPath(world, st.x, st.y, bed.tx, bed.ty, { actorKind: 'staff' });
        if (p) {
          st.path = p;
          st.state = 'moving';
          st.targetBedId = bed.id;
          return;
        }
      }
    }

    // Gentle idle patrol around hub if totally free
    if (st.state === 'idle' && Math.random() < 0.008) {
      const rx = Math.max(3, Math.min(GRID_W - 4, Math.floor(st.x + (Math.random() - 0.5) * 6)));
      const ry = Math.max(3, Math.min(GRID_H - 4, Math.floor(st.y + (Math.random() - 0.5) * 4)));
      if (world.tiles[ry][rx] === T_FLOOR) {
        const p = findPath(world, st.x, st.y, rx, ry, { actorKind: 'staff' });
        if (p && p.length <= 8) {
          st.path = p;
          st.state = 'moving';
        }
      }
    }
  });
}

function onStaffArrived(st) {
  if (st.targetBedId) {
    st.state = 'resting';
    return;
  }
  if (st.targetCellId) {
    const cell = state.world.cells.find((c) => c.id === st.targetCellId);
    if (cell?.anomaly && !cell.anomaly.anomalyData.breached) {
      const egoMult = st.equippedEgo ? 1.5 : 1.0;
      st.workDuration = Math.max(2.4, SCP_ECONOMY.fieldworkDurationSec / egoMult);
      st.workElapsed = 0;
      st.state = 'fieldwork';
      touchAntimemeCard(cell.anomaly);
      sound.playStamp();
      return;
    }
    st.targetCellId = null;
  }
  st.state = 'idle';
}

function completeStaffFieldwork(st) {
  const cell = state.world.cells.find((c) => c.id === st.targetCellId);
  st.state = 'idle';
  st.targetCellId = null;
  if (!cell?.anomaly) return;

  const ad = cell.anomaly.anomalyData;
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
    pushFx({ type: 'floatText', x: cell.anomaly.x, y: cell.anomaly.y, text: `+₵${grant} · ${domLabel}洞察+1` });
    pushTicker(`[解密拨款] ${st.name} 揭开 ${cell.id}（${ad.name}）黑条（${ad.observation}/3），获 +₵${grant} 与【${domLabel}洞察 +1】！`, 'good');
  } else {
    const grant = SCP_ECONOMY.tierMaintGrant[ad.tier] || 24;
    state.funds += grant;
    if (Math.random() < 0.35) state.insights[domain] = (state.insights[domain] || 0) + 1;
    sound.playClick();
    pushFx({ type: 'floatText', x: cell.anomaly.x, y: cell.anomaly.y, text: `稳度+1 · +₵${grant}` });
  }

  const isoMult = cell.isolated ? 0.8 : 1.0;
  const sraMult = isCellCoveredBy(cell, 'sra') ? 0.72 : 1.0;
  const egoMult = st.equippedEgo ? 0.5 : 1.0;
  const drain = Math.max(3, Math.round((SCP_ECONOMY.tierFieldSanDrain[ad.tier] || 14) * techMods.sanDrainMult * isoMult * sraMult * egoMult));
  st.san = Math.max(0, st.san - drain);
  if (st.san <= 0) {
    sound.playAlarm();
    pushTicker(`[理智崩溃] ${st.name} 巡检 ${cell.id} 时 SAN 归零！引发震荡（稳度 -2）！`, 'warn');
    adjustCellStability(cell, -2, '特工理智崩溃');
  }
  updateHUD();
  if (state.selectedCellId === cell.id) openInspectorForCell(cell.id);
  scheduleSave();
}

function engageCombat(st, br, anom, simDt) {
  const isHighRisk = br.tier === 'WAW' || br.tier === 'ALEPH';
  const techMods = getCurrentTechMods();

  if (st.attackCd <= 0) {
    st.attackCd = 0.42;
    pushFx({
      type: 'beam',
      x1: st.x, y1: st.y, x2: anom.x, y2: anom.y,
      color: st.kind === 'mtf' ? '#68e8f5' : st.equippedEgo ? '#f1c253' : '#f4d9a6',
      width: st.kind === 'mtf' ? 3.2 : 2.2,
      duration: 240,
    });
  }

  let dps = 16;
  let sanDps = isHighRisk ? 14 : 7;
  if (st.kind === 'mtf') { dps = 29; sanDps = techMods.mtfImmuneCasualty ? 3 : 6; }
  else if (st.equippedEgo) { dps = 24; sanDps = 5; }
  else if (st.kind === 'dclass') { dps = isHighRisk ? 4 : 13; sanDps = 14; br._pinned = true; }

  br.suppressProgress = Math.min(100, br.suppressProgress + dps * simDt);
  st.san = Math.max(0, st.san - sanDps * simDt);

  if (st.san <= 0) {
    if (st.kind === 'dclass' || (st.kind === 'agent' && !st.equippedEgo && isHighRisk)) {
      st.state = 'dead';
      sound.playAlarm();
      pushTicker(`[镇压战损] ${st.name} 在与 ${br.shortName} 的走廊交火中牺牲！`, 'warn');
      checkStaffWipe();
      return;
    }
    st.targetBreachId = null;
    st.state = 'idle';
    pushTicker(`[重伤撤离] ${st.name} SAN 归零，正在撤往心理休养室！`, 'warn');
    return;
  }

  if (br.suppressProgress >= 100) {
    completeBreachSuppression(br);
  }
}

function completeBreachSuppression(br) {
  state.breaches = state.breaches.filter((b) => b.id !== br.id);
  const cell = state.world.cells.find((c) => c.id === br.originCellId);
  if (cell?.anomaly) {
    const cc = cellCenter(cell);
    cell.anomaly.x = cc.x;
    cell.anomaly.y = cc.y;
    cell.anomaly.anomalyData.breached = false;
    cell.anomaly.anomalyData.stability = cell.anomaly.anomalyData.maxStability;
  }
  state.staff.forEach((s) => {
    if (s.targetBreachId === br.id) {
      s.targetBreachId = null;
      s.path = [];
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
  pushTicker(`[镇压成功 +₵${bonus}] 【${br.shortName}】已被押回 ${br.originCellId}！休谟 +0.18！`, 'good');
  updateHUD();
  scheduleSave();
}

function stepBreachRiotAI(simDt) {
  if (state.breaches.length === 0 || state.gameOver) return;
  const world = state.world;

  for (const br of [...state.breaches]) {
    if (state.gameOver) break;
    const anom = findAnomalyById(br.anomalyId);
    if (!anom) continue;

    br.repathCd = Math.max(0, br.repathCd - simDt);
    br.sparkCd = Math.max(0, br.sparkCd - simDt);
    br.abilityCd -= simDt;

    // Pick strategic Prison-Riot goal by domain!
    if ((!br.path || br.path.length === 0) && br.repathCd <= 0) {
      br.repathCd = 2.4;
      let goal = { tx: 20, ty: 9 };
      if (br.domain === 'reality') {
        const gen = world.objects.find((o) => o.type === 'generator' && !o.damaged) ||
          world.objects.find((o) => o.type === 'sra' && !o.damaged);
        if (gen) goal = { tx: gen.tx, ty: gen.ty };
      } else if (br.domain === 'entity') {
        const prey = getLivingStaff()[0];
        const otherCell = getOccupiedCells().find((c) => c.id !== br.originCellId && !c.anomaly.anomalyData.breached);
        if (otherCell && Math.random() < 0.55) goal = { tx: otherCell.doorX, ty: otherCell.doorY };
        else if (prey) goal = { tx: Math.floor(prey.x), ty: Math.floor(prey.y) };
      } else {
        goal = { tx: 12 + Math.floor(Math.random() * 18), ty: 8 + Math.floor(Math.random() * 3) };
      }
      br.path = findPath(world, anom.x, anom.y, goal.tx, goal.ty, { actorKind: 'breach', allowBashDoors: true }) || [];
    }

    // Move along A* path OR bash closed Door in front!
    if (br.path && br.path.length > 0) {
      const wp = br.path[0];
      const door = getDoorAt(world, wp.tx, wp.ty);
      if (door && isDoorBlocking(world, door, 'breach')) {
        // Bashing door down!
        const dps = (br.domain === 'entity' ? 42 : 24) * (br.tier === 'ALEPH' ? 1.45 : br.tier === 'WAW' ? 1.2 : 1.0);
        door.hp = Math.max(0, door.hp - dps * simDt);
        if (br.sparkCd <= 0) {
          br.sparkCd = 0.5;
          pushFx({ type: 'sparks', x: door.tx + 0.5, y: door.ty + 0.5, duration: 380 });
        }
        if (door.hp <= 0) {
          door.broken = true;
          door.openAmt = 1;
          sound.playAlarm();
          pushTicker(`[防爆门击穿!] ${br.shortName} 砸碎了 ${door.label || '安保门'} 冲入通道！`, 'warn');
        }
      } else {
        const gx = wp.tx + 0.5;
        const gy = wp.ty + 0.5;
        const dx = gx - anom.x;
        const dy = gy - anom.y;
        const dist = Math.hypot(dx, dy);
        const spd = br._pinned ? 0.5 : (br.domain === 'entity' ? 2.9 : 2.1);
        br._pinned = false;
        if (dist > 0.08) {
          const step = Math.min(dist, spd * simDt);
          anom.x += (dx / dist) * step;
          anom.y += (dy / dist) * step;
        } else {
          anom.x = gx;
          anom.y = gy;
          br.path.shift();
        }
      }
    }

    // Domain-Specific Sabotage Pulse (every ~5.5s)
    if (br.abilityCd <= 0) {
      br.abilityCd = 5.5;
      if (br.domain === 'reality') {
        state.hume = Math.max(0.04, state.hume - 0.06);
        pushFx({ type: 'shockwave', x: anom.x, y: anom.y, color: '#5da8ff', maxRadius: 160, duration: 700 });
        const victimObj = world.objects.find(
          (o) => (o.type === 'generator' || o.type === 'sra' || o.type === 'faraday') && !o.damaged && Math.hypot(o.tx + 0.5 - anom.x, o.ty + 0.5 - anom.y) <= 4.2,
        );
        if (victimObj) {
          victimObj.damaged = true;
          recomputePowerGrid(world);
          sound.playAlarm();
          pushTicker(
            victimObj.type === 'generator'
              ? `[全站大断电!!] ${br.shortName} 震瘫了站点主发电机！所有远程电控闸已失锁弹开！`
              : `[设备震瘫] ${br.shortName} 震毁了附近的【${OBJECT_SPECS[victimObj.type]?.name}】！`,
            'warn',
          );
        }
        updateHUD();
      } else if (br.domain === 'memetic') {
        state.hume = Math.max(0.04, state.hume - 0.05);
        pushFx({ type: 'shockwave', x: anom.x, y: anom.y, color: '#b86bff', maxRadius: 180, duration: 720 });
        getLivingStaff().forEach((s) => {
          if (Math.hypot(s.x - anom.x, s.y - anom.y) <= 6) s.san = Math.max(0, s.san - 14);
        });
        updateHumeHUD();
      } else if (br.domain === 'antimeme') {
        state.hume = Math.max(0.04, state.hume - 0.05);
        state.funds = Math.max(0, state.funds - 22);
        updateHUD();
      } else if (br.domain === 'entity') {
        state.hume = Math.max(0.04, state.hume - 0.05);
        const nearCell = getOccupiedCells().find(
          (c) => c.id !== br.originCellId && !c.anomaly.anomalyData.breached && Math.hypot(c.doorX + 0.5 - anom.x, c.doorY + 0.5 - anom.y) <= 2.4,
        );
        if (nearCell) {
          pushFx({ type: 'sparks', x: nearCell.doorX + 0.5, y: nearCell.doorY + 0.5, duration: 480 });
          pushTicker(`[连锁越狱冲击] ${br.shortName} 狂暴撞击了 ${nearCell.id} 大门！`, 'warn');
          adjustCellStability(nearCell, -1, `${br.shortName} 越狱撞门`);
        }
        updateHumeHUD();
      }
    }
  }
}

/* =========================================================
   CYCLE SETTLEMENT, MODALS & FOIL PACK CEREMONY
   ========================================================= */
function restockPackShelf() {
  Object.values(PACK_DEFS).forEach((def) => {
    state.shelfStock[def.id] = state.cycle >= (def.unlockCycle || 1) ? (def.stockPerCycle || 1) : 0;
  });
}

function resolveTimeCycle() {
  const techMods = getCurrentTechMods();
  const { stipend, upkeep } = computeExpectedNet();
  const net = stipend - upkeep;

  state.cycle += 1;
  state.cycleElapsed = 0;
  state.warningLockedThisCycle.clear();
  if (state.cycle > state.meta.bestCycle) { state.meta.bestCycle = state.cycle; saveMeta(); }

  state.funds += net;
  let hadDeficit = false;
  if (state.funds < 0) { state.funds = 0; hadDeficit = true; state.consecutiveDeficits += 1; }
  else state.consecutiveDeficits = 0;

  // Antimeme fade per cycle
  getOccupiedCells().forEach((c) => {
    if (c.anomaly.anomalyData?.metaTrait === 'antimeme') {
      const st = ensureAntimemeState(c.anomaly);
      if (st.mnesticLockCycles > 0) st.mnesticLockCycles -= 1;
      else st.untouchedCycles += 1;
      isCellCloakedAntimeme(c);
    }
  });

  if (!hadDeficit) {
    sound.playStamp();
    pushTicker(`[周期 ${String(state.cycle).padStart(2, '0')} 结算] O5 津贴 +₵${stipend}，维护费 -₵${upkeep}（净 ${net >= 0 ? `+₵${net}` : `-₵${Math.abs(net)}`}），调拨包已补货。`, net >= 0 ? 'good' : 'info');
  } else {
    state.hume = Math.max(0.05, state.hume - 0.14);
    sound.playAlarm();
    pushTicker(`[预算赤字 ${state.consecutiveDeficits}/2] 维护费超支导致休谟 -0.14 并引发收容波动！`, 'warn');
    if (state.consecutiveDeficits >= 2 && state.breaches.length > 0) { triggerGameOver('terminated'); return; }
    const v = getOccupiedCells().find((c) => !c.anomaly.anomalyData.breached);
    if (v) adjustCellStability(v, -1, '预算赤字安保降级');
  }

  if (techMods.sraAutoHeal && !state.gameOver) {
    getOccupiedCells().forEach((c) => {
      const ad = c.anomaly.anomalyData;
      if (!ad.breached && isCellCoveredBy(c, 'sra') && ad.stability < ad.maxStability && Math.random() < 0.65) {
        ad.stability += 1;
      }
    });
  }

  if (!state.gameOver && state.cycle >= 2) {
    getOccupiedCells().forEach((c) => {
      if (state.gameOver) return;
      const ad = c.anomaly.anomalyData;
      if (ad.breached) return;
      const domain = getAnomalyDomain(ad);
      if (domain === 'memetic' && techMods.faradayImmuneMemetic && (c.isolated || isCellCoveredBy(c, 'faraday'))) return;
      let chance = (SCP_ECONOMY.tierCyclePressureChance[ad.tier] || 0.15) * (c.isolated ? 0.65 : 1.0);
      if (isCellCoveredBy(c, 'sra')) chance *= (1 - techMods.sraProtectChance);
      if (Math.random() < chance) adjustCellStability(c, -1, '周期收容压迫');
    });
  }

  restockPackShelf();
  if (!state.gameOver && state.cycle % 2 === 0) {
    if ($('packModal')?.classList.contains('open') || state.activePackSession) {
      state.pendingMandatoryChoice = true;
    } else {
      setSpeed(0);
      openThreeChoiceModal(false);
    }
  }
  checkStaffWipe();
  updateHUD();
  scheduleSave();
}

function checkStaffWipe() {
  if (!state.gameOver && getLivingStaff().length <= 0 && state.funds < 25) triggerGameOver('terminated');
}

function triggerGameOver(endingType = 'ck') {
  if (state.gameOver) return;
  state.gameOver = true;
  state.speed = 0;
  clearSave();
  sound.playAlarm();
  $('kclassBanner')?.classList.remove('show');
  const map = {
    ck: { k: 'CK-CLASS REALITY RESTRUCTURING', t: 'SITE-09 现实失稳结案报告', d: '站点休谟归零，地下建筑群已坍缩入高维裂隙。永久档案馆记录已保留。' },
    nuke: { k: 'O5 ALPHA WARHEAD DETONATION', t: '连锁越狱全面失守 — O5 启动原地核弹清洗', d: '同时爆发 3 处以上收容暴动，O5 议会引爆了站底核弹。' },
    terminated: { k: 'O5 COUNCIL TAKEOVER', t: '全员覆灭 / 连续赤字 — 主管权限已撤销', d: '站点失去编制或陷入连续赤字叠加收容事故，总部已派驻接管部队。' },
  };
  const info = map[endingType] || map.ck;
  if ($('gameoverKicker')) $('gameoverKicker').textContent = info.k;
  if ($('gameoverTitle')) $('gameoverTitle').textContent = info.t;
  if ($('gameoverDesc')) $('gameoverDesc').textContent = info.d;
  if ($('gameoverStats')) {
    $('gameoverStats').innerHTML = `
      <div class="codex-stat-box"><small>存活周期</small><strong>${state.cycle}</strong></div>
      <div class="codex-stat-box"><small>镇压突破</small><strong>${state.breachesSuppressedThisRun}</strong></div>
      <div class="codex-stat-box"><small>已点亮科技</small><strong>${state.unlockedTechs.size}/${TECH_NODES.length}</strong></div>
    `;
  }
  $('gameoverModal')?.classList.add('open');
}

/* --- 4-Pack Requisition Modal --- */
function openReqPackModal() {
  sound.playClick();
  const grid = $('reqPackGrid');
  if (!grid) return;
  grid.innerHTML = '';
  Object.values(PACK_DEFS).forEach((def) => {
    const unlocked = state.cycle >= (def.unlockCycle || 1);
    const stock = state.shelfStock[def.id] || 0;
    const cost = def.costFunds || 90;
    const ok = unlocked && stock > 0 && state.funds >= cost;
    const card = document.createElement('div');
    card.className = 'req-pack-card';
    card.innerHTML = `
      <canvas width="260" height="375"></canvas>
      <h4>${def.short}</h4>
      <p>${def.desc}</p>
      <button class="btn btn-gold" style="width:100%;justify-content:center;" ${ok ? '' : 'disabled'}>
        ${!unlocked ? `第 ${def.unlockCycle} 周期解锁` : stock <= 0 ? '本周期售罄' : `启封 ₵${cost}（余${stock}）`}
      </button>
    `;
    renderFoilPack(card.querySelector('canvas'), { theme: def.foilTheme, tear: 0, title: def.short });
    if (ok) {
      card.querySelector('button').addEventListener('click', () => {
        state.funds -= cost;
        state.shelfStock[def.id] -= 1;
        $('reqPackModal')?.classList.remove('open');
        updateHUD();
        openPackTearModal(def.id);
      });
    }
    grid.appendChild(card);
  });
  $('reqPackModal')?.classList.add('open');
}

/* --- 3D Inspector Drawer (with Direct Fieldwork Dispatch!) --- */
function openInspectorForCell(cellId) {
  const cell = state.world.cells.find((c) => c.id === cellId);
  if (!cell?.anomaly) return;
  state.selectedCellId = cellId;
  touchAntimemeCard(cell.anomaly);
  sound.playClick();

  const drawer = $('inspectDrawer');
  const mount = $('inspectMount');
  const extra = $('inspectExtraControls');
  mount.innerHTML = '';
  extra.innerHTML = '';
  inspectorDioramaCanvas = null;

  $('inspectHeaderCode').textContent = `${cell.id} · ${cell.anomaly.code}`;
  const fullCard = createFullCardElement(cell.anomaly.anomalyData, state.tick, null, state.artStyle);
  fullCard.style.width = '276px';
  inspectorDioramaCanvas = fullCard.querySelector('.full-diorama-canvas');
  mount.appendChild(fullCard);

  // Direct Action Strip right inside the 3D Inspector!
  const actRow = document.createElement('div');
  actRow.style.cssText = 'display:flex;gap:6px;width:100%;';
  const fwBtn = document.createElement('button');
  fwBtn.className = 'btn btn-primary';
  fwBtn.style.cssText = 'flex:1;justify-content:center;';
  fwBtn.innerHTML = `${sigil('dispatch')} 派特工巡检`;
  fwBtn.addEventListener('click', () => dispatchFieldworkToCell(cell.id));
  const amnBtn = document.createElement('button');
  amnBtn.className = 'btn';
  amnBtn.innerHTML = `${sigil('amnestics')} 回稳`;
  amnBtn.addEventListener('click', () => applyAmnesticsAt(cell.anomaly.x, cell.anomaly.y));
  actRow.append(fwBtn, amnBtn);
  extra.appendChild(actRow);

  const wWrap = document.createElement('div');
  wWrap.style.cssText = 'display:flex;flex-wrap:wrap;gap:4px;justify-content:center;width:100%;';
  wWrap.innerHTML = WEATHER_ORDER.map((wid) => `<button class="w-mini-btn ${cell.anomaly.anomalyData.weather === wid ? 'active' : ''}" data-w="${wid}">${sigil(WEATHERS[wid].icon)} ${WEATHERS[wid].short}</button>`).join('');
  wWrap.querySelectorAll('.w-mini-btn').forEach((b) => {
    b.addEventListener('click', () => {
      cell.anomaly.anomalyData.weather = b.dataset.w;
      openInspectorForCell(cellId);
    });
  });
  extra.appendChild(wWrap);

  drawer?.classList.add('open');
}

function closeInspectorDrawer() {
  state.selectedCellId = null;
  inspectorDioramaCanvas = null;
  $('inspectDrawer')?.classList.remove('open');
}

/* --- Tech Tree, Ops Lab & Codex Modals --- */
function openTechModal() {
  sound.playClick();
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
    col.innerHTML = `<div class="tech-branch-head" style="color:${branch.accent};"><span>${branch.name}</span><span style="font-size:10px;opacity:0.78;">${branch.insightLabel}</span></div>`;
    TECH_NODES.filter((n) => n.branch === branch.id).forEach((node) => {
      const unlocked = state.unlockedTechs.has(node.id);
      const chk = canUnlockTech(node.id, { funds: state.funds, insights: state.insights, unlockedTechs: state.unlockedTechs, clearance });
      const card = document.createElement('div');
      card.className = `tech-node-card ${unlocked ? 'is-unlocked' : chk.ok ? 'is-ready' : 'is-locked'}`;
      card.innerHTML = `
        <div class="tech-node-meta"><span class="tech-node-code">${node.id}</span><span class="tech-node-cost">₵${node.costFunds} · 洞察${node.insightCost}</span></div>
        <div class="tech-node-title">${node.name}</div>
        <div class="tech-node-desc">${node.summary}</div>
        <button class="tech-node-btn ${unlocked ? 'done' : chk.ok ? 'ready' : ''}" ${unlocked || !chk.ok ? 'disabled' : ''}>${unlocked ? '已研发激活' : chk.ok ? '立即研发' : chk.reason}</button>
      `;
      if (!unlocked && chk.ok) card.querySelector('button').addEventListener('click', () => unlockTechNode(node.id));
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
        <div style="font-family:var(--mono);font-size:10px;color:var(--gold-light);font-weight:800;">CAPSTONE PROTOCOL · 主线终极合流</div>
        <div style="font-size:16px;font-weight:900;margin-top:2px;">${cap.name}</div>
        <div style="font-size:11.5px;color:rgba(248,242,228,0.82);margin-top:3px;">${cap.summary}（四线均达 T2 + O5 Lv.5 + 洞察 8 + ₵${cap.costFunds}）</div>
      </div>
      <button class="btn ${capChk.ok ? 'btn-gold' : ''}" id="btnUnlockCapstone" ${capUnlocked || !capChk.ok ? 'disabled' : ''}>${capUnlocked ? '已激活零号归档' : capChk.ok ? '启动零号归档协议!' : capChk.reason}</button>
    </div>
  `;
  if (!capUnlocked && capChk.ok) $('btnUnlockCapstone')?.addEventListener('click', () => unlockTechNode('Z0'));
  $('techModal')?.classList.add('open');
}

function unlockTechNode(nodeId) {
  const node = getTechNode(nodeId);
  const chk = canUnlockTech(nodeId, { funds: state.funds, insights: state.insights, unlockedTechs: state.unlockedTechs, clearance: getCurrentClearance() });
  if (!node || !chk.ok) return;
  state.funds -= node.costFunds;
  state.unlockedTechs.add(node.id);
  sound.playReveal(node.id === 'Z0' ? 'ALEPH' : 'HE');
  pushTicker(`[科技研发完成] 点亮【${node.id} · ${node.name}】！`, 'good');
  updateHUD();
  openTechModal();
  scheduleSave();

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

function openOpsModal() {
  sound.playClick();
  const opts = [];
  getOccupiedCells().forEach((c) => {
    const ad = c.anomaly.anomalyData;
    if (!ad.breached) opts.push({ key: `cell:${c.id}`, label: `[异常] ${c.id} · ${ad.name}（解密 ${ad.observation}/3）` });
  });
  if (state.inventory.amnestics > 0) opts.push({ key: 'inv:amnestics', label: `[协议] A级记忆删除剂 ×${state.inventory.amnestics}` });
  if (state.inventory.mnestics > 0) opts.push({ key: 'inv:mnestics', label: `[协议] W级记忆强化剂 ×${state.inventory.mnestics}` });
  state.inventory.clues.forEach((cl) => opts.push({ key: `clue:${cl.id}`, label: `[密文] ${cl.name}` }));
  getLivingStaff().forEach((st) => opts.push({ key: `st:${st.id}`, label: `[外勤] ${st.name}` }));

  const html = opts.length ? opts.map((o) => `<option value="${o.key}">${o.label}</option>`).join('') : '<option value="">（暂无样本）</option>';
  $('opsSlotA').innerHTML = html;
  $('opsSlotB').innerHTML = `<option value="">（无样本 B）</option>${html}`;
  $('opsTalkSelect').innerHTML = html;
  $('opsModal')?.classList.add('open');
}

function resolveOpsTarget(key) {
  if (!key) return null;
  if (key.startsWith('cell:')) {
    const cell = state.world.cells.find((c) => c.id === key.slice(5));
    if (!cell?.anomaly) return null;
    const ad = cell.anomaly.anomalyData;
    return { src: 'cell', cell, card: { id: cell.id, kind: 'anomaly', tier: ad.tier, name: ad.name, aspects: ['anomaly'], anomalyData: ad } };
  }
  if (key === 'inv:amnestics') return { src: 'amn', card: { id: 'amn', kind: 'protocol', protoId: 'amnestics', tier: 'TETH', name: 'A级记忆删除剂', aspects: ['protocol'] } };
  if (key === 'inv:mnestics') return { src: 'mn', card: { id: 'mn', kind: 'protocol', protoId: 'mnestics', tier: 'HE', name: 'W级记忆强化剂', aspects: ['protocol'] } };
  if (key.startsWith('clue:')) {
    const cl = state.inventory.clues.find((x) => x.id === key.slice(5));
    if (!cl) return null;
    return { src: 'clue', clue: cl, card: { id: cl.id, kind: 'clue', tier: cl.tier || 'HE', name: cl.name, aspects: ['clue'] } };
  }
  if (key.startsWith('st:')) {
    const st = state.staff.find((x) => x.id === key.slice(3));
    if (!st) return null;
    return { src: 'staff', staff: st, card: { id: st.id, kind: 'personnel', tier: st.tier, name: st.name, aspects: ['personnel', 'suppression'] } };
  }
  return null;
}

function buildRecipeApi() {
  return {
    spawn: (spec) => {
      if (spec?.kind === 'ego') state.inventory.egos.push({ id: uid('ego'), name: spec.name, tier: spec.tier || 'WAW' });
      else if (spec?.kind === 'clue') state.inventory.clues.push({ id: uid('clue'), name: spec.name, tier: spec.tier || 'HE' });
      else if (spec?.protoId === 'amnestics') state.inventory.amnestics += 1;
      else if (spec?.protoId === 'mnestics') state.inventory.mnestics += 1;
    },
    addFunds: (d) => { state.funds = Math.max(0, state.funds + d); },
    addInsight: (dom, amt = 1) => { state.insights[DOMAIN_META[dom] ? dom : 'reality'] += amt; },
    spawnEnergy: (n) => { state.funds += n * 70; },
    spawnSingularity: () => { state.funds += 220; },
    spawnPouch: (packId) => { setTimeout(() => openPackTearModal(packId), 150); },
    spawnMtf: (_x, _y, name) => spawnStaffAtEntrance('mtf', name),
    spawnClue: (name, _s, tier) => state.inventory.clues.push({ id: uid('clue'), name, tier: tier || 'HE' }),
    spawnProtocol: (pid) => { if (pid === 'mnestics') state.inventory.mnestics += 1; else state.inventory.amnestics += 1; },
    addHume: (d) => { state.hume = Math.max(0.04, Math.min(1.08, state.hume + d)); },
    triggerBreach: (_t, r) => { const c = getOccupiedCells().find((x) => !x.anomaly.anomalyData.breached); if (c) triggerCellBreach(c, r); },
    recordDiscovery,
    log: pushTicker,
  };
}

function runStudyOp() {
  const a = resolveOpsTarget($('opsSlotA')?.value);
  const b = resolveOpsTarget($('opsSlotB')?.value);
  if (!a || (b && $('opsSlotA').value === $('opsSlotB').value)) return;
  const matched = matchAndExecuteRecipe({ kind: 'study', x: 0, y: 0, slots: [{ key: 'a', card: a.card }, { key: 'b', card: b ? b.card : null }] }, buildRecipeApi());
  if (matched) {
    if (a.src === 'amn') state.inventory.amnestics = Math.max(0, state.inventory.amnestics - 1);
    if (a.src === 'mn') state.inventory.mnestics = Math.max(0, state.inventory.mnestics - 1);
    if (a.src === 'clue') state.inventory.clues = state.inventory.clues.filter((x) => x.id !== a.clue.id);
    if (b?.src === 'amn') state.inventory.amnestics = Math.max(0, state.inventory.amnestics - 1);
    if (b?.src === 'mn') state.inventory.mnestics = Math.max(0, state.inventory.mnestics - 1);
    if (b?.src === 'clue') state.inventory.clues = state.inventory.clues.filter((x) => x.id !== b.clue.id);
    sound.playReveal('HE');
  } else if (a.card.kind === 'anomaly' && b?.card?.kind === 'anomaly') {
    state.inventory.clues.push({ id: uid('clue'), name: '机密交叉实验报告', tier: 'HE' });
    sound.playUnlock();
    pushTicker('[交叉实验] 产出 1 份【机密交叉实验报告】！', 'good');
  } else {
    pushTicker('[无特殊反应] 未触发隐藏配方（提示：满解密 3/3 异常单独投入可提取 E.G.O）。', 'info');
  }
  $('opsModal')?.classList.remove('open');
  updateHUD();
  scheduleSave();
}

function runTalkOp() {
  const it = resolveOpsTarget($('opsTalkSelect')?.value);
  if (!it) return;
  const matched = matchAndExecuteRecipe({ kind: 'talk', x: 0, y: 0, slots: [{ key: 'envoy', card: it.card }] }, buildRecipeApi());
  if (matched) {
    if (it.src === 'clue') state.inventory.clues = state.inventory.clues.filter((x) => x.id !== it.clue.id);
    sound.playReveal('HE');
  } else if (it.src === 'cell') {
    const ad = it.cell.anomaly.anomalyData;
    const gain = ad.tier === 'ALEPH' ? 240 : ad.tier === 'WAW' ? 185 : 135;
    it.cell.anomaly = null;
    state.funds += gain;
    sound.playStamp();
    pushTicker(`[异常转交] 已移交 ${ad.name} 腾出 ${it.cell.id}，获预算 +₵${gain}！`, 'good');
  } else {
    state.funds += 75;
    state.inventory.amnestics += 1;
    sound.playUnlock();
    pushTicker('[O5 外交] 获专项补贴 +₵75 与 A级记忆删除剂 ×1！', 'good');
  }
  $('opsModal')?.classList.remove('open');
  updateHUD();
  scheduleSave();
}

function updateCodexFooter() {
  if ($('btnNewRunFromCodex')) {
    $('btnNewRunFromCodex').textContent = state.newRunArmed ? '再次点击确认新局' : '开启新局';
    $('btnNewRunFromCodex').classList.toggle('btn-danger', state.newRunArmed);
  }
  if ($('btnResetCodex')) {
    $('btnResetCodex').textContent = state.codexResetArmed ? '再次点击确认清空' : '重置档案馆';
    $('btnResetCodex').classList.toggle('active', state.codexResetArmed);
  }
  if ($('codexSaveStatus') && state.lastSavedAt) {
    const t = new Date(state.lastSavedAt);
    $('codexSaveStatus').textContent = `自动存档：已保存（${String(t.getHours()).padStart(2, '0')}:${String(t.getMinutes()).padStart(2, '0')}:${String(t.getSeconds()).padStart(2, '0')}）`;
  }
}

function openCodexModal() {
  sound.playClick();
  state.codexResetArmed = false;
  state.newRunArmed = false;
  $('codexStatsRow').innerHTML = `
    <div class="codex-stat-box"><small>最高存活周期</small><strong>DAY ${String(state.meta.bestCycle).padStart(2, '0')}</strong></div>
    <div class="codex-stat-box"><small>已收录异常</small><strong>${state.meta.discoveredAnomalies.length} / ${ALL_ANOMALIES.length}</strong></div>
    <div class="codex-stat-box"><small>已试出隐秘配方</small><strong>${state.meta.discoveredRecipes.length} / ${getTotalRecipeCount()}</strong></div>
  `;
  $('codexGrid').innerHTML = ALL_ANOMALIES.map((a) => {
    const ok = state.meta.discoveredAnomalies.includes(a.code);
    return `<div class="codex-item ${ok ? '' : 'locked'}" data-tier="${a.tier}"><div><div style="font-size:12.5px;font-weight:800;">${ok ? a.name : '████████ [未收容]'}</div><div style="font-family:var(--mono);font-size:10px;color:var(--muted);">${a.code} · ${ok ? a.scpClass : 'CLASSIFIED'}</div></div><span class="dc-tier">${a.tier}</span></div>`;
  }).join('');
  updateCodexFooter();
  $('codexModal')?.classList.add('open');
}

/* --- 3-Choose-1 & Tactile Foil Pack Tearing Ceremony --- */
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
      <div style="display:flex;align-items:center;gap:6px;"><span class="dc-tier" data-tier="${offer.tier}">${offer.tier}</span><span style="font-family:var(--mono);font-size:10.5px;color:var(--muted);">${offer.scpClass}</span></div>
      <div class="choice-quote">${offer.blindQuote}</div>
      <button class="btn btn-gold" style="width:100%;justify-content:center;">择此袋启封</button>
    `;
    renderFoilPack(el.querySelector('canvas'), { theme: offer.foilTheme, tear: 0, title: `匿名档案 [${offer.tier}]` });
    el.addEventListener('click', () => { $('choiceModal').classList.remove('open'); openPackTearModal(offer.packId, offer.anomaly, true); });
    grid.appendChild(el);
  });
  $('choiceModal').classList.add('open');
}

let tearVal = 0, isTearing = false, isCanvasSwiping = false, swipeSX = 0, swipeSY = 0, swipeMax = 0, lastTearT = 0;
let packTilt = { x: 0, y: 0 }, packFx = null, packRaf = null, packTimers = [];

function getPackFx() { if (!packFx && $('packFxCanvas')) packFx = new PackRevealFX($('packFxCanvas')); return packFx; }
function getPackAnchor() {
  const h = $('heroPackCanvas');
  if (h && h.style.display !== 'none') { const r = h.getBoundingClientRect(); if (r.width > 0) return r; }
  return $('packStageWrap')?.getBoundingClientRect() || null;
}
function cleanupPackFx() {
  if (packRaf) { cancelAnimationFrame(packRaf); packRaf = null; }
  packTimers.forEach((id) => clearTimeout(id));
  packTimers = [];
  isTearing = false; isCanvasSwiping = false;
  getPackFx()?.clear();
  $('packModalBox')?.classList.remove('shake-light', 'shake-med', 'shake-heavy');
  $('packFlashVeil')?.classList.remove('flash');
  $('packBurst')?.classList.remove('boom');
  $('tearTrack')?.classList.remove('is-tearing');
  if ($('heroPackCanvas')) { $('heroPackCanvas').classList.remove('is-interactive', 'is-ripping'); $('heroPackCanvas').style.transform = ''; }
}
function closePackModal() {
  cleanupPackFx();
  $('packModal')?.classList.remove('open');
  state.activePackSession = null;
  if (state.pendingMandatoryChoice && !state.gameOver) {
    state.pendingMandatoryChoice = false;
    setTimeout(() => { if (!state.gameOver) { setSpeed(0); openThreeChoiceModal(false); } }, 120);
  }
}
function updateTearUi(v) {
  const pct = Math.max(0, Math.min(1, v));
  $('tearProgress').style.width = `${(pct * 100).toFixed(1)}%`;
  const th = $('tearThumb'), tr = $('tearTrack');
  if (th && tr) th.style.left = `${3 + Math.max(0, tr.clientWidth - (th.offsetWidth || 32) - 6) * pct}px`;
}
function renderActivePouch(tear = tearVal, drop = 0) {
  const s = state.activePackSession;
  if (s) renderFoilPack($('heroPackCanvas'), { theme: s.foilTheme, tear, drop, tiltX: packTilt.x, tiltY: packTilt.y, tier: s.revealTier, title: s.pouchLabel });
}
function openPackTearModal(packId = 'standard', presetAnom = null, isMandatory = false) {
  cleanupPackFx(); sound.playClick(); tearVal = 0; lastTearT = 0; packTilt = { x: 0, y: 0 };
  const def = getPackDef(packId);
  const pendingRoll = isMandatory && presetAnom ? { primaryAnomaly: structuredClone(presetAnom), extras: [] } : def.roll();
  if (presetAnom && !isMandatory) pendingRoll.primaryAnomaly = structuredClone(presetAnom);
  const revealTier = pendingRoll.primaryAnomaly ? pendingRoll.primaryAnomaly.tier : def.id === 'blackmarket' ? 'HE' : 'SUPPLY';
  state.activePackSession = { packId: def.id, foilTheme: def.foilTheme, title: isMandatory ? '总部强制收容指派' : def.name, pouchLabel: isMandatory ? '强制收容' : def.short, isMandatory, pendingRoll, revealTier, isCompleting: false, rolled: null };

  const box = $('packModalBox');
  box.classList.remove('is-revealed'); box.dataset.revealTier = revealTier; box.scrollTop = 0;
  if ($('packFlashVeil')) $('packFlashVeil').dataset.revealTier = revealTier;
  $('heroPackCanvas').style.display = 'block';
  $('packRevealedCardMount').style.display = 'none'; $('packRevealedCardMount').innerHTML = '';
  $('tearControls').style.display = 'flex'; $('packPostActions').style.display = 'none';
  if ($('packStampBadge')) { $('packStampBadge').classList.remove('is-stamped'); $('packStampBadge').textContent = ''; }
  updateTearUi(0);
  $('packModalKicker').textContent = isMandatory ? 'MANDATORY DIRECTIVE · 强制收容' : `CLASSIFIED POUCH · ${def.badge}`;
  $('packModalTitle').textContent = presetAnom ? `启封匿名袋 [${presetAnom.tier}]` : `启封 ${def.name}`;
  renderActivePouch(0, 0);
  $('packModal').classList.add('open');
}
function finishTear() {
  const sess = state.activePackSession;
  if (!sess || sess.isCompleting || sess.rolled) return;
  sess.isCompleting = true; isTearing = false; isCanvasSwiping = false;
  $('heroPackCanvas').classList.add('is-ripping'); $('heroPackCanvas').style.transform = '';
  const startT = tearVal, dur = Math.max(150, (1 - startT) * 300), startAt = performance.now();
  let lastSp = 0, lastSnd = startT;
  const anim = (now) => {
    if (state.activePackSession !== sess) return;
    const raw = Math.min(1, (now - startAt) / dur);
    const cur = startT + (1 - startT) * (raw < 0.5 ? 2 * raw * raw : 1 - Math.pow(-2 * raw + 2, 2) / 2);
    tearVal = cur; updateTearUi(cur); renderActivePouch(cur, 0);
    if (now - lastSp > 34) { lastSp = now; getPackFx()?.emitTearSparks(cur, sess.revealTier, getPackAnchor()); }
    if (cur - lastSnd >= 0.17) { lastSnd = cur; sound.playFoilTick(cur); }
    if (raw < 1) { packRaf = requestAnimationFrame(anim); return; }
    sess.rolled = sess.pendingRoll;
    const tier = sess.revealTier;
    const pal = TIER_FX_PALETTES[tier] || TIER_FX_PALETTES.TETH;
    sound.playFoilRip(tier); getPackFx()?.burst(tier, getPackAnchor());
    $('packBurst').classList.add('boom'); $('packFlashVeil')?.classList.add('flash'); $('tearControls').style.display = 'none';
    if (pal.shake !== 'none') $('packModalBox')?.classList.add(`shake-${pal.shake}`);
    const dStart = performance.now();
    const dropAnim = (ts) => {
      if (state.activePackSession !== sess) return;
      const dt = Math.min(1, (ts - dStart) / 170);
      renderActivePouch(1, dt * dt);
      if (dt < 1) packRaf = requestAnimationFrame(dropAnim);
      else { packRaf = null; showRevealedPack(sess); }
    };
    packRaf = requestAnimationFrame(dropAnim);
  };
  packRaf = requestAnimationFrame(anim);
}
function showRevealedPack(sess) {
  if (state.activePackSession !== sess || !sess.rolled) return;
  const { primaryAnomaly, extras } = sess.rolled;
  $('heroPackCanvas').style.display = 'none';
  const mount = $('packRevealedCardMount'); mount.innerHTML = '';
  let stampTxt = 'DISPATCHED · 战术签收', stampK = 'supply';
  if (primaryAnomaly) {
    const isDup = state.world.cells.some((c) => c.anomaly?.code === primaryAnomaly.code);
    const cardEl = createFullCardElement(primaryAnomaly, state.tick, null, state.artStyle);
    cardEl.style.width = '296px';
    const inner = cardEl.querySelector('.archival-card');
    if (inner) { inner.classList.add('is-revealing'); packTimers.push(setTimeout(() => inner.classList.remove('is-revealing'), 860)); }
    mount.appendChild(cardEl);
    stampTxt = isDup ? 'ASCENDED · 升阶 Lv+1' : !state.meta.discoveredAnomalies.includes(primaryAnomaly.code) ? 'NEW ARCHIVE · 首次收录' : 'CONTAINED · 核准入舱';
    stampK = isDup ? 'ascend' : 'new';
    $('packModalKicker').textContent = `${primaryAnomaly.code} · ${primaryAnomaly.tier} / ${primaryAnomaly.scpClass}`;
    $('packModalTitle').textContent = primaryAnomaly.name;
    $('packRevealQuote').textContent = `${primaryAnomaly.quote}（${primaryAnomaly.type}）`;
    $('packLootList').innerHTML = `
      <div class="pack-loot-row" style="--stagger-i:0;"><strong>1. ${primaryAnomaly.name}</strong><span class="dc-tier" data-tier="${primaryAnomaly.tier}">${primaryAnomaly.tier}</span></div>
      ${extras.map((ex, i) => `<div class="pack-loot-row" style="--stagger-i:${i + 1};"><span>${i + 2}. ${ex.label}</span><span style="font-family:var(--mono);font-size:10.5px;color:var(--blueprint-blue);">入库</span></div>`).join('')}
    `;
  } else {
    mount.innerHTML = `<div class="supply-manifest-card"><div style="font-family:var(--mono);font-size:10px;color:var(--gold);font-weight:700;">SITE-09 SUPPLY MANIFEST</div><h3 style="margin:0;font-size:18px;">${sess.rolled.headline}</h3><p style="margin:0;font-size:12px;">${sess.rolled.quote}</p><div style="border-top:1px dashed var(--faint);padding-top:8px;display:flex;flex-direction:column;gap:6px;">${extras.map((ex, i) => `<div class="supply-manifest-item" style="--stagger-i:${i};">• ${ex.label}</div>`).join('')}</div></div>`;
    $('packModalKicker').textContent = '战术补给清单';
    $('packModalTitle').textContent = sess.rolled.headline;
    $('packRevealQuote').textContent = sess.rolled.quote;
    $('packLootList').innerHTML = extras.map((ex, i) => `<div class="pack-loot-row" style="--stagger-i:${i};"><strong>${i + 1}. ${ex.label}</strong></div>`).join('');
  }
  sound.playCardWhoosh(); sound.playReveal(sess.revealTier);
  mount.style.display = 'block'; $('packModalBox').classList.add('is-revealed'); $('packPostActions').style.display = 'flex';
  packTimers.push(setTimeout(() => {
    const st = $('packStampBadge');
    if (!st || state.activePackSession !== sess) return;
    st.textContent = stampTxt; st.dataset.stampKind = stampK; st.classList.remove('is-stamped'); void st.offsetWidth; st.classList.add('is-stamped');
    sound.playStamp();
  }, 440));
}
function claimPackContents() {
  const sess = state.activePackSession;
  if (!sess?.rolled) return;
  const { primaryAnomaly, extras } = sess.rolled;
  extras.forEach((ex) => {
    if (ex.type === 'grant') state.funds += ex.amount || 180;
    else if (ex.type === 'protocol') {
      if (ex.proto?.id === 'mnestics') state.inventory.mnestics += 1;
      else if (ex.proto?.id === 'amnestics') state.inventory.amnestics += 1;
      else state.funds += 65;
    } else if (ex.type === 'mtf') spawnStaffAtEntrance('mtf');
    else if (ex.type === 'dclass') { for (let i = 0; i < (ex.count || 2); i++) spawnStaffAtEntrance('dclass'); }
    else if (ex.type === 'clue') state.inventory.clues.push({ id: uid('clue'), name: '黑市禁忌密文', tier: 'WAW' });
    else if (ex.type === 'fear') state.hume = Math.max(0.06, state.hume - 0.08);
  });
  sound.playStamp();
  closePackModal();
  if (primaryAnomaly) receiveAnomalyIntoSite(primaryAnomaly);
  else { pushTicker(`[签收入站] ${sess.title} 物资与增援已进入 SITE-09！`, 'good'); updateHUD(); scheduleSave(); }
}

/* =========================================================
   MAIN 60FPS GAME LOOP & INPUT BINDING
   ========================================================= */
function isModalOpen() {
  return Boolean(
    $('packModal')?.classList.contains('open') ||
    $('reqPackModal')?.classList.contains('open') ||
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

const keysDown = new Set();
let lastFrame = performance.now();
let tickAccum = 0;

function gameLoop(now) {
  const dt = Math.min(0.1, (now - lastFrame) / 1000);
  lastFrame = now;

  // Smooth WASD / Arrow camera pan
  const panSpd = 520 * dt;
  if (keysDown.has('KeyW') || keysDown.has('ArrowUp')) state.camera.y += panSpd;
  if (keysDown.has('KeyS') || keysDown.has('ArrowDown')) state.camera.y -= panSpd;
  if (keysDown.has('KeyA') || keysDown.has('ArrowLeft')) state.camera.x += panSpd;
  if (keysDown.has('KeyD') || keysDown.has('ArrowRight')) state.camera.x -= panSpd;

  tickAccum += dt;
  if (tickAccum >= 0.09) {
    tickAccum = 0;
    state.tick += 1;
    if (inspectorDioramaCanvas && state.selectedCellId) {
      const c = state.world.cells.find((x) => x.id === state.selectedCellId);
      if (c?.anomaly) renderStyledDiorama(inspectorDioramaCanvas, c.anomaly.anomalyData, state.tick);
    }
    if (state.activePackSession?.rolled?.primaryAnomaly) {
      const pcv = $('packRevealedCardMount')?.querySelector('.full-diorama-canvas');
      if (pcv) renderStyledDiorama(pcv, state.activePackSession.rolled.primaryAnomaly, state.tick);
    }
  }

  if (state.speed > 0 && !state.gameOver && !isModalOpen()) {
    const simDt = dt * state.speed;
    state.cycleElapsed += simDt;
    if (state.cycleElapsed >= state.cycleDuration) resolveTimeCycle();
    else updateCycleBarDOM();

    stepDoorsAnimation(simDt);
    stepStaffAI(simDt);
    stepBreachRiotAI(simDt);

    state.hazardAccum += simDt;
    if (state.hazardAccum >= 10) {
      state.hazardAccum = 0;
      const cloaked = getOccupiedCells().filter((c) => isCellCloakedAntimeme(c)).length;
      const unshieldedMem = getOccupiedCells().filter(
        (c) => c.anomaly.anomalyData.metaTrait === 'memetic' && !c.isolated && !isCellCoveredBy(c, 'faraday'),
      ).length;
      if (cloaked > 0 || unshieldedMem > 0) {
        state.hume = Math.max(0.03, state.hume - cloaked * 0.03 - unshieldedMem * 0.02);
        updateHumeHUD();
      } else if (state.breaches.length === 0 && state.hume < 1.0) {
        if (state.world.objects.some((o) => o.type === 'sra' && o.powered && !o.damaged)) {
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

  // Prune expired FX & render 60fps Top-Down Prison Architect World!
  state.fxList = state.fxList.filter((f) => now - f.startAt <= f.duration);
  renderSiteCanvas($('siteCanvas'), {
    world: state.world,
    camera: state.camera,
    staff: state.staff,
    breaches: state.breaches,
    fxList: state.fxList,
    utilitiesView: state.utilitiesView,
    activeTool: state.activeTool,
    hoverTile: state.hoverTile,
    selectedStaffId: state.selectedStaffId,
    selectedCellId: state.selectedCellId,
    pendingAnomaly: state.pendingAnomaly,
    sraRadiusMult: getCurrentTechMods().sraRadiusMult || 1,
    tick: state.tick,
    now,
  });

  requestAnimationFrame(gameLoop);
}

function hydrateIcons() {
  if ($('btnPause')) $('btnPause').innerHTML = `${sigil('pause')} 暂停`;
  if ($('btnSpeed1')) $('btnSpeed1').innerHTML = `${sigil('play')} 1×`;
  if ($('btnSpeed2')) $('btnSpeed2').innerHTML = `${sigil('fast')} 2×`;
  if ($('btnOpenPacks')) $('btnOpenPacks').innerHTML = `${sigil('pouch')} 调拨包`;
  if ($('btnOpenTech')) $('btnOpenTech').innerHTML = `${sigil('study')} 科技树 <strong id="techCountBadge">${state.unlockedTechs.size}/${TECH_NODES.length}</strong>`;
  if ($('btnOpenOps')) $('btnOpenOps').innerHTML = `${sigil('talk')} 研究/外交`;
  if ($('btnOpenCodex')) $('btnOpenCodex').innerHTML = `${sigil('archive')} 档案馆 <strong id="codexCount">${state.meta.discoveredAnomalies.length}/${ALL_ANOMALIES.length}</strong>`;
  if ($('btnNextCycleNow')) $('btnNextCycleNow').innerHTML = `${sigil('time')} 结算`;
  if ($('catSelect')) $('catSelect').innerHTML = `${sigil('center')} 选择`;
  if ($('catBuild')) $('catBuild').innerHTML = `${sigil('bulkhead')} 建造墙门`;
  if ($('catObjects')) $('catObjects').innerHTML = `${sigil('energy')} 设施管网`;
  if ($('catStaff')) $('catStaff').innerHTML = `${sigil('personnel')} 编制征召`;
  if ($('catProtocols')) $('catProtocols').innerHTML = `${sigil('protocol')} 战术协议`;
  if ($('btnUtilities')) $('btnUtilities').innerHTML = `${sigil('energy')} 管网 [U]`;
}

function bindEvents() {
  const cv = $('siteCanvas');
  const activePtrs = new Map();
  let pinch = null;
  let dragPan = null;
  let isPainting = false;
  let downMoved = false;

  cv.addEventListener('contextmenu', (e) => e.preventDefault());
  cv.addEventListener('pointerdown', (e) => {
    activePtrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    try { cv.setPointerCapture(e.pointerId); } catch {}
    downMoved = false;

    if (activePtrs.size === 2) {
      dragPan = null; isPainting = false;
      const pts = Array.from(activePtrs.values());
      const mx = (pts[0].x + pts[1].x) / 2, my = (pts[0].y + pts[1].y) / 2;
      pinch = { dist: Math.max(10, Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y)), scale: state.camera.scale, wx: (mx - state.camera.x) / state.camera.scale, wy: (my - state.camera.y) / state.camera.scale };
      return;
    }

    const paintable = ['wall', 'demolish', 'isolation', 'cable'].includes(state.activeTool);
    if (e.button === 1 || e.button === 2 || (e.button === 0 && !paintable)) {
      dragPan = { sx: e.clientX, sy: e.clientY, ox: state.camera.x, oy: state.camera.y, btn: e.button };
    } else if (e.button === 0 && paintable) {
      isPainting = true;
      const t = screenToWorldTile(e.clientX, e.clientY);
      applyToolAtTile(t.tx, t.ty, false);
    }
  });

  cv.addEventListener('pointermove', (e) => {
    if (activePtrs.has(e.pointerId)) activePtrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const t = screenToWorldTile(e.clientX, e.clientY);
    state.hoverTile = { tx: t.tx, ty: t.ty };

    if (activePtrs.size >= 2 && pinch) {
      const pts = Array.from(activePtrs.values());
      const mx = (pts[0].x + pts[1].x) / 2, my = (pts[0].y + pts[1].y) / 2;
      const d = Math.max(10, Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y));
      const ns = Math.max(0.30, Math.min(1.85, pinch.scale * (d / pinch.dist)));
      state.camera.scale = ns;
      state.camera.x = mx - pinch.wx * ns;
      state.camera.y = my - pinch.wy * ns;
      return;
    }

    if (isPainting) {
      applyToolAtTile(t.tx, t.ty, true);
      return;
    }

    if (dragPan) {
      if (Math.hypot(e.clientX - dragPan.sx, e.clientY - dragPan.sy) > 6) {
        downMoved = true;
        cv.classList.add('is-panning');
      }
      if (downMoved) {
        state.camera.x = dragPan.ox + (e.clientX - dragPan.sx);
        state.camera.y = dragPan.oy + (e.clientY - dragPan.sy);
      }
    }
  });

  const endPtr = (e) => {
    activePtrs.delete(e.pointerId);
    if (activePtrs.size < 2) pinch = null;
    if (dragPan && !downMoved && dragPan.btn === 0) {
      const t = screenToWorldTile(e.clientX, e.clientY);
      applyToolAtTile(t.tx, t.ty, false);
    }
    dragPan = null;
    isPainting = false;
    cv.classList.remove('is-panning');
  };
  cv.addEventListener('pointerup', endPtr);
  cv.addEventListener('pointercancel', endPtr);
  cv.addEventListener('wheel', (e) => {
    e.preventDefault();
    zoomCamera(e.deltaY < 0 ? 1.1 : 0.91, e.clientX, e.clientY);
  }, { passive: false });

  // Category Tabs
  document.querySelectorAll('.pa-cat-btn').forEach((btn) => {
    btn.addEventListener('click', () => { sound.playClick(); setCategory(btn.dataset.cat); });
  });

  // Utilities & Master Lockdown Switches
  $('btnUtilities')?.addEventListener('click', () => {
    state.utilitiesView = !state.utilitiesView;
    sound.playClick();
    updateHUD();
  });
  $('btnLockdown')?.addEventListener('click', () => {
    state.world.lockdown = !state.world.lockdown;
    if (state.world.lockdown) {
      state.world.doors.forEach((d) => {
        if ((d.type === 'blast' || (d.type === 'remote' && d.powered)) && !d.broken) d.openAmt = 0;
      });
      sound.playAlarm();
      pushTicker('[全站紧急封锁 LOCKDOWN] 全部防爆门与通电远程隔离闸已强行闭锁！', 'warn');
    } else {
      sound.playStamp();
      pushTicker('[封锁解除] 全站防爆门与远程闸已恢复自动通行模式。', 'good');
    }
    updateHUD();
    scheduleSave();
  });

  // Top HUD & Modals
  $('btnPause')?.addEventListener('click', () => setSpeed(state.speed === 0 ? 1 : 0));
  $('btnSpeed1')?.addEventListener('click', () => setSpeed(1));
  $('btnSpeed2')?.addEventListener('click', () => setSpeed(2));
  $('btnNextCycleNow')?.addEventListener('click', () => { if (!state.gameOver) resolveTimeCycle(); });

  $('btnOpenPacks')?.addEventListener('click', openReqPackModal);
  $('btnCloseReqPack')?.addEventListener('click', () => $('reqPackModal')?.classList.remove('open'));
  $('reqPackModal')?.addEventListener('click', (e) => { if (e.target === $('reqPackModal')) $('reqPackModal').classList.remove('open'); });

  $('btnOpenTech')?.addEventListener('click', openTechModal);
  $('btnCloseTech')?.addEventListener('click', () => $('techModal')?.classList.remove('open'));
  $('techModal')?.addEventListener('click', (e) => { if (e.target === $('techModal')) $('techModal').classList.remove('open'); });

  $('btnOpenOps')?.addEventListener('click', openOpsModal);
  $('btnCloseOps')?.addEventListener('click', () => $('opsModal')?.classList.remove('open'));
  $('opsModal')?.addEventListener('click', (e) => { if (e.target === $('opsModal')) $('opsModal').classList.remove('open'); });
  $('btnRunStudy')?.addEventListener('click', runStudyOp);
  $('btnRunTalk')?.addEventListener('click', runTalkOp);

  $('btnOpenCodex')?.addEventListener('click', openCodexModal);
  $('btnCloseCodex')?.addEventListener('click', () => $('codexModal')?.classList.remove('open'));
  $('codexModal')?.addEventListener('click', (e) => { if (e.target === $('codexModal')) $('codexModal').classList.remove('open'); });

  $('btnNewRunFromCodex')?.addEventListener('click', () => {
    if (!state.newRunArmed) { state.newRunArmed = true; state.codexResetArmed = false; sound.playClick(); updateCodexFooter(); return; }
    clearSave(); location.reload();
  });
  $('btnResetCodex')?.addEventListener('click', () => {
    if (!state.codexResetArmed) { state.codexResetArmed = true; state.newRunArmed = false; sound.playMemeticGlitch(); updateCodexFooter(); return; }
    state.codexResetArmed = false;
    state.meta = { discoveredAnomalies: [INITIAL_ANOMALIES[0].code], discoveredRecipes: [], bestCycle: 1, totalBreachesSuppressed: 0 };
    saveMeta(); updateHUD(); openCodexModal();
  });

  $('btnContinueEndless')?.addEventListener('click', () => { state.endlessMode = true; $('victoryModal')?.classList.remove('open'); setSpeed(1); });
  $('btnVictoryRestart')?.addEventListener('click', () => { clearSave(); location.reload(); });
  $('btnRestartRun')?.addEventListener('click', () => { clearSave(); location.reload(); });

  $('btnCloseInspect')?.addEventListener('click', closeInspectorDrawer);
  $('btnCloseChoice')?.addEventListener('click', () => $('choiceModal')?.classList.remove('open'));
  $('btnClosePack')?.addEventListener('click', closePackModal);
  $('btnPlaceOnDesk')?.addEventListener('click', claimPackContents);

  // Foil Pack Tear Events
  const heroPack = $('heroPackCanvas');
  heroPack?.addEventListener('pointerdown', (e) => {
    const s = state.activePackSession; if (!s || s.isCompleting || s.rolled) return;
    e.preventDefault(); isCanvasSwiping = true; swipeSX = e.clientX; swipeSY = e.clientY; swipeMax = 0;
    try { heroPack.setPointerCapture(e.pointerId); } catch {}
  });
  heroPack?.addEventListener('pointermove', (e) => {
    const s = state.activePackSession; if (!s || s.isCompleting || s.rolled) return;
    const r = heroPack.getBoundingClientRect(); if (!r.width) return;
    packTilt.x = (Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) - 0.5) * 2;
    packTilt.y = (Math.max(0, Math.min(1, (e.clientY - r.top) / r.height)) - 0.5) * 2;
    if (isCanvasSwiping) {
      swipeMax = Math.max(swipeMax, Math.hypot(e.clientX - swipeSX, e.clientY - swipeSY));
      const nt = Math.max(0.05, Math.min(1, Math.abs(e.clientX - swipeSX) / (r.width * 0.65)));
      if (nt > tearVal) { tearVal = nt; updateTearUi(tearVal); if (tearVal - lastTearT >= 0.1) { lastTearT = tearVal; sound.playFoilTick(tearVal); } }
      renderActivePouch(tearVal * 0.85, 0);
      if (tearVal >= 0.7) { isCanvasSwiping = false; finishTear(); }
    }
  });
  const endSw = () => { if (!isCanvasSwiping) return; isCanvasSwiping = false; if (swipeMax < 32 || tearVal >= 0.12) finishTear(); else { tearVal = 0; updateTearUi(0); renderActivePouch(0, 0); } };
  heroPack?.addEventListener('pointerup', endSw);
  heroPack?.addEventListener('click', () => { const s = state.activePackSession; if (s && !s.isCompleting && !s.rolled) finishTear(); });

  const track = $('tearTrack');
  track?.addEventListener('pointerdown', (e) => {
    const s = state.activePackSession; if (!s || s.isCompleting || s.rolled) return;
    e.preventDefault(); isTearing = true; try { track.setPointerCapture(e.pointerId); } catch {}
    const r = track.getBoundingClientRect();
    tearVal = Math.max(0.1, Math.min(1, (e.clientX - r.left) / Math.max(1, r.width)));
    updateTearUi(tearVal); renderActivePouch(tearVal * 0.85, 0); sound.playFoilTick(tearVal);
  });
  track?.addEventListener('pointermove', (e) => {
    if (!isTearing) return;
    const r = track.getBoundingClientRect();
    tearVal = Math.max(0, Math.min(1, (e.clientX - r.left) / Math.max(1, r.width)));
    updateTearUi(tearVal); renderActivePouch(tearVal * 0.85, 0);
    if (tearVal > 0.7) { isTearing = false; finishTear(); }
  });
  const endTr = () => { if (!isTearing) return; isTearing = false; finishTear(); };
  track?.addEventListener('pointerup', endTr);
  track?.addEventListener('click', () => { const s = state.activePackSession; if (s && !s.isCompleting && !s.rolled) finishTear(); });

  // Keyboard shortcuts (Space pause, U utilities, Escape cancel, WASD pan)
  window.addEventListener('keydown', (e) => {
    if (e.target.tagName === 'SELECT' || e.target.tagName === 'INPUT') return;
    keysDown.add(e.code);
    if (e.code === 'Space' && !e.repeat) { e.preventDefault(); setSpeed(state.speed === 0 ? 1 : 0); }
    else if (e.code === 'KeyU' && !e.repeat) { state.utilitiesView = !state.utilitiesView; sound.playClick(); updateHUD(); }
    else if (e.key === 'Escape') {
      setCategory('select');
      state.selectedStaffId = null;
      closeInspectorDrawer();
      closePackModal();
      ['reqPackModal', 'techModal', 'codexModal', 'opsModal', 'choiceModal'].forEach((id) => $(id)?.classList.remove('open'));
    }
  });
  window.addEventListener('keyup', (e) => keysDown.delete(e.code));
  window.addEventListener('resize', fitCameraToSite);
  window.addEventListener('beforeunload', () => saveRunNow());
}

function init() {
  document.body.dataset.art = 'styleA';
  const restored = tryRestoreSave();
  if (!restored || Object.keys(state.shelfStock || {}).length === 0) restockPackShelf();
  hydrateIcons();
  fitCameraToSite();
  bindEvents();
  updateHUD();

  if (restored) {
    setSpeed(0);
    pushTicker(`[自动续档] 已恢复第 ${String(state.cycle).padStart(2, '0')} 周期 SITE-09 建筑平面图（按 Space 继续）。`, 'good');
  } else {
    pushTicker('SITE-09 建筑师模式上线！点地图上的异常派特工巡检，点【建造墙门/设施管网】自由扩建布线，按 U 看电力与稳态力场，危急时拍下右下角【紧急封锁】！', 'good');
    saveRunNow();
  }
  requestAnimationFrame(gameLoop);
}

init();
