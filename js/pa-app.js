/* ARCHIVE ZERO v0.15.1 — SITE-09 ARCHITECT (Prison Architect × SCP Foundation)
   Full-Viewport 2D Top-Down Canvas Simulation | A* Pathfinding | Power Grid | Lockdown | Foil Packs | 13-Node Tech Tree */

import { INITIAL_ANOMALIES, PROTOCOLS } from './data.js';
import { DEFAULT_FLOOR, FLOOR_B1, FLOOR_G0, ensureEntityFloor, isFloorId, isOnFloor, nextFloorId } from './floors.js';
import { createInitialSurfaceWorld, serializeSurface, deserializeSurface, getSurfaceGate } from './pa-surface.js';
import { resolveConvoyRun, findSurfaceFeature, isTileInsideFeature, featureCenterTile, SURFACE_EXPOSURE } from './surface-rules.js';
import { isDclass, escortNeedFor, pickEscorts, nextFreeCellIndex, DCLASS_CELL_RECOVERY } from './dclass-rules.js';
import { ALL_ANOMALIES } from './registries/packs-registry.js';
import { matchAndExecuteRecipe, getTotalRecipeCount, getRecipeDiscoveryIds, getRandomProtocol, diagnoseStudyAttempt, RECIPE_REGISTRY } from './registries/recipes-registry.js';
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
  STAFF_CYCLE_SALARIES,
  getAnomalyDomain,
  computeSiteUpkeepBreakdown,
  computeCellStipendBreakdown,
} from './registries/facility-registry.js';
import { getEventDef, rollEventDef } from './registries/events-registry.js';
import {
  createInitialGoiState,
  normalizeGoiState,
  popDueGoiFollowup,
  recordGoiDecision,
  recordGocInspectionOutcome,
  selectBlackMarketSurrenderAsset,
  getBloodMoonModifiers,
  pickRaidAirlockId,
  createCiRaidSquad,
} from './goi-events.js';
import {
  ROOM_TYPES,
  getRoomTypeDef,
  getRoomAt,
  evaluateRoomStatus,
} from './registries/rooms-registry.js';
import {
  getCategoryDef,
  getSubcategoryDef,
  getToolsForSubcategory,
  createInitialSubcategoryState,
} from './registries/toolbar-registry.js';
import {
  getDeploymentSectors,
  createInitialDeployment,
  normalizeDeployment,
  adjustSectorDeployment,
  getSectorAtTile,
  assignStaffToDeploymentSectors,
  isSecurityManned,
  getMannedResearchRooms,
  planAutonomousStaffOrder,
  computeSiteDangerLevel,
} from './deployment.js';
import {
  GRANT_DEFS,
  createInitialGrantsState,
  normalizeGrantsState,
  acceptGrant,
  evaluateActiveGrants,
  INTAKE_TIERS,
  selectIntakeAnomaly,
} from './grants-intake.js';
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
  SITE_ANCHORS,
  getRaidAirlock,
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
  getCellTiles,
  getCellDoors,
  isDoorBlocking,
  findPath,
  findBlockingLockedDoors,
  tryZoneContainmentCell,
  tryZoneFunctionalRoom,
  SITE_FOCUS,
  getPortalsForFloor,
  DCLASS_CELLS,
} from './pa-world.js';
import { renderSiteCanvas } from './pa-renderer.js';
import {
  getConstructionSpec,
  isConstructionTool,
  validateConstructionJob,
  createConstructionJob,
  findConstructionPath,
  applyConstructionJob,
} from './construction.js';
import {
  prepareAnomalyContainment,
  evaluateContainment,
  getMissingProtocols,
} from './containment-rules.js';
import { applyResearchYield } from './economy-research.js';
import { getFactionView, planGocGoodwill, planForecast } from './diplomacy.js';
import {
  ensureAnomalyResearch,
  advanceAnomalyResearch,
  getAnomalyResearchView,
} from './anomaly-research.js';
import { renderStyledDiorama } from './pixel-art.js';
import { sigil } from './sigils.js';
import { createFullCardElement } from './card.js';
import { sound } from './audio.js';
import {
  spendInsights,
  getCycleSettlementGuard,
  claimMaintenanceReward,
  evaluateDeficitOutcome,
  MAX_CONSECUTIVE_DEFICITS,
} from './economy-transactions.js';
import { normalizeRunSnapshot, normalizeMetaSnapshot } from './save-game.js';
import {
  DEFAULT_DIFFICULTY_ID,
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
} from './difficulty-registry.js';
import {
  MAX_IMPORT_CHARS,
  buildExportText,
  deleteSlot,
  listSlots,
  normalizeSlotId,
  parseSaveText,
  readSlot,
  suggestExportFilename,
  summarizeRunSnapshot,
  writeSlot,
} from './save-slots.js';
import { advanceFixedSteps, probabilityForRate } from './simulation-clock.js';
import { isContainmentOperationalCached } from './topology-cache.js';
import {
  STAFF_BASE_HP,
  ensureStaffVitals,
  computeStaffMorale,
  applyStaffPhysicalDamage,
  applyStaffSanDamage,
} from './staff-rules.js';

const $ = (id) => document.getElementById(id);
const APP_VERSION = 'v0.21.0';
const META_KEY = 'archive_zero_pa_meta_v1';
const LEGACY_META_KEY = 'archive_zero_meta_v3';
const PA_SAVE_KEY = 'archive_zero_pa_v9';
const SETTINGS_KEY = 'archive_zero_pa_settings_v1';

export const eventBus = {
  listeners: {},
  on(ev, fn) { (this.listeners[ev] ||= []).push(fn); },
  emit(ev, p) { (this.listeners[ev] || []).forEach((fn) => fn(p)); },
};

function uid(prefix = 'id') {
  return `${prefix}-${Math.random().toString(36).slice(2, 8)}`;
}

function loadMeta() {
  const options = {
    allowedAnomalies: ALL_ANOMALIES.map((anomaly) => anomaly.code),
    allowedRecipes: getRecipeDiscoveryIds('pa'),
    defaultAnomaly: INITIAL_ANOMALIES[0].code,
  };
  try {
    const raw = localStorage.getItem(META_KEY) || localStorage.getItem(LEGACY_META_KEY);
    if (raw) return normalizeMetaSnapshot(JSON.parse(raw), options);
  } catch {}
  return normalizeMetaSnapshot(null, options);
}

function saveMeta() {
  try { localStorage.setItem(META_KEY, JSON.stringify(state.meta)); } catch {}
}

/* Phase C: run difficulty is a persisted setting that each run snapshot also carries. */
function loadSettings() {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') return { difficulty: normalizeDifficultyId(parsed.difficulty) };
    }
  } catch {}
  return { difficulty: DEFAULT_DIFFICULTY_ID };
}

function saveSettings() {
  try { localStorage.setItem(SETTINGS_KEY, JSON.stringify({ difficulty: normalizeDifficultyId(state.difficulty) })); } catch {}
}

const initialSettings = loadSettings();

function createInitialStaff() {
  return [
    {
      id: 'st-lin', name: '特工 · 林恪', kind: 'agent', tier: 'TETH',
      hp: STAFF_BASE_HP.agent, maxHp: STAFF_BASE_HP.agent,
      san: 100, maxSan: 100, equippedEgo: null,
      floor: DEFAULT_FLOOR,
      x: 24.5, y: 5.5, angle: 0, state: 'idle', path: [],
      targetCellId: null, targetBreachId: null, targetRaiderId: null, targetBedId: null,
      workElapsed: 0, workDuration: 5, attackCd: 0,
    },
    {
      id: 'st-eng-1', name: '工程师 · 韩榫', kind: 'engineer', tier: 'TETH',
      hp: STAFF_BASE_HP.engineer, maxHp: STAFF_BASE_HP.engineer,
      san: 100, maxSan: 100, equippedEgo: null,
      floor: DEFAULT_FLOOR,
      x: 31.5, y: 5.5, angle: 0, state: 'idle', path: [],
      targetCellId: null, targetBreachId: null, targetRaiderId: null, targetBedId: null, targetJobId: null,
      workElapsed: 0, workDuration: 5, attackCd: 0, buildFxCd: 0,
    },
    {
      id: 'st-d1', name: 'D 级人员 #1', kind: 'dclass', tier: 'ZAYIN',
      hp: STAFF_BASE_HP.dclass, maxHp: STAFF_BASE_HP.dclass,
      san: 60, maxSan: 60, equippedEgo: null,
      floor: DEFAULT_FLOOR,
      x: 20.5, y: 36.5, angle: 0, state: 'confined', path: [], cellIndex: 0, escortTargetId: null, escortedBy: null, returning: false,
      targetCellId: null, targetBreachId: null, targetRaiderId: null, targetBedId: null,
      workElapsed: 0, workDuration: 5, attackCd: 0,
    },
    {
      id: 'st-d2', name: 'D 级人员 #2', kind: 'dclass', tier: 'ZAYIN',
      hp: STAFF_BASE_HP.dclass, maxHp: STAFF_BASE_HP.dclass,
      san: 60, maxSan: 60, equippedEgo: null,
      floor: DEFAULT_FLOOR,
      x: 23.5, y: 36.5, angle: 0, state: 'confined', path: [], cellIndex: 1, escortTargetId: null, escortedBy: null, returning: false,
      targetCellId: null, targetBreachId: null, targetRaiderId: null, targetBedId: null,
      workElapsed: 0, workDuration: 5, attackCd: 0,
    },
  ];
}

const state = {
  artStyle: 'styleA',
  difficulty: initialSettings.difficulty,
  meta: loadMeta(),
  world: createInitialSiteWorld(INITIAL_ANOMALIES[0]),
  surface: createInitialSurfaceWorld(),
  viewFloor: FLOOR_B1,
  convoy: { nextCycle: 3, delivered: 0, ambushed: 0 },
  staff: createInitialStaff(),
  constructionJobs: [],
  constructionSeq: 0,
  inventory: {
    amnestics: 1,
    mnestics: 0,
    egos: [], // [{ id, name, tier }]
    clues: [], // [{ id, name, tier }]
  },
  breaches: [],
  raiders: [],
  fxList: [],
  camera: { x: 0, y: 0, scale: 0.85 },
  utilitiesView: false,
  surveillanceView: false,
  deploymentView: false,
  deploymentRole: 'agents',
  deployment: createInitialDeployment(),
  grants: createInitialGrantsState(),
  intakeCycle: 0,
  eventDeskTab: 'dispatch',
  autonomyAccum: 0,
  researchLabAccum: 0,
  grantCheckAccum: 0,
  patrolDraft: [],
  activeCategory: 'select',
  activeSubcategoryByCat: createInitialSubcategoryState(),
  activeTool: 'select',
  hoverTile: null,
  selectedStaffId: null,
  selectedCellId: null,
  pendingAnomaly: null,
  transfer: null,
  deferredAnomaly: null,
  activeEvent: null,
  eventQueue: [],
  eventLog: [],
  recentEventIds: [],
  timedEvents: [],
  goiState: createInitialGoiState(),
  requestEventCycle: 0,
  eventDeskOpen: false,
  funds: applyDifficultyFunds(SCP_ECONOMY.initialFunds, initialSettings.difficulty),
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
  lastSettledCycle: 0,
  simulationTime: 0,
  saveAccum: 0,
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
  saveArmed: null,
  newRunDifficultyId: DEFAULT_DIFFICULTY_ID,
  newRunSource: 'codex',
  briefingDismissed: false,
  ledgerOpen: false,
  objectivesOpen: false,
  arrivalNotice: null,
  combatBlockInfo: null,
  airlockPulseCd: 0,
  lastSavedAt: null,
  tickers: [],
};

let inspectorDioramaCanvas = null;

function getCurrentTechMods() {
  return getTechModifiers(state.unlockedTechs);
}

function getRunDifficulty() {
  return getDifficultyPreset(state.difficulty);
}

/* Slot labels, versions and import errors are attacker-controlled text; never inject them raw. */
function escapeSaveText(value) {
  return String(value ?? '').replace(/[&<>"']/g, (ch) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  }[ch]));
}

function isActiveStaff(member) {
  return Boolean(member) && member.state !== 'dead' && member.state !== 'evacuated';
}

function getLivingStaff() {
  return state.staff.filter(isActiveStaff);
}

/* M5: every third cycle a convoy leaves the motor pool; anything hostile on the surface ambushes it. */
function runConvoySupply() {
  const surfaceThreat = state.raiders.some((r) => isOnFloor(r, FLOOR_G0)) || state.breaches.some((b) => isOnFloor(b, FLOOR_G0));
  const run = resolveConvoyRun({ cycle: state.cycle, nextCycle: state.convoy.nextCycle, surfaceThreat });
  if (!run) return;
  state.convoy.nextCycle = run.nextCycle;
  if (run.delivered) {
    state.convoy.delivered += 1;
    state.funds += run.supply;
    state.inventory.amnestics = (state.inventory.amnestics || 0) + run.amnestics;
    pushTicker(`[车队补给 +₵${run.supply}] 补给车队自车库经南侧入口送达，另附记忆删除剂 ×${run.amnestics}。`, 'good');
  } else {
    state.convoy.ambushed += 1;
    pushTicker('[车队遭袭] 补给车队在地表被拦截，本轮补给全部损失！', 'warn');
  }
}

function getOccupiedCells() {
  return state.world.cells.filter((c) => Boolean(c.anomaly));
}

function initializeAnomalyResearchStates() {
  const anomalyData = state.world.cells.map((cell) => cell.anomaly?.anomalyData);
  anomalyData.push(state.pendingAnomaly);
  anomalyData.push(state.transfer?.anomaly?.anomalyData);
  anomalyData.push(state.deferredAnomaly?.anomaly);
  anomalyData.push(state.deferredAnomaly?.transfer?.anomaly?.anomalyData);
  anomalyData.filter(Boolean).forEach((data) => ensureAnomalyResearch(data));
}

function cellCenter(cell) {
  if (Array.isArray(cell.tiles) && cell.tiles.length > 0) {
    const sum = cell.tiles.reduce((acc, [x, y]) => ({ x: acc.x + x + 0.5, y: acc.y + y + 0.5 }), { x: 0, y: 0 });
    return { x: sum.x / cell.tiles.length, y: sum.y / cell.tiles.length };
  }
  return { x: (cell.x1 + cell.x2 + 1) / 2, y: (cell.y1 + cell.y2 + 1) / 2 };
}

/* A registered room only earns containment status while a door and a structural route exist. */
function isContainmentCellOperational(world, cell) {
  return isContainmentOperationalCached(world, cell);
}

function hasBreachLineOfSight(world, sx, sy, tx, ty) {
  const dist = Math.hypot(tx - sx, ty - sy);
  const steps = Math.max(1, Math.ceil(dist * 6));
  for (let i = 1; i < steps; i += 1) {
    const x = sx + ((tx - sx) * i) / steps;
    const y = sy + ((ty - sy) * i) / steps;
    const txTile = Math.floor(x);
    const tyTile = Math.floor(y);
    if (!inBounds(txTile, tyTile)) return false;
    const tile = world.tiles[tyTile][txTile];
    if (tile === T_WALL || tile === T_BEDROCK) return false;
    const door = getDoorAt(world, txTile, tyTile);
    if (door && isDoorBlocking(world, door, 'breach')) return false;
  }
  return true;
}

function isRepairContested(tx, ty) {
  const breachNear = state.breaches.some((br) => {
    const anom = findAnomalyById(br.anomalyId);
    return isOnFloor(br, FLOOR_B1) && anom && Math.hypot(anom.x - (tx + 0.5), anom.y - (ty + 0.5)) <= 4.5;
  });
  if (breachNear) return true;
  return state.raiders.some((raider) => isOnFloor(raider, FLOOR_B1) && Math.hypot(raider.x - (tx + 0.5), raider.y - (ty + 0.5)) <= 4.5);
}

function warnContainmentAccessLostAt(tx, ty) {
  state.world.cells.forEach((cell) => {
    const affected = tx >= cell.x1 - 1 && tx <= cell.x2 + 1 && ty >= cell.y1 - 1 && ty <= cell.y2 + 1;
    if (affected && cell.anomaly && !isContainmentCellOperational(state.world, cell)) {
      pushTicker(`[收容资格失效] ${cell.id} 已失去有效门或对外通道，津贴与安保计数暂停。`, 'warn');
    }
  });
}

function isTileUnderCCTV(x, y, floorId = FLOOR_B1) {
  if (floorId !== FLOOR_B1) return false;
  const securityOnline = state.world.objects.some((o) => o.type === 'security' && o.powered && !o.damaged);
  const manned = isSecurityManned(state.world, state.staff);
  const radius = (OBJECT_SPECS.camera?.radius || 6) + (manned ? 2.5 : securityOnline ? 1.5 : 0);
  return state.world.objects.some((o) => o.type === 'camera' && o.powered && !o.damaged && Math.hypot(o.tx + 0.5 - x, o.ty + 0.5 - y) <= radius);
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
  const base = computeCellStipendBreakdown(cell, {
    operational: isContainmentCellOperational(state.world, cell),
    cloaked: isCellCloakedAntimeme(cell),
  }).total;
  return applyDifficultyStipend(base, state.difficulty);
}

function computeExpectedNet() {
  const occ = getOccupiedCells();
  const cellItems = occ.map((cell) => {
    const breakdown = computeCellStipendBreakdown(cell, {
      operational: isContainmentCellOperational(state.world, cell),
      cloaked: isCellCloakedAntimeme(cell),
    });
    return { cell, breakdown };
  });
  const baseStipend = applyDifficultyStipend(cellItems.reduce((sum, item) => sum + item.breakdown.total, 0), state.difficulty);
  const cleanSite = state.breaches.length === 0
    && state.raiders.length === 0
    && !state.world.powerSummary?.overloaded
    && occ.length > 0
    && occ.every((c) => !c.anomaly.anomalyData.breached && isContainmentCellOperational(state.world, c));
  const cleanSiteBonus = cleanSite ? Math.round(baseStipend * 0.15) : 0;
  const stipend = baseStipend + cleanSiteBonus;
  const generatorCount = state.world.objects.filter((o) => o.type === 'generator' && !o.damaged).length;
  const upkeepBreakdown = computeSiteUpkeepBreakdown({
    staff: state.staff,
    powerSummary: state.world.powerSummary || { totalLoad: 0, totalCapacity: 0, overloaded: false },
    occupiedCount: occ.length,
    generatorCount,
    techMods: getCurrentTechMods(),
  });
  const upkeep = applyDifficultyUpkeep(upkeepBreakdown.total, state.difficulty);
  const mannedLabCount = getMannedResearchRooms(state.world, state.staff).length;
  return {
    cellItems,
    baseStipend,
    cleanSite,
    cleanSiteBonus,
    stipend,
    upkeepBreakdown,
    upkeep,
    net: stipend - upkeep,
    mannedLabCount,
    difficulty: getRunDifficulty(),
  };
}

function focusCameraOnTile(tx, ty) {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  state.camera.scale = Math.max(0.85, Math.min(1.4, state.camera.scale));
  state.camera.x = Math.round(vw / 2 - tx * TILE_SIZE * state.camera.scale);
  state.camera.y = Math.round(vh / 2 - ty * TILE_SIZE * state.camera.scale);
}

function dismissStaffByRole(role) {
  if (getLivingStaff().length <= 1) {
    pushTicker('站点至少需保留 1 名在编人员，无法继续缩编。', 'warn');
    return;
  }
  const candidates = getLivingStaff().filter((s) => s.kind === role);
  if (!candidates.length) {
    pushTicker('当前没有该岗位的可遣散人员。', 'info');
    return;
  }
  // Prefer idle or non-combat staff so active responders aren't dropped abruptly
  const target = candidates.find((s) => s.state === 'idle' && !s.targetBreachId && !s.targetRaiderId) || candidates[candidates.length - 1];
  releaseStaffConstructionJob(target);
  state.staff = state.staff.filter((s) => s.id !== target.id);
  if (state.selectedStaffId === target.id) state.selectedStaffId = null;
  sound.playStamp();
  pushTicker(`[编制缩减] 已遣散 ${target.name}（下班次起节省薪资 ₵${STAFF_CYCLE_SALARIES[role] || 4}）。`, 'info');
  updateHUD();
  scheduleSave();
}

function getCurrentClearance() {
  const occ = getOccupiedCells();
  const safe = occ.filter((c) => !c.anomaly.anomalyData.breached && !isCellCloakedAntimeme(c) && isContainmentCellOperational(state.world, c)).length;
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
/* Zooming out must always be able to show the whole 100×80 map, whatever the viewport is. */
function getMinCameraScale() {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const fitAll = Math.min((vw - 16) / (GRID_W * TILE_SIZE), (vh - 120) / (GRID_H * TILE_SIZE));
  return Math.max(0.1, Math.min(vw <= 520 ? 0.18 : 0.26, fitAll));
}

/* The default framing stays on the pre-placed facility; the rest of the map is reached by panning or zooming out. */
function fitCameraToSite() {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const worldPxW = SITE_FOCUS.width * TILE_SIZE;
  const worldPxH = SITE_FOCUS.height * TILE_SIZE;
  const padTop = vw <= 600 ? 132 : 56;
  const padBot = vw <= 600 ? 112 : 68;
  const availW = Math.max(200, vw - 16);
  const availH = Math.max(200, vh - padTop - padBot);
  const minS = getMinCameraScale();
  const scale = Math.max(minS, Math.min(1.05, Math.min(availW / worldPxW, availH / worldPxH)));
  state.camera.scale = scale;
  state.camera.x = Math.round((vw - worldPxW * scale) / 2 - SITE_FOCUS.x * TILE_SIZE * scale);
  state.camera.y = Math.round(padTop + (availH - worldPxH * scale) / 2 - SITE_FOCUS.y * TILE_SIZE * scale);
}

function screenToWorldTile(clientX, clientY) {
  const wx = (clientX - state.camera.x) / state.camera.scale;
  const wy = (clientY - state.camera.y) / state.camera.scale;
  return { tx: Math.floor(wx / TILE_SIZE), ty: Math.floor(wy / TILE_SIZE), fx: wx / TILE_SIZE, fy: wy / TILE_SIZE };
}

function updateZoomPillVisibility() {
  const covered = state.eventDeskOpen || $('inspectDrawer')?.classList.contains('open');
  $('mobileZoomPill')?.classList.toggle('is-covered', Boolean(covered));
}

function zoomCamera(factor, cx = window.innerWidth / 2, cy = window.innerHeight / 2) {
  const old = state.camera.scale;
  const next = Math.max(getMinCameraScale(), Math.min(1.85, old * factor));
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
  const kindLabel = { info: '通报', warn: '警报', good: '进展' };
  el.innerHTML = state.tickers
    .map((t) => `<div class="card-paper ticker-item ${t.type}" data-tk-id="${t.id}" title="点击关闭"><div class="card-head"><span class="call">T-${String(t.seq || 0).padStart(4, '0')}</span><span class="kind">${kindLabel[t.type] || '通报'}</span></div><div class="card-body">${t.text}</div></div>`)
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

let tickerSeq = 0;
function pushTicker(text, type = 'info') {
  const id = uid('tk');
  const dur = type === 'warn' ? 7600 : 5000;
  tickerSeq += 1;
  const item = { id, seq: tickerSeq, text, type, _timer: null };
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

function buildRunSnapshot() {
  const snap = {
    version: 9,
    savedAt: Date.now(),
    difficulty: state.difficulty,
    cycle: state.cycle,
    cycleElapsed: state.cycleElapsed,
    lastSettledCycle: state.lastSettledCycle,
    simulationTime: state.simulationTime,
    funds: state.funds,
    hume: state.hume,
    kclassLeft: state.kclassLeft,
    insights: state.insights,
    unlockedTechs: Array.from(state.unlockedTechs),
    warningLockedThisCycle: Array.from(state.warningLockedThisCycle),
    consecutiveDeficits: state.consecutiveDeficits,
    briefingDismissed: state.briefingDismissed,
    victoryShown: state.victoryShown,
    endlessMode: state.endlessMode,
    recruitCounter: state.recruitCounter,
    dclassCounter: state.dclassCounter,
    breachesSuppressedThisRun: state.breachesSuppressedThisRun,
    shelfStock: state.shelfStock,
    inventory: state.inventory,
    staff: state.staff.map((s) => ({ ...s, path: [] })),
    constructionJobs: state.constructionJobs,
    constructionSeq: state.constructionSeq,
    breaches: state.breaches.map((b) => ({ ...b, path: [] })),
    raiders: state.raiders.map((r) => ({ ...r, path: [] })),
    pendingAnomaly: state.pendingAnomaly,
    transfer: state.transfer ? { ...state.transfer, path: [] } : null,
    deferredAnomaly: state.deferredAnomaly,
    activeEvent: state.activeEvent,
    eventQueue: state.eventQueue,
    eventLog: state.eventLog,
    recentEventIds: state.recentEventIds,
    timedEvents: state.timedEvents,
    goiState: state.goiState,
    deployment: state.deployment,
    grants: state.grants,
    intakeCycle: state.intakeCycle,
    requestEventCycle: state.requestEventCycle,
    patrolDraft: state.patrolDraft,
    world: {
      width: state.world.width,
      height: state.world.height,
      tiles: state.world.tiles.map((row) => Array.from(row)),
      cables: state.world.cables.map((row) => Array.from(row)),
      doors: state.world.doors,
      cells: state.world.cells,
      rooms: state.world.rooms || [],
      objects: state.world.objects,
      portals: state.world.portals || [],
      lockdown: state.world.lockdown,
    },
    surface: serializeSurface(state.surface),
    convoy: state.convoy,
  };
  /* M1: every persisted mover carries an explicit floor so M3 can filter by floor. */
  snap.staff.forEach(ensureEntityFloor);
  snap.breaches.forEach(ensureEntityFloor);
  snap.raiders.forEach(ensureEntityFloor);
  if (snap.transfer) {
    ensureEntityFloor(snap.transfer);
    ensureEntityFloor(snap.transfer.anomaly);
  }
  if (snap.deferredAnomaly) {
    ensureEntityFloor(snap.deferredAnomaly.transfer);
    ensureEntityFloor(snap.deferredAnomaly.transfer?.anomaly);
  }
  return snap;
}

/* Staged loads and confirmed new runs reload the page; live autosave writes must not overwrite them. */
let suppressAutoSave = false;

function saveRunNow() {
  if (state.gameOver || suppressAutoSave) return;
  try {
    const snap = buildRunSnapshot();
    localStorage.setItem(PA_SAVE_KEY, JSON.stringify(snap));
    state.lastSavedAt = snap.savedAt;
  } catch {}
}

function scheduleSave() {
  if (state.gameOver || suppressAutoSave) return;
  if (saveDebounce) clearTimeout(saveDebounce);
  saveDebounce = setTimeout(() => { saveDebounce = null; saveRunNow(); }, 300);
}

function tryRestoreSave() {
  let raw = null;
  try {
    raw = localStorage.getItem(PA_SAVE_KEY);
    if (!raw) return false;
    const s = normalizeRunSnapshot(JSON.parse(raw), { width: GRID_W, height: GRID_H });
    const restoredDifficulty = normalizeDifficultyId(s.difficulty);
    const restored = {
      difficulty: restoredDifficulty,
      cycle: Number(s.cycle || 1),
      cycleElapsed: Number(s.cycleElapsed || 0),
      lastSettledCycle: Number(s.lastSettledCycle ?? Math.max(0, Number(s.cycle || 1) - 1)),
      simulationTime: Math.max(0, Number(s.simulationTime || 0)),
      saveAccum: 0,
      funds: Number(s.funds ?? applyDifficultyFunds(SCP_ECONOMY.initialFunds, restoredDifficulty)),
      hume: Number(s.hume ?? 0.96),
      kclassLeft: typeof s.kclassLeft === 'number' ? s.kclassLeft : null,
      insights: {
        reality: Number(s.insights?.reality || 0),
        memetic: Number(s.insights?.memetic || 0),
        antimeme: Number(s.insights?.antimeme || 0),
        entity: Number(s.insights?.entity || 0),
      },
      unlockedTechs: new Set(Array.isArray(s.unlockedTechs) ? s.unlockedTechs : []),
      warningLockedThisCycle: new Set(Array.isArray(s.warningLockedThisCycle) ? s.warningLockedThisCycle : []),
      consecutiveDeficits: Number(s.consecutiveDeficits || 0),
      briefingDismissed: 'briefingDismissed' in s ? Boolean(s.briefingDismissed) : Number(s.cycle || 1) >= 2,
      victoryShown: Boolean(s.victoryShown),
      endlessMode: Boolean(s.endlessMode),
      recruitCounter: Number(s.recruitCounter || 0),
      dclassCounter: Number(s.dclassCounter || 2),
      breachesSuppressedThisRun: Number(s.breachesSuppressedThisRun || 0),
      shelfStock: s.shelfStock || {},
      inventory: s.inventory || { amnestics: 1, mnestics: 0, egos: [], clues: [] },
      breaches: Array.isArray(s.breaches) ? s.breaches : [],
      raiders: Array.isArray(s.raiders)
        ? s.raiders.map((raider) => ({
          ...raider,
          path: [],
          repathCd: 0,
          attackCd: Math.max(0, Number(raider.attackCd || 0)),
          abilityCd: Math.max(0, Number(raider.abilityCd || 2)),
          sparkCd: 0,
          pinned: false,
        }))
        : [],
      pendingAnomaly: s.pendingAnomaly || null,
      transfer: s.transfer || null,
      deferredAnomaly: s.deferredAnomaly || null,
      activeEvent: s.activeEvent || null,
      eventQueue: Array.isArray(s.eventQueue) ? s.eventQueue : [],
      eventLog: Array.isArray(s.eventLog) ? s.eventLog : [],
      recentEventIds: Array.isArray(s.recentEventIds) ? s.recentEventIds : [],
      timedEvents: Array.isArray(s.timedEvents) ? s.timedEvents : [],
      goiState: normalizeGoiState(s.goiState),
      deployment: normalizeDeployment(s.deployment),
      grants: normalizeGrantsState(s.grants),
      intakeCycle: Number(s.intakeCycle || 0),
      requestEventCycle: Number(s.requestEventCycle || 0),
      patrolDraft: Array.isArray(s.patrolDraft) ? s.patrolDraft : [],
      convoy: {
        nextCycle: Math.max(1, Number(s.convoy?.nextCycle || 3)),
        delivered: Math.max(0, Number(s.convoy?.delivered || 0)),
        ambushed: Math.max(0, Number(s.convoy?.ambushed || 0)),
      },
    };
    const world = {
      width: GRID_W,
      height: GRID_H,
      tiles: s.world.tiles.map((row) => Uint8Array.from(row)),
      cables: s.world.cables.map((row) => Uint8Array.from(row)),
      powered: Array.from({ length: GRID_H }, () => new Uint8Array(GRID_W)),
      doors: s.world.doors,
      cells: s.world.cells,
      rooms: Array.isArray(s.world.rooms) && s.world.rooms.length > 0
        ? s.world.rooms
        : [
          { id: 'PWR-01', type: 'power', x1: 6, y1: 3, x2: 17, y2: 7 },
          { id: 'SEC-01', type: 'security', x1: 19, y1: 3, x2: 36, y2: 7 },
          { id: 'MED-01', type: 'medical', x1: 38, y1: 3, x2: 49, y2: 7 },
        ],
      objects: s.world.objects,
      portals: Array.isArray(s.world.portals) ? s.world.portals : getPortalsForFloor(FLOOR_B1),
      powerSummary: null,
      lockdown: Boolean(s.world.lockdown),
    };
    const surface = s.surface ? deserializeSurface(s.surface) : createInitialSurfaceWorld();
    recomputePowerGrid(world);
    const staff = s.staff.map((member) => ensureStaffVitals(member));
    const constructionJobs = (Array.isArray(s.constructionJobs) ? s.constructionJobs : [])
      .filter((job) => job && getConstructionSpec(job.tool) && inBounds(Number(job.tx), Number(job.ty)))
      .map((job, index) => ({
        ...job,
        seq: Number(job.seq || index + 1),
        tx: Number(job.tx),
        ty: Number(job.ty),
        label: getConstructionSpec(job.tool).label,
        cost: Number(job.cost || 0),
        duration: Number(job.duration || getConstructionSpec(job.tool).duration),
        elapsed: Math.max(0, Number(job.elapsed || 0)),
        status: 'queued',
        assignedStaffId: null,
        retryAt: 0,
      }));
    const constructionSeq = Math.max(0, Number(s.constructionSeq || 0), ...constructionJobs.map((job) => job.seq));
    staff.forEach((st) => {
      st.path = [];
      if (!('targetRaiderId' in st)) st.targetRaiderId = null;
      if (st.targetJobId) {
        st.targetJobId = null;
        if (st.state === 'moving' || st.state === 'building') st.state = 'idle';
      }
      if (st.state !== 'moving' || st.targetBreachId || st.targetRaiderId) return;
      let path = null;
      if (st.targetBedId) {
        const bed = world.objects.find((object) => object.id === st.targetBedId && object.type === 'bed' && !object.damaged);
        if (bed) path = findFloorPath(st, bed.tx, bed.ty, { actorKind: 'staff' });
      } else if (st.targetCellId) {
        const cell = world.cells.find((candidate) => candidate.id === st.targetCellId && candidate.anomaly);
        if (cell) {
          const center = cellCenter(cell);
          path = findFloorPath(st, Math.floor(center.x), Math.floor(center.y), { actorKind: 'staff' });
        }
      }
      if (path) st.path = path;
      else {
        st.state = 'idle';
        st.patrolMoving = false;
        if (st.targetBedId || st.targetCellId) {
          st.targetBedId = null;
          st.targetCellId = null;
        }
      }
    });
    Object.assign(state, restored, {
      world,
      surface,
      staff,
      constructionJobs,
      constructionSeq,
      lastSavedAt: Number(s.savedAt || Date.now()),
    });
    return true;
  } catch (error) {
    try {
      if (raw) {
        const backupKey = PA_SAVE_KEY + '_corrupt_backup';
        if (!localStorage.getItem(backupKey)) localStorage.setItem(backupKey, raw);
      }
    } catch {}
    console.warn('[存档恢复] 已拒绝损坏或不兼容快照：', error.message);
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
    pushTicker(`[隐秘发现 ${state.meta.discoveredRecipes.length}/${getTotalRecipeCount('pa')}] 触发未记载实验：${label}`, 'good');
  }
}

/* M2: floor switch — the status strip shows the active floor, the corner button and F toggle it. */
function setTipText(el, text) {
  if (!el) return;
  if (el.dataset.tipText !== undefined) { el.dataset.tipText = text; return; }
  if (el.title !== text) el.title = text;
}

function getFloorMeta(floorId) {
  return floorId === FLOOR_G0 ? { code: 'G0', name: '地表' } : { code: 'B1', name: '地下' };
}

function updateFloorHUD() {
  const meta = getFloorMeta(state.viewFloor);
  const strip = $('floorIndicator');
  const codeEl = strip?.querySelector('b');
  if (codeEl) codeEl.textContent = meta.code;
  const nameEl = strip?.querySelector('.hud-floor-name');
  if (nameEl) nameEl.textContent = meta.name;
  if (strip) {
    setTipText(strip, `当前楼层：${meta.code} ${meta.name}（按 F 或点击左上角楼层按钮切换）`);
    strip.setAttribute('aria-label', `当前楼层 ${meta.code} ${meta.name}`);
  }
  const btn = $('btnFloorToggle');
  if (btn) {
    const code = btn.querySelector('b');
    if (code) code.textContent = meta.code;
    btn.classList.toggle('active', state.viewFloor === FLOOR_G0);
    btn.setAttribute('aria-pressed', String(state.viewFloor === FLOOR_G0));
    setTipText(btn, `切换楼层（当前 ${meta.code} ${meta.name}）· 快捷键 F`);
  }
}

function setViewFloor(floorId) {
  const next = floorId === FLOOR_G0 ? FLOOR_G0 : FLOOR_B1;
  if (state.viewFloor === next) return;
  state.viewFloor = next;
  state.hoverTile = null;
  updateFloorHUD();
}

function toggleViewFloor() {
  setViewFloor(nextFloorId(state.viewFloor));
  sound.playClick();
}

/* M3: floor-aware routing. Same-floor routes keep the cheap single-floor A*; a goal on the other
   floor routes through the shaft portals. */
function getFloorWorld(floorId) {
  return floorId === FLOOR_G0 ? state.surface : state.world;
}

function getPortalContext(startFloor, goalFloor) {
  return {
    floors: { [FLOOR_B1]: state.world, [FLOOR_G0]: state.surface },
    startFloor,
    goalFloor,
    portals: [...(state.world.portals || []), ...(state.surface.portals || [])],
  };
}

function findFloorPath(from, tx, ty, { goalFloor = FLOOR_B1, ...options } = {}) {
  const startFloor = isFloorId(from.floor) ? from.floor : FLOOR_B1;
  const world = getFloorWorld(startFloor);
  if (startFloor === goalFloor) return findPath(world, from.x, from.y, tx, ty, options);
  return findPath(world, from.x, from.y, tx, ty, { ...options, portalContext: getPortalContext(startFloor, goalFloor) });
}

function onSameFloor(a, b) {
  return (isFloorId(a?.floor) ? a.floor : DEFAULT_FLOOR) === (isFloorId(b?.floor) ? b.floor : DEFAULT_FLOOR);
}

/* M9: D-class handling — inmates live in the pre-placed cell block and only leave under escort. */
function getDclassCell(st) {
  return DCLASS_CELLS[st.cellIndex] || null;
}

function releaseEscortDuty(guard) {
  const inmate = state.staff.find((s) => s.id === guard.escortTargetId);
  guard.escortTargetId = null;
  if (inmate?.escortedBy) inmate.escortedBy = inmate.escortedBy.filter((id) => id !== guard.id);
}

function releaseEscorts(st) {
  state.staff.forEach((guard) => {
    if (guard.escortTargetId !== st.id) return;
    guard.escortTargetId = null;
    if (guard.state === 'moving' || guard.state === 'escorting') {
      guard.state = 'idle';
      guard.path = [];
    }
  });
  st.escortedBy = null;
}

/* Auto-assign guards for a D-class task; refuses and warns when the site cannot spare enough. */
function assignEscorts(st, task) {
  const need = escortNeedFor(task);
  const guards = pickEscorts(state.staff, need, st);
  if (guards.length < need) {
    pushTicker(`[D 级监管] ${st.name} 的任务需要 ${need} 名押解员，当前只有 ${guards.length} 名可用，任务已拒绝。`, 'warn');
    return false;
  }
  guards.forEach((guard) => {
    releaseEscortDuty(guard);
    guard.escortTargetId = st.id;
    guard.state = 'escorting';
    guard.path = [];
    releaseStaffConstructionJob(guard);
    guard.targetCellId = null;
    guard.targetBreachId = null;
    guard.targetRaiderId = null;
    guard.targetBedId = null;
  });
  st.escortedBy = guards.map((guard) => guard.id);
  return true;
}

/* Walk an inmate back to their cell; the escorts follow on their own escort logic. */
function sendDclassToCell(st, reason = '') {
  const cell = getDclassCell(st);
  releaseStaffConstructionJob(st);
  st.targetCellId = null;
  st.targetBreachId = null;
  st.targetRaiderId = null;
  st.targetBedId = null;
  st.targetRoomId = null;
  st.targetStationId = null;
  st.patrol = null;
  st.patrolMoving = false;
  const path = cell ? findFloorPath(st, cell.tx, cell.ty, { goalFloor: FLOOR_B1, actorKind: 'staff' }) : null;
  if (!path) {
    st.state = 'confined';
    st.path = [];
    st.returning = false;
    if (reason) pushTicker(`[D 级监管] ${st.name} 无法返回监舍（路线受阻），已就地看押。`, 'warn');
    return false;
  }
  st.path = path;
  st.state = 'moving';
  st.returning = true;
  return true;
}

/* A D-class with nothing left to do is walked back to the cell; everyone else just goes idle. */
function finishStaffTask(st) {
  if (!isDclass(st)) {
    st.state = 'idle';
    st.path = [];
    return;
  }
  releaseEscorts(st);
  sendDclassToCell(st);
}

/* Escorts shadow their inmate: they re-path whenever the inmate reaches a new tile or floor. */
function stepEscort(guard) {
  const inmate = state.staff.find((s) => s.id === guard.escortTargetId);
  if (!inmate || !isActiveStaff(inmate) || !Array.isArray(inmate.escortedBy) || !inmate.escortedBy.includes(guard.id)) {
    guard.escortTargetId = null;
    if (guard.state === 'escorting' || guard.state === 'moving') {
      guard.state = 'idle';
      guard.path = [];
    }
    return;
  }
  const sameFloor = onSameFloor(guard, inmate);
  if (sameFloor && Math.hypot(inmate.x - guard.x, inmate.y - guard.y) <= 1.6) {
    guard.path = [];
    guard.state = 'escorting';
    return;
  }
  const goalTx = Math.floor(inmate.x);
  const goalTy = Math.floor(inmate.y);
  const end = guard.path && guard.path.length ? guard.path[guard.path.length - 1] : null;
  if (!sameFloor || !end || end.tx !== goalTx || end.ty !== goalTy) {
    guard.path = findFloorPath(guard, goalTx, goalTy, {
      goalFloor: isFloorId(inmate.floor) ? inmate.floor : FLOOR_B1,
      actorKind: 'staff',
    }) || [];
  }
  guard.state = guard.path.length ? 'moving' : 'escorting';
}

/* M5: evacuation — every active staff member heads for the surface evacuation point. */
let evacArmedUntil = 0;
function updateEvacButton() {
  const btn = $('btnEvacuate');
  if (!btn) return;
  const armed = performance.now() < evacArmedUntil;
  btn.classList.toggle('is-armed', armed);
  btn.textContent = armed ? '确认撤离' : '撤离';
}

function orderEvacuation() {
  if (state.gameOver) return;
  const target = featureCenterTile(findSurfaceFeature(state.surface, 'evac'));
  if (!target) {
    pushTicker('撤离点不可用。', 'warn');
    return;
  }
  let ordered = 0;
  getLivingStaff().forEach((st) => {
    const path = findFloorPath(st, target.tx, target.ty, { goalFloor: FLOOR_G0, actorKind: 'staff' });
    if (!path) return;
    releaseStaffConstructionJob(st);
    st.path = path;
    st.state = 'moving';
    st.evacuating = true;
    st.targetCellId = null;
    st.targetBreachId = null;
    st.targetRaiderId = null;
    st.targetBedId = null;
    st.targetRoomId = null;
    st.targetStationId = null;
    st.patrol = null;
    st.patrolMoving = false;
    ordered += 1;
  });
  pushTicker(ordered > 0 ? `[撤离令] ${ordered} 名在编人员正经主竖井撤往地表撤离点。` : '无人可撤离或撤离路线不可达。', ordered > 0 ? 'warn' : 'info');
  updateHUD();
}

function checkEvacuationEnd() {
  if (state.gameOver) return;
  const evacuated = state.staff.filter((s) => s.state === 'evacuated').length;
  if (evacuated > 0 && getLivingStaff().length === 0) triggerGameOver('evacuated');
}

function orderStaffThroughShaft(st, portal) {
  const path = findFloorPath(st, portal.toTx, portal.toTy, { goalFloor: portal.toFloor, actorKind: 'staff' });
  if (!path) {
    pushTicker(`${st.name} 无法经竖井抵达另一层（检查沿途门禁）。`, 'warn');
    return false;
  }
  releaseStaffConstructionJob(st);
  st.path = path;
  st.state = 'moving';
  st.targetCellId = null;
  st.targetBreachId = null;
  st.targetRaiderId = null;
  st.targetBedId = null;
  st.patrol = null;
  st.patrolMoving = false;
  sound.playClick();
  pushTicker(`[跨层调度] ${st.name} 正经主竖井前往 ${portal.toFloor === FLOOR_G0 ? 'G0 地表' : 'B1 地下'}。`, 'info');
  return true;
}

/* M3: the surface has no build tools yet, so a click there only selects, dispatches or orders a move. */
function handleSurfaceClick(tx, ty) {
  const fx = tx + 0.5;
  const fy = ty + 0.5;
  const hitRaider = state.raiders.find((r) => isOnFloor(r, FLOOR_G0) && Math.hypot(r.x - fx, r.y - fy) < 1.25);
  if (hitRaider) {
    dispatchCombatToRaider(hitRaider.id, state.selectedStaffId);
    state.selectedStaffId = null;
    return;
  }
  const hitBreach = state.breaches.find((b) => {
    const anom = findAnomalyById(b.anomalyId);
    return isOnFloor(b, FLOOR_G0) && anom && Math.hypot(anom.x - fx, anom.y - fy) < 1.3;
  });
  if (hitBreach) {
    dispatchCombatToBreach(hitBreach.id, state.selectedStaffId);
    state.selectedStaffId = null;
    return;
  }
  const hitStaff = getLivingStaff().find((s) => isOnFloor(s, FLOOR_G0) && Math.hypot(s.x - fx, s.y - fy) < 0.9);
  if (hitStaff) {
    state.selectedStaffId = hitStaff.id;
    state.selectedCellId = null;
    closeInspectorDrawer();
    sound.playClick();
    renderStaffCardPopover();
    return;
  }
  const st = state.staff.find((s) => s.id === state.selectedStaffId && s.state !== 'dead');
  if (!st) return;
  const portal = (state.surface.portals || []).find((p) => p.tx === tx && p.ty === ty);
  if (portal) {
    orderStaffThroughShaft(st, portal);
    state.selectedStaffId = null;
    return;
  }
  const path = findFloorPath(st, tx, ty, { goalFloor: FLOOR_G0, actorKind: 'staff' });
  if (!path) {
    pushTicker(`${st.name} 无法到达该位置（需经主竖井往返）。`, 'warn');
    return;
  }
  releaseStaffConstructionJob(st);
  st.path = path;
  st.state = 'moving';
  st.targetCellId = null;
  st.targetBreachId = null;
  st.targetRaiderId = null;
  st.targetBedId = null;
  st.patrol = null;
  st.patrolMoving = false;
  sound.playClick();
  state.selectedStaffId = null;
}

function updateHUD() {
  updateEvacButton();
  if ($('fundsVal')) $('fundsVal').textContent = `₵${state.funds}`;
  const { stipend, upkeep } = computeExpectedNet();
  if ($('netInVal')) $('netInVal').textContent = `+${stipend}`;
  if ($('netOutVal')) $('netOutVal').textContent = `-${upkeep}`;
  if ($('insightSummary')) {
    const i = state.insights;
    $('insightSummary').textContent = `${i.reality}·${i.memetic}·${i.antimeme}·${i.entity}`;
  }
  if ($('techCountBadge')) $('techCountBadge').textContent = String(state.unlockedTechs.size);
  if ($('btnOpenTech')) $('btnOpenTech').title = `科技树 ${state.unlockedTechs.size}/${TECH_NODES.length}`;
  if ($('codexCount')) $('codexCount').textContent = String(state.meta.discoveredAnomalies.length);
  if ($('btnOpenCodex')) $('btnOpenCodex').title = `档案馆 ${state.meta.discoveredAnomalies.length}/${ALL_ANOMALIES.length}`;
  if ($('cycleNum')) $('cycleNum').textContent = String(state.cycle).padStart(2, '0');

  const pwr = state.world.powerSummary || { totalLoad: 0, totalCapacity: 0, overloaded: false };
  const pwrEl = $('powerLoadVal');
  if (pwrEl) {
    const nearLimit = !pwr.overloaded && pwr.totalCapacity > 0 && pwr.totalLoad / pwr.totalCapacity >= 0.85;
    pwrEl.textContent = pwr.overloaded ? `${pwr.totalLoad}/${pwr.totalCapacity} 过载` : `${pwr.totalLoad}/${pwr.totalCapacity}`;
    pwrEl.classList.toggle('bad', pwr.overloaded);
    pwrEl.classList.toggle('warn', nearLimit);
    pwrEl.classList.toggle('ok', !pwr.overloaded && !nearLimit);
  }
  const danger = computeSiteDangerLevel({
    world: state.world,
    breaches: state.breaches,
    raiders: state.raiders,
    timedEvents: state.timedEvents,
    powerSummary: pwr,
    securityManned: isSecurityManned(state.world, state.staff),
  });
  const dangerEl = $('dangerVal');
  if (dangerEl) {
    dangerEl.textContent = danger.label;
    dangerEl.classList.toggle('bad', danger.level === 'critical' || danger.level === 'high');
    dangerEl.classList.toggle('warn', danger.level === 'guarded');
    dangerEl.parentElement?.setAttribute('title', danger.reasons.length ? `风险来源：${danger.reasons.join('、')}` : '全站运行平稳');
  }
  const segs = $('dangerSegs');
  if (segs) {
    const lit = Math.max(1, Math.min(12, Math.round(danger.score / 100 * 12)));
    const hot = danger.level === 'critical' || danger.level === 'high';
    [...segs.children].forEach((seg, index) => { seg.className = index < lit ? (hot ? 'on' : 'w') : ''; });
  }

  const clearance = getCurrentClearance();
  if ($('clearanceVal')) $('clearanceVal').textContent = String(clearance);
  if ($('btnOpenObjectives')) $('btnOpenObjectives').title = `目标 · O5 评级 Lv.${clearance}`;
  $('btnOpenObjectives')?.classList.toggle('is-deficit', state.consecutiveDeficits > 0);
  $('btnOpenObjectives')?.classList.toggle('is-open', state.objectivesOpen);
  $('btnOpenLedger')?.classList.toggle('is-open', state.ledgerOpen);

  const anyReady = TECH_NODES.some((n) => canUnlockTech(n.id, { funds: state.funds, insights: state.insights, unlockedTechs: state.unlockedTechs, clearance }).ok);
  $('btnOpenTech')?.classList.toggle('gold', anyReady);

  $('btnUtilities')?.classList.toggle('is-on', state.utilitiesView);
  $('btnSurveillance')?.classList.toggle('is-on', state.surveillanceView);
  $('btnDeployment')?.classList.toggle('is-on', state.deploymentView);
  const ldBtn = $('btnLockdown');
  if (ldBtn) {
    ldBtn.classList.toggle('is-active', state.world.lockdown);
    ldBtn.innerHTML = '<span class="bp-ico">' + sigil(state.world.lockdown ? 'unlock' : 'lock') + '</span><span class="bp-label">' + (state.world.lockdown ? '解除封锁' : '紧急封锁') + '</span>';
  }

  updateCycleBarDOM();
  updateHumeHUD();
  renderContextPill();
  renderSubbar();
  renderEventDesk();
  renderLedgerPopover();
  renderObjectivesPopover();
  renderBriefingBanner();
  renderStaffCardPopover();
}

function renderLedgerPopover() {
  const el = $('ledgerPopover');
  if (!el) return;
  el.hidden = !state.ledgerOpen;
  if (!state.ledgerOpen) return;
  const info = computeExpectedNet();
  const ub = info.upkeepBreakdown;
  const roleLabels = { agent: '站点特工', engineer: '工程师', mtf: 'MTF 九尾狐', dclass: 'D 级人员' };
  const cellRows = info.cellItems.length
    ? info.cellItems.map(({ cell, breakdown }) => {
      const ad = cell.anomaly.anomalyData;
      const note = breakdown.inactiveReason
        ? (breakdown.inactiveReason === 'breached' ? '突破停发' : breakdown.inactiveReason === 'cloaked' ? '隐身遗忘' : '门禁/通道失效')
        : `解密×${breakdown.decryptMult.toFixed(2)} · 稳度×${breakdown.stabilityMult.toFixed(2)}`;
      return `<div class="ledger-row"><span>${cell.id} · ${ad.name} <small>(${note})</small></span><strong style="color:${breakdown.total > 0 ? '#215b46' : 'var(--stamp-red)'};">+₵${breakdown.total}</strong></div>`;
    }).join('')
    : '<div class="ledger-row"><span>暂无在押收容室</span><strong>+₵0</strong></div>';
  const staffRows = Object.entries(ub.staffByRole)
    .filter(([, v]) => v.count > 0)
    .map(([role, v]) => {
      const canCut = getLivingStaff().length > 1;
      return `<div class="ledger-row"><span>${roleLabels[role] || role} ×${v.count} <small>(₵${STAFF_CYCLE_SALARIES[role]}/人)</small></span><span style="display:inline-flex;align-items:center;gap:6px;"><strong style="color:var(--stamp-red);">-₵${v.cost}</strong><button class="ledger-dismiss-btn" type="button" data-dismiss-role="${role}" ${canCut ? '' : 'disabled'}>缩编-1</button></span></div>`;
    }).join('');

  el.innerHTML = `
    <div class="popover-head">
      <div><div class="popover-kicker">SITE-09 LEDGER // 实时财务账本</div><h3>班次核拨与运营成本明细</h3></div>
      <button class="popover-close" id="btnCloseLedger" type="button" aria-label="关闭账本">×</button>
    </div>
    <div class="ledger-section">
      <div class="ledger-section-title"><span>收容实绩核拨（随解密与稳度提升）</span><strong>+₵${info.stipend}</strong></div>
      ${cellRows}
      <div class="ledger-row"><span>全站零事故合规奖（+15%）<small>${info.cleanSite ? '已达标' : '有突破/入侵/过载或无在押'}</small></span><strong style="color:${info.cleanSiteBonus > 0 ? '#215b46' : 'var(--muted)'};">+₵${info.cleanSiteBonus}</strong></div>
      <div class="ledger-row"><span>研究分析室实时简报 <small>(坐岗 ${info.mannedLabCount} 间 · 每18s入账+₵25)</small></span><strong style="color:#2b5db2;">${info.mannedLabCount > 0 ? '活跃产出' : '未坐岗'}</strong></div>
    </div>
    <div class="ledger-section">
      <div class="ledger-section-title"><span>站点实体维护支出（无时间税）</span><strong>-₵${info.upkeep}</strong></div>
      ${staffRows || '<div class="ledger-row"><span>无在编人员</span><strong>₵0</strong></div>'}
      <div class="ledger-row"><span>基础站务 (${ub.baseOverhead}) + 收容耗材 (${ub.cellSupplies})</span><strong>-₵${ub.baseOverhead + ub.cellSupplies}</strong></div>
      <div class="ledger-row"><span>电网运行电费 <small>(负荷 ${ub.powerLoad} × 0.08 + 发电机燃料 ${ub.generatorFuel})</small></span><strong>-₵${ub.powerMaintenance + ub.generatorFuel}</strong></div>
      ${ub.discountSaved > 0 ? `<div class="ledger-row"><span>F2 深度休养舱减免（-15%）</span><strong style="color:#215b46;">省 ₵${ub.discountSaved}</strong></div>` : ''}
    </div>
    <div class="ledger-summary-bar">
      <span>预计班次净结余（当前赤字 ${state.consecutiveDeficits}/${MAX_CONSECUTIVE_DEFICITS}）</span>
      <strong style="color:${info.net >= 0 ? '#215b46' : 'var(--stamp-red)'};">${info.net >= 0 ? `+₵${info.net}` : `-₵${Math.abs(info.net)}`}</strong>
    </div>
  `;
}

function renderObjectivesPopover() {
  const el = $('objectivesPopover');
  if (!el) return;
  el.hidden = !state.objectivesOpen;
  if (!state.objectivesOpen) return;
  const preset = getRunDifficulty();
  const clearance = getCurrentClearance();
  const occ = getOccupiedCells();
  const decCount = occ.reduce((sum, c) => sum + (c.anomaly.anomalyData.rules?.filter((r) => r.revealed).length || 0), 0);
  const t2Done = ['R2', 'M2', 'C2', 'F2'].filter((id) => state.unlockedTechs.has(id));
  const insightTotal = state.insights.reality + state.insights.memetic + state.insights.antimeme + state.insights.entity;
  const z0Done = state.unlockedTechs.has('Z0');
  const labOperational = (state.world.rooms || []).some((r) => r.type === 'research' && evaluateRoomStatus(state.world, r, state.staff).operational);
  const stages = [
    { label: '1. 派特工巡检 B1-01 解密黑条（获洞察 + 拨款）', done: decCount >= 1 },
    { label: '2. 点亮任意 T1 科技节点并扩建第 2 间收容室', done: state.unlockedTechs.size >= 1 && occ.length >= 2 },
    { label: '3. 建成通电【研究分析室】并部署坐岗产出洞察与预算', done: labOperational },
    { label: '4. 提升 O5 评级至 Lv.5 并完成四线 T2 科技（R2/M2/C2/F2）', done: clearance >= 5 && t2Done.length === 4 },
    { label: '5. 启动终极协议【Z0 零号归档】达成主线通关', done: z0Done },
  ];

  el.innerHTML = `
    <div class="popover-head">
      <div><div class="popover-kicker">SITE-09 DIRECTIVES // 通关目标与结案底线</div><h3>主管任务追踪 · O5 评级 Lv.${clearance}/5</h3></div>
      <button class="popover-close" id="btnCloseObjectives" type="button" aria-label="关闭目标">×</button>
    </div>
    <div class="ledger-section">
      <div class="ledger-section-title"><span>主线推进里程碑（通关条件：研发 Z0）</span><strong>${z0Done ? '已通关' : `${t2Done.length}/4 线T2`}</strong></div>
      ${stages.map((s) => `<div class="obj-check-row ${s.done ? 'is-done' : ''}"><span>${s.label}</span><strong>${s.done ? '已完成' : '待达成'}</strong></div>`).join('')}
      <div class="obj-check-row"><span>Z0 资源准备：总洞察 ${insightTotal}/8 · 预算 ₵${state.funds}/480</span><strong>${clearance >= 5 ? '评级已达标' : `差 ${5 - clearance} 级`}</strong></div>
    </div>
    <div class="ledger-section">
      <div class="ledger-section-title"><span>当前主管难度（开启新局时选择）</span><strong>${preset.label} · ${preset.kicker}</strong></div>
      <div class="obj-check-row"><span>${preset.summary}</span><strong>${describeDifficultyModifiers(preset)}</strong></div>
    </div>
  `;
}

function renderBriefingBanner() {
  const el = $('briefingBanner');
  if (!el) return;
  const shouldShow = !state.briefingDismissed && !state.gameOver && state.cycle <= 1;
  el.hidden = !shouldShow;
  if (!shouldShow) return;
  el.innerHTML = `
    <div class="card-head"><span class="call">SITE-09 / 履新简报</span><span class="kind">BRIEFING</span></div>
    <div class="card-body">
    <h4>欢迎接管 SITE-09，你的核心目标是建立收容并启动【Z0 零号归档】</h4>
    <ul>
      <li><strong>如何盈利</strong>：保持满稳度（+20%）与巡检解密（最高+45%），或建【研究分析室】派特工坐岗实时创收。</li>
      <li><strong>如何获胜</strong>：提升 O5 评级至 Lv.5，点亮四线 T2 科技后启动科技树终极节点 <strong>Z0</strong>（非图鉴 10/10）。</li>
      <li><strong>开局 3 步</strong>：① 点击 B1-01 派特工巡检解密 → ② 打开【调度台】签收 1 份 O5 拨款合同 → ③ 扩建收容室/研究室。</li>
    </ul>
    <div class="card-actions">
      <button class="btn btn-primary" id="btnDismissBriefing" type="button">明白，开始值守</button>
    </div>
    </div>
  `;
}

function sendStaffToRest(st) {
  if (!isActiveStaff(st)) return false;
  if (isDclass(st)) {
    pushTicker('D 级人员的休整在监舍内进行，不能送往心理休养室。', 'info');
    return false;
  }
  const bed = state.world.objects.find((o) => o.type === 'bed' && !o.damaged);
  if (!bed) {
    pushTicker('暂无可用心理休养床，无法安排撤退休养！', 'warn');
    return false;
  }
  const path = findFloorPath(st, bed.tx, bed.ty, { actorKind: 'staff' });
  if (!path) {
    pushTicker(`${st.name} 前往休养室的通道受阻，请检查沿途门禁！`, 'warn');
    return false;
  }
  releaseStaffConstructionJob(st);
  st.targetBreachId = null;
  st.targetRaiderId = null;
  st.targetCellId = null;
  st.targetRoomId = null;
  st.targetStationId = null;
  st.patrol = null;
  st.patrolMoving = false;
  st.path = path;
  st.state = 'moving';
  st.targetBedId = bed.id;
  return true;
}

function retreatLowVitalsCombatStaff() {
  const lowCombat = getLivingStaff().filter((s) =>
    (s.targetBreachId || s.targetRaiderId)
    && ((s.hp ?? s.maxHp ?? 100) <= (s.maxHp || 100) * 0.4 || s.san <= (s.maxSan || 100) * 0.4));
  if (!lowCombat.length) {
    pushTicker('当前没有低于 40% 状态的参战人员需要撤回。', 'info');
    return;
  }
  let moved = 0;
  lowCombat.forEach((s) => { if (sendStaffToRest(s)) moved += 1; });
  if (moved > 0) {
    sound.playClick();
    pushTicker(`[伤员撤回] 已命令 ${moved} 名低状态战斗人员撤往心理休养室！`, 'info');
    updateHUD();
    scheduleSave();
  }
}

function tempUnlockBlockingDoorsAndDispatch() {
  const info = state.combatBlockInfo;
  if (!info || !info.doorIds?.length) return;
  let unlocked = 0;
  state.world.doors.forEach((d) => {
    if (info.doorIds.includes(d.id) && !d.broken) {
      d.tempUnlockLeft = 10;
      unlocked += 1;
    }
  });
  state.combatBlockInfo = null;
  if (unlocked > 0) {
    sound.playUnlock();
    pushTicker(`[临时放行 10s] 已临时解锁 ${unlocked} 道阻挡门放行增援，10 秒后自动复锁！`, 'good');
  }
  if (info.targetKind === 'raider') dispatchCombatToRaider(info.targetId);
  else if (info.targetKind === 'breach') dispatchCombatToBreach(info.targetId);
  updateHUD();
  scheduleSave();
}

function triggerAirlockShockPulse() {
  if (state.raiders.length === 0) return;
  if (state.airlockPulseCd > 0) {
    pushTicker(`气闸高压阻绝充能中（剩余 ${Math.ceil(state.airlockPulseCd)} 秒）。`, 'info');
    return;
  }
  if (state.funds < 35) {
    pushTicker('预算不足：启动气闸高压阻绝放电需要 ₵35。', 'warn');
    return;
  }
  state.funds -= 35;
  state.airlockPulseCd = 20;
  sound.playStamp();
  const activeAirlocks = new Set(state.raiders.map((r) => r.airlockId || 'south'));
  activeAirlocks.forEach((aid) => {
    const airlock = getRaidAirlock(aid);
    pushFx({ type: 'shockwave', x: airlock.marker.x, y: airlock.marker.y, color: '#68e8f5', maxRadius: 150, duration: 640 });
  });
  const survivors = [];
  const defeated = [];
  state.raiders.forEach((r) => {
    r.hp = Math.max(0, r.hp - 35);
    r.stunLeft = 2.5;
    pushFx({ type: 'sparks', x: r.x, y: r.y, duration: 520 });
    if (r.hp <= 0) defeated.push(r);
    else survivors.push(r);
  });
  defeated.forEach((r) => completeRaiderDefeat(r));
  pushTicker(`[气闸阻绝放电 -₵35] 命中入侵小队（-35 HP 并瘫痪 2.5 秒）！`, 'good');
  updateHUD();
  scheduleSave();
}

function renderStaffCardPopover() {
  const el = $('staffCardPopover');
  if (!el) return;
  const st = state.selectedStaffId ? state.staff.find((s) => s.id === state.selectedStaffId && s.state !== 'dead') : null;
  if (!st) {
    el.hidden = true;
    return;
  }
  const vital = ensureStaffVitals(st);
  const morale = computeStaffMorale(vital);
  const hpPct = Math.max(0, Math.min(100, Math.round((vital.hp / vital.maxHp) * 100)));
  const sanPct = Math.max(0, Math.min(100, Math.round((vital.san / vital.maxSan) * 100)));
  const stateMap = {
    idle: '待命',
    moving: '移动中',
    fieldwork: '收容巡检',
    building: '施工中',
    resting: '休养恢复',
    manning: '安保坐岗',
    researching: '研究坐岗',
    confined: '监舍关押',
    escorting: '押解执勤',
  };
  const orderText = st.targetRaiderId ? '交火迎击突袭' : st.targetBreachId ? '镇压收容突破' : (stateMap[st.state] || st.state);
  const roleLabel = st.kind === 'mtf' ? 'MTF 特遣' : st.kind === 'engineer' ? '站点工程师' : st.kind === 'agent' ? '外勤特工' : 'D 级人员';
  const hasAmn = (state.inventory.amnestics || 0) > 0;
  const canAmn = hasAmn || (state.unlockedTechs.has('M2') && state.funds >= 55);
  const canDismiss = getLivingStaff().length > 1;

  el.hidden = false;
  el.innerHTML = `
    <div class="popover-head" style="padding-bottom:4px;">
      <div>
        <div class="popover-kicker">${roleLabel} · ${orderText}</div>
        <h3 style="font-size:12.5px;">${st.name}</h3>
      </div>
      <span class="staff-morale-pill is-${morale.level}">士气：${morale.label}</span>
      <button class="popover-close" id="btnCloseStaffCard" type="button" aria-label="关闭人员卡">×</button>
    </div>
    <div class="staff-vital-row">
      <span>HP</span>
      <div class="staff-vital-track"><div class="staff-vital-fill" style="width:${hpPct}%;background:${hpPct < 35 ? '#d93c37' : '#3a9464'};"></div></div>
      <strong>${Math.ceil(vital.hp)}/${vital.maxHp}</strong>
    </div>
    <div class="staff-vital-row">
      <span>SAN</span>
      <div class="staff-vital-track"><div class="staff-vital-fill" style="width:${sanPct}%;background:${sanPct < 35 ? '#d93c37' : '#2f6db8'};"></div></div>
      <strong>${Math.ceil(vital.san)}/${vital.maxSan}</strong>
    </div>
    <div style="font-size:10px;color:var(--muted);display:flex;justify-content:space-between;">
      <span>武装：${st.equippedEgo ? st.equippedEgo.name : '标准制式'}</span>
      <span>战力系数：×${morale.dpsMult.toFixed(2)}</span>
    </div>
    <div style="display:flex;gap:5px;flex-wrap:wrap;">
      <button class="btn" id="btnStaffRest" type="button" ${isDclass(st) ? 'disabled' : ''}>撤退休养</button>
      <button class="btn" id="btnStaffAmnestics" type="button" ${canAmn ? '' : 'disabled'}>记忆回满${hasAmn ? '(库存)' : ' ₵55'}</button>
      <button class="btn btn-danger" id="btnStaffDismiss" type="button" ${canDismiss ? '' : 'disabled'}>遣散</button>
    </div>
  `;
}

function updateCycleBarDOM() {
  const pct = Math.min(1, state.cycleElapsed / state.cycleDuration);
  if ($('cycleBarFill')) $('cycleBarFill').style.width = `${(pct * 100).toFixed(1)}%`;
  if ($('cycleSecLeft')) $('cycleSecLeft').textContent = `${Math.max(0, state.cycleDuration - state.cycleElapsed).toFixed(0)}s`;
}

function updateHumeHUD() {
  if ($('humeVal')) $('humeVal').textContent = `${state.hume.toFixed(2)} Hm`;
  // #42: no CK wipe countdown — low hume only warns, it never ends the run.
  if (state.hume <= 0.25 && state.kclassLeft === null) {
    state.kclassLeft = null;
    if (!state._humeWarned) {
      state._humeWarned = true;
      pushTicker('[休谟预警] 休谟低于 0.25，收容不稳加剧。', 'warn');
    }
  } else if (state.hume > 0.28 && state._humeWarned) {
    state._humeWarned = false;
  }
  $('kclassBanner')?.classList.toggle('show', state.kclassLeft !== null && !state.gameOver);
  if (state.kclassLeft !== null && $('kclassCountdown')) {
    $('kclassCountdown').textContent = `${Math.max(0, state.kclassLeft).toFixed(1)}s`;
  }
}

function addPatrolWaypoint(tx, ty) {
  if (!inBounds(tx, ty)) return;
  const tile = state.world.tiles[ty][tx];
  if (tile === T_WALL || tile === T_BEDROCK) { pushTicker('巡逻路径点必须位于可通行地板。', 'warn'); return; }
  if (state.patrolDraft.length >= 8) { pushTicker('每条巡逻路线最多 8 个路径点。', 'warn'); return; }
  const previous = state.patrolDraft[state.patrolDraft.length - 1];
  if (previous?.tx === tx && previous?.ty === ty) return;
  if (previous && !findPath(state.world, previous.tx, previous.ty, tx, ty, { actorKind: 'staff' })) {
    pushTicker('该路径点与上一点之间无法通行。', 'warn');
    return;
  }
  state.patrolDraft.push({ tx, ty });
  sound.playClick();
  updateHUD();
  scheduleSave();
}

function issueNextPatrolWaypoint(st) {
  if (!st.patrol?.waypoints?.length || !isActiveStaff(st)) return false;
  const wp = st.patrol.waypoints[st.patrol.index % st.patrol.waypoints.length];
  const path = findFloorPath(st, wp.tx, wp.ty, { actorKind: 'staff' });
  if (!path) { st.patrolMoving = false; return false; }
  st.path = path;
  st.state = 'moving';
  st.patrolMoving = true;
  st.targetCellId = null;
  st.targetBreachId = null;
  st.targetRaiderId = null;
  st.targetBedId = null;
  return true;
}

function finishPatrolRoute() {
  if (state.patrolDraft.length < 2) { pushTicker('巡逻路线至少需要 2 个路径点。', 'warn'); return; }
  const first = state.patrolDraft[0];
  const last = state.patrolDraft[state.patrolDraft.length - 1];
  if (!findPath(state.world, last.tx, last.ty, first.tx, first.ty, { actorKind: 'staff' })) {
    pushTicker('路线终点无法返回起点，请调整路径点以形成可达闭环。', 'warn');
    return;
  }
  const selected = state.staff.find((s) => s.id === state.selectedStaffId && isActiveStaff(s) && (s.kind === 'agent' || s.kind === 'mtf'));
  const unit = selected || state.staff.find((s) => isActiveStaff(s) && (s.kind === 'agent' || s.kind === 'mtf') && s.state === 'idle') ||
    state.staff.find((s) => isActiveStaff(s) && (s.kind === 'agent' || s.kind === 'mtf'));
  if (!unit) { pushTicker('巡逻需要至少一名存活特工或 MTF。', 'warn'); return; }
  unit.patrol = { waypoints: structuredClone(state.patrolDraft), index: 0 };
  unit.patrolMoving = false;
  if (!issueNextPatrolWaypoint(unit)) { unit.patrol = null; pushTicker('当前无法从该员工位置进入这条路线，请检查门禁。', 'warn'); return; }
  state.patrolDraft = [];
  state.selectedStaffId = null;
  setCategory('select');
  pushTicker(`[巡逻路线启用] ${unit.name} 开始循环巡逻 ${unit.patrol.waypoints.length} 个路径点。`, 'good');
  updateHUD();
  scheduleSave();
}

function renderContextPill() {
  const pill = $('paContextPill');
  const txt = $('paContextText');
  const acts = $('paContextActions');
  if (!pill || !txt || !acts) return;

  pill.classList.remove('show', 'is-alert');
  acts.innerHTML = '';

  if (state.deploymentView) {
    pill.classList.add('show');
    const roleLabel = state.deploymentRole === 'mtf' ? 'MTF 编制' : '特工编制';
    const livingAgents = getLivingStaff().filter((s) => s.kind === 'agent').length;
    const livingMtf = getLivingStaff().filter((s) => s.kind === 'mtf').length;
    txt.textContent = `部署视图 [D]（当前：${roleLabel} · 站点特工 ${livingAgents} / MTF ${livingMtf}）— 左键点击翼区/气闸/安保或研究室 +1，右键 -1`;
    const btnAgent = document.createElement('button');
    btnAgent.className = `btn ${state.deploymentRole === 'agents' ? 'btn-gold' : ''}`;
    btnAgent.textContent = '部署特工';
    btnAgent.addEventListener('click', () => { state.deploymentRole = 'agents'; sound.playClick(); renderContextPill(); });
    const btnMtf = document.createElement('button');
    btnMtf.className = `btn ${state.deploymentRole === 'mtf' ? 'btn-gold' : ''}`;
    btnMtf.textContent = '部署 MTF';
    btnMtf.addEventListener('click', () => { state.deploymentRole = 'mtf'; sound.playClick(); renderContextPill(); });
    const btnAuto = document.createElement('button');
    btnAuto.className = 'btn';
    btnAuto.textContent = '推荐防卫部署';
    btnAuto.addEventListener('click', applyRecommendedDeployment);
    acts.append(btnAgent, btnMtf, btnAuto);
    return;
  }

  if (state.activeTool === 'patrol') {
    pill.classList.add('show');
    txt.textContent = `巡逻路径点 ${state.patrolDraft.length}/8 — 点击地图添加，完成后自动选择特工或 MTF。`;
    const finish = document.createElement('button');
    finish.className = 'btn btn-gold';
    finish.textContent = '完成路线';
    finish.disabled = state.patrolDraft.length < 2;
    finish.addEventListener('click', finishPatrolRoute);
    acts.appendChild(finish);
    const clear = document.createElement('button');
    clear.className = 'btn';
    clear.textContent = '清空重绘';
    clear.addEventListener('click', () => { state.patrolDraft = []; updateHUD(); });
    acts.appendChild(clear);
    return;
  }

  if (state.pendingAnomaly) {
    pill.classList.add('show');
    txt.textContent = `待入舱收容：【${state.pendingAnomaly.name}】(${state.pendingAnomaly.tier}) — 请点击地图上高亮的空收容室入驻！`;
    const btn = document.createElement('button');
    btn.className = 'btn btn-gold';
    btn.textContent = '自动入驻空舱';
    btn.addEventListener('click', autoAssignPendingAnomaly);
    acts.appendChild(btn);
    const defer = document.createElement('button');
    defer.className = 'btn';
    defer.textContent = '暂存入口';
    defer.addEventListener('click', deferPendingAnomaly);
    acts.appendChild(defer);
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
    if (state.combatBlockInfo?.targetKind === 'breach' && state.combatBlockInfo.doorIds?.length > 0) {
      const unlockBtn = document.createElement('button');
      unlockBtn.className = 'btn';
      unlockBtn.textContent = '临时放行阻挡门 (10s)';
      unlockBtn.addEventListener('click', tempUnlockBlockingDoorsAndDispatch);
      acts.appendChild(unlockBtn);
    }
    const hasLow = getLivingStaff().some((s) => s.targetBreachId && ((s.hp ?? s.maxHp ?? 100) <= (s.maxHp || 100) * 0.4 || s.san <= (s.maxSan || 100) * 0.4));
    if (hasLow) {
      const retBtn = document.createElement('button');
      retBtn.className = 'btn';
      retBtn.textContent = '伤员撤回休养';
      retBtn.addEventListener('click', retreatLowVitalsCombatStaff);
      acts.appendChild(retBtn);
    }
    return;
  }

  if (state.raiders.length > 0) {
    pill.classList.add('show', 'is-alert');
    const names = state.raiders.map((r) => r.name.replace('分裂者 · ', '')).join(' / ');
    txt.textContent = `混沌分裂者入侵（${state.raiders.length} 名武装人员）：${names} — 正从入口向站内推进！`;
    const btn = document.createElement('button');
    btn.className = 'btn btn-gold';
    btn.textContent = '全员迎击突袭';
    btn.addEventListener('click', () => dispatchCombatToRaider(state.raiders[0].id));
    acts.appendChild(btn);
    if (state.combatBlockInfo?.targetKind === 'raider' && state.combatBlockInfo.doorIds?.length > 0) {
      const unlockBtn = document.createElement('button');
      unlockBtn.className = 'btn';
      unlockBtn.textContent = '临时放行阻挡门 (10s)';
      unlockBtn.addEventListener('click', tempUnlockBlockingDoorsAndDispatch);
      acts.appendChild(unlockBtn);
    }
    const pulseBtn = document.createElement('button');
    pulseBtn.className = 'btn';
    pulseBtn.disabled = state.airlockPulseCd > 0 || state.funds < 35;
    pulseBtn.textContent = state.airlockPulseCd > 0 ? `阻绝冷却 ${Math.ceil(state.airlockPulseCd)}s` : '气闸阻绝放电 ₵35';
    pulseBtn.addEventListener('click', triggerAirlockShockPulse);
    acts.appendChild(pulseBtn);
    const hasLow = getLivingStaff().some((s) => s.targetRaiderId && ((s.hp ?? s.maxHp ?? 100) <= (s.maxHp || 100) * 0.4 || s.san <= (s.maxSan || 100) * 0.4));
    if (hasLow) {
      const retBtn = document.createElement('button');
      retBtn.className = 'btn';
      retBtn.textContent = '伤员撤回休养';
      retBtn.addEventListener('click', retreatLowVitalsCombatStaff);
      acts.appendChild(retBtn);
    }
    return;
  }

  const bloodMoon = getBloodMoonModifiers(state.timedEvents);
  if (bloodMoon.active) {
    pill.classList.add('show', 'is-alert');
    txt.textContent = `血月异常共振（剩余 ${Math.max(1, Math.ceil(bloodMoon.left))}s）：${bloodMoon.mitigated ? '已启用稳定锚屏蔽，收容压迫轻度上升' : '收容压迫 ×1.85、休谟持续侵蚀，渡过后获危境津贴'}！`;
    return;
  }

  const genDown = state.world.objects.some((o) => o.type === 'generator' && o.damaged);
  if (genDown) {
    pill.classList.add('show', 'is-alert');
    txt.textContent = '全站断电警报：主发电机已损毁！远程电控闸已失锁，请点击发电机抢修（₵65）！';
    return;
  }

  if (state.world.powerSummary?.overloaded) {
    const p = state.world.powerSummary;
    pill.classList.add('show', 'is-alert');
    txt.textContent = `电网过载跳闸（负荷 ${p.totalLoad}/${p.totalCapacity}）：远程闸与力场离线！请在【设施管网】增建电网电容（+45 容量）或第二台发电机！`;
    return;
  }

  if (state.transfer?.targetCellId && !state.pendingAnomaly) {
    const anom = state.transfer.anomaly;
    pill.classList.add('show');
    txt.textContent = `正在押运【${anom.name}】前往 ${state.transfer.targetCellId}…`;
    const locate = document.createElement('button');
    locate.className = 'btn btn-gold';
    locate.textContent = '定位押运';
    locate.addEventListener('click', () => { focusCameraOnTile(anom.x, anom.y); });
    acts.appendChild(locate);
    return;
  }

  if (state.arrivalNotice && performance.now() < state.arrivalNotice.expiresAt) {
    const notice = state.arrivalNotice;
    pill.classList.add('show');
    txt.textContent = `[入舱完成] ${notice.name} 已押运入驻 ${notice.cellId}，可立即派特工首检解密！`;
    const inspectBtn = document.createElement('button');
    inspectBtn.className = 'btn btn-gold';
    inspectBtn.textContent = '定位并查看';
    inspectBtn.addEventListener('click', () => {
      const targetCell = state.world.cells.find((c) => c.id === notice.cellId);
      state.arrivalNotice = null;
      if (targetCell) {
        const cc = cellCenter(targetCell);
        focusCameraOnTile(cc.x, cc.y);
        openInspectorForCell(targetCell.id);
      }
      renderContextPill();
    });
    acts.appendChild(inspectBtn);
    return;
  }

  if (state.constructionJobs.length > 0) {
    const engineers = getLivingStaff().filter((s) => s.kind === 'engineer');
    pill.classList.add('show');
    txt.textContent = `施工队列 ${state.constructionJobs.length} 项 · 在岗工程师 ${engineers.length} 人。工程师自动寻路施工，右键工地可取消并全额退款。`;
    if (engineers.length === 0) {
      const hire = document.createElement('button');
      hire.className = 'btn btn-gold';
      hire.textContent = '征召工程师 ₵70';
      hire.disabled = state.funds < 70;
      hire.addEventListener('click', () => hirePersonnelFromEntrance('hire_engineer'));
      acts.appendChild(hire);
    }
  }
}

function pickDefaultToolForSubcategory(sub) {
  if (!sub || !sub.tools.length) return 'select';
  const selectable = sub.tools.find((t) => !t.action && (!t.reqTech || state.unlockedTechs.has(t.reqTech) || (t.isInv && ((t.isInv === 'egos' ? state.inventory.egos.length : state.inventory[t.isInv]) || 0) > 0)));
  return selectable ? selectable.id : 'select';
}

function setSubcategory(cat, subId) {
  const sub = getSubcategoryDef(cat, subId);
  if (!sub) return;
  state.activeSubcategoryByCat[cat] = sub.id;
  state.activeTool = pickDefaultToolForSubcategory(sub);
  if (sub.autoUtilities && !state.utilitiesView) {
    state.utilitiesView = true;
  }
  const activeToolDef = sub.tools.find((t) => t.id === state.activeTool);
  if (activeToolDef?.autoSurveillance) state.surveillanceView = true;
  $('siteCanvas')?.classList.toggle('is-tool', state.activeTool !== 'select');
  updateHUD();
}

function setCategory(cat, subId = null, { toggleCollapse = false } = {}) {
  if (toggleCollapse && cat !== 'select' && state.activeCategory === cat) {
    cat = 'select';
  }
  state.activeCategory = cat;
  document.querySelectorAll('.pa-cat-btn').forEach((b) => b.classList.toggle('active', b.dataset.cat === cat));
  const sub = getSubcategoryDef(cat, subId || state.activeSubcategoryByCat[cat]);
  if (cat === 'select' || !sub) {
    state.activeTool = 'select';
    state.patrolDraft = [];
  } else {
    state.activeSubcategoryByCat[cat] = sub.id;
    state.activeTool = pickDefaultToolForSubcategory(sub);
    if (sub.autoUtilities && !state.utilitiesView) {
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
  const cat = getCategoryDef(state.activeCategory);
  if (!cat || cat.subcategories.length === 0) {
    bar.classList.remove('open');
    bar.innerHTML = '';
    return;
  }
  const activeSub = getSubcategoryDef(cat.id, state.activeSubcategoryByCat[cat.id]);
  const tools = getToolsForSubcategory(cat.id, activeSub?.id);
  if (!activeSub || tools.length === 0) {
    bar.classList.remove('open');
    bar.innerHTML = '';
    return;
  }

  bar.classList.add('open');
  const subTabsHtml = cat.subcategories.length > 1
    ? `<div class="pa-subcat-bar" role="tablist" aria-label="${cat.label}子类">${cat.subcategories.map((sub) => {
      const isAct = sub.id === activeSub.id;
      return `<button class="pa-subcat-btn ${isAct ? 'active' : ''}" data-subcat="${sub.id}" role="tab" aria-selected="${isAct ? 'true' : 'false'}" type="button">${sub.label}<span>${sub.tools.length}</span></button>`;
    }).join('')}</div>`
    : '';

  const toolsHtml = tools.map((t) => {
    const invCount = t.isInv === 'egos'
      ? state.inventory.egos.length
      : t.isInv
        ? (state.inventory[t.isInv] || 0)
        : 0;
    const techOk = !t.reqTech || state.unlockedTechs.has(t.reqTech) || invCount > 0;
    const isDeployToggle = t.action === 'deployment';
    const active = isDeployToggle ? state.deploymentView : state.activeTool === t.id;
    const costText = invCount > 0
      ? `库存 ×${invCount}`
      : !techOk
        ? `锁 ${t.reqTech}`
        : isDeployToggle
          ? (state.deploymentView ? '开启中' : '切换')
          : t.cost > 0
            ? `₵${t.cost}`
            : '免费';
    const dotHtml = t.dot ? `<i class="pa-tool-dot" style="background:${t.dot}" aria-hidden="true"></i>` : '';
    return `
      <button class="pa-tool-btn ${active ? 'active' : ''}" data-tool="${t.id}" title="${t.desc}" type="button" ${!techOk ? 'disabled' : ''}>
        ${dotHtml}<span>${t.label}</span>
        <span class="pa-tool-cost">${costText}</span>
      </button>
    `;
  }).join('');

  const selectedTool = tools.find((t) => t.id === state.activeTool) || tools[0];
  const hintHtml = selectedTool
    ? `<div class="pa-tool-hint"><strong>${selectedTool.label}</strong><span>${selectedTool.desc}</span></div>`
    : '';

  bar.innerHTML = `${subTabsHtml}<div class="pa-tool-row">${toolsHtml}</div>${hintHtml}`;

  bar.querySelectorAll('[data-subcat]').forEach((btn) => {
    btn.addEventListener('click', () => {
      sound.playClick();
      setSubcategory(cat.id, btn.dataset.subcat);
    });
  });

  bar.querySelectorAll('[data-tool]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const tid = btn.dataset.tool;
      const toolDef = tools.find((t) => t.id === tid);
      if (toolDef?.action === 'hire' || tid.startsWith('hire_')) {
        hirePersonnelFromEntrance(tid);
        return;
      }
      if (toolDef?.action === 'deployment') {
        state.deploymentView = !state.deploymentView;
        if (state.deploymentView) state.activeTool = 'select';
        sound.playClick();
        updateHUD();
        return;
      }
      state.deploymentView = false;
      state.activeTool = tid;
      if (toolDef?.autoSurveillance) state.surveillanceView = true;
      $('siteCanvas')?.classList.toggle('is-tool', state.activeTool !== 'select');
      sound.playClick();
      updateHUD();
    });
  });
}

function hirePersonnelFromEntrance(toolId) {
  const map = {
    hire_engineer: { kind: 'engineer', cost: 70, reqTech: null },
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
  if (cfg.kind === 'dclass') {
    if (nextFreeCellIndex(DCLASS_CELLS, state.staff) < 0) {
      pushTicker('[D 级监管] 监舍已满，无法再接收 D 级人员。', 'warn');
      return;
    }
    if (pickEscorts(state.staff, escortNeedFor('normal'), null).length < escortNeedFor('normal')) {
      pushTicker(`[D 级监管] 接收 D 级人员需要 ${escortNeedFor('normal')} 名押解员，当前人数不足。`, 'warn');
      return;
    }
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
  } else if (kind === 'engineer') {
    name = name || `站点工程师 #${state.staff.filter((s) => s.kind === 'engineer').length + 1}`;
    tier = 'TETH';
    maxSan = 100;
  } else if (kind === 'mtf') {
    name = name || `MTF 九尾狐 #${state.staff.filter((s) => s.kind === 'mtf').length + 1}`;
    tier = 'WAW';
    maxSan = 120;
  } else {
    const pick = SCP_ECONOMY.agentRoster[state.recruitCounter % SCP_ECONOMY.agentRoster.length];
    state.recruitCounter += 1;
    name = name || pick.name;
  }
  const maxHp = STAFF_BASE_HP[kind] || 100;
  const unit = {
    id: uid('st'), name, kind, tier, hp: maxHp, maxHp, san: maxSan, maxSan, equippedEgo: null, floor: DEFAULT_FLOOR,
    x: SITE_ANCHORS.entranceSpawn.x + (Math.random() - 0.5) * 1.4, y: SITE_ANCHORS.entranceSpawn.y, angle: -Math.PI / 2,
    state: 'moving', path: [], targetCellId: null, targetBreachId: null, targetRaiderId: null, targetBedId: null, targetJobId: null,
    workElapsed: 0, workDuration: 5, attackCd: 0, buildFxCd: 0,
  };
  if (isDclass(unit)) {
    // Death-row inmates are walked straight from the entrance to their cell under escort.
    unit.cellIndex = nextFreeCellIndex(DCLASS_CELLS, state.staff);
    unit.escortTargetId = null;
    unit.escortedBy = null;
    unit.returning = true;
    const cell = getDclassCell(unit);
    unit.path = cell ? findFloorPath(unit, cell.tx, cell.ty, { goalFloor: FLOOR_B1, actorKind: 'staff' }) || [] : [];
    state.staff.push(unit);
    assignEscorts(unit, 'normal');
    return unit;
  }
  unit.path = findPath(
    state.world,
    unit.x,
    unit.y,
    Math.floor(SITE_ANCHORS.commandCenter.x - 2 + Math.random() * 5),
    Math.floor(SITE_ANCHORS.commandCenter.y),
    { actorKind: 'staff' },
  ) || [];
  state.staff.push(unit);
  return unit;
}

/* =========================================================
   CONSTRUCTION QUEUE & MAP BUILD / PAINT INTERACTION
   ========================================================= */
function queueConstructionAtTile(tool, tx, ty, isDragPaint) {
  const spec = getConstructionSpec(tool);
  if (!spec) return;
  if (state.constructionJobs.some((j) => j.tx === tx && j.ty === ty)) return;
  if (tool.startsWith('obj_')) {
    const objectSpec = OBJECT_SPECS[tool.slice(4)];
    if (objectSpec?.reqTech && !state.unlockedTechs.has(objectSpec.reqTech)) {
      if (!isDragPaint) {
        pushTicker(`【${objectSpec.name}】需先在科技树解锁「${objectSpec.reqTech}」！`, 'info');
        openTechModal();
      }
      return;
    }
  }

  const validation = validateConstructionJob(state.world, { tool, tx, ty });
  if (!validation.ok) {
    if (!isDragPaint && validation.reason) pushTicker(validation.reason, 'warn');
    return;
  }
  if (state.funds < validation.cost) {
    if (!isDragPaint) pushTicker(`预算不足：${spec.label}施工需 ₵${validation.cost}。`, 'warn');
    return;
  }

  state.constructionSeq += 1;
  const job = createConstructionJob({
    id: uid('job'),
    seq: state.constructionSeq,
    tool,
    tx,
    ty,
    cost: validation.cost,
    world: state.world,
  });
  state.funds -= validation.cost;
  state.constructionJobs.push(job);
  sound.playClick();
  if (!isDragPaint) {
    const engineers = getLivingStaff().filter((s) => s.kind === 'engineer').length;
    pushTicker(`[施工排队 #${String(job.seq).padStart(2, '0')}] ${job.label}已登记${engineers ? '，工程师将自动前往施工' : '，等待征召工程师'}。右键工地可取消退款。`, 'info');
  }
  updateHUD();
  scheduleSave();
}

function cancelConstructionJobAt(tx, ty) {
  const job = state.constructionJobs.find((j) => j.tx === tx && j.ty === ty);
  if (!job) return false;
  state.constructionJobs = state.constructionJobs.filter((j) => j.id !== job.id);
  const worker = state.staff.find((s) => s.id === job.assignedStaffId);
  if (worker) {
    worker.targetJobId = null;
    worker.path = [];
    if (worker.state === 'moving' || worker.state === 'building') worker.state = 'idle';
  }
  state.funds += job.cost;
  sound.playClick();
  pushTicker(`[施工取消 +₵${job.cost}] #${String(job.seq).padStart(2, '0')} ${job.label}已撤单并全额退款。`, 'info');
  updateHUD();
  scheduleSave();
  return true;
}

function releaseStaffConstructionJob(st) {
  if (!st.targetJobId) return;
  const job = state.constructionJobs.find((j) => j.id === st.targetJobId);
  if (job) {
    job.status = 'queued';
    job.assignedStaffId = null;
    job.retryAt = 0;
  }
  st.targetJobId = null;
  st.buildFxCd = 0;
}

function applyToolAtTile(tx, ty, isDragPaint = false) {
  if (!inBounds(tx, ty)) return;
  const world = state.world;
  const tool = state.activeTool;

  // Deployment View [D]: left click increments assigned staff in clicked sector/room
  if (state.deploymentView && !isDragPaint) {
    const sector = getSectorAtTile(world, tx, ty);
    if (!sector) return;
    state.deployment = adjustSectorDeployment(state.deployment, sector.id, state.deploymentRole, 1);
    const count = state.deployment[sector.id]?.[state.deploymentRole] || 0;
    const roleName = state.deploymentRole === 'mtf' ? 'MTF' : '特工';
    sound.playStamp();
    pushTicker(`[区域部署] 【${sector.label}】${roleName}驻守编制调整为 ${count} 人。`, 'good');
    checkAndRewardGrants();
    updateHUD();
    scheduleSave();
    return;
  }

  // 0. Placement uses Select mode only; construction and repairs remain available.
  if (state.pendingAnomaly && tool === 'select') {
    const cell = getCellAt(world, tx, ty);
    if (cell && !cell.anomaly) {
      placePendingAnomalyInCell(cell.id);
      return;
    }
  }

  // 1. Physical construction enters the engineer work queue.
  if (isConstructionTool(tool)) {
    if (isDragPaint && !['wall', 'demolish', 'isolation', 'cable'].includes(tool)) return;
    queueConstructionAtTile(tool, tx, ty, isDragPaint);
    return;
  }

  if (isDragPaint) return; // Non-paintable tools only trigger on click!

  if (tool === 'zone_cell') {
    const res = tryZoneContainmentCell(world, tx, ty);
    if (res.ok) {
      sound.playUnlock();
      pushTicker(`[收容室竣工] 已划定新收容室【${res.cell.id}】${res.cell.isolated ? '（铅壁隔离型）' : ''}！`, 'good');
      checkAndRewardGrants();
      updateHUD();
      scheduleSave();
    } else {
      pushTicker(`[划定失败] ${res.reason}`, 'warn');
    }
    return;
  }

  if (tool.startsWith('zone_')) {
    const roomType = tool.slice(5);
    const res = tryZoneFunctionalRoom(world, tx, ty, roomType);
    if (res.ok) {
      const def = getRoomTypeDef(roomType);
      sound.playUnlock();
      pushTicker(`[功能室落成] 已划定【${res.room.id} · ${def?.name || roomType}】！${def?.desc || ''}`, 'good');
      checkAndRewardGrants();
      updateHUD();
      scheduleSave();
    } else {
      pushTicker(`[划定失败] ${res.reason}`, 'warn');
    }
    return;
  }

  if (tool === 'patrol') {
    addPatrolWaypoint(tx, ty);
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
  if (obj && (obj.damaged || obj.hp < obj.maxHp)) {
    if (isRepairContested(tx, ty)) { pushTicker('异常仍在附近活动，无法安全抢修该设备！', 'warn'); return; }
    const cost = obj.type === 'generator' ? 65 : SCP_ECONOMY.repairEquipmentCost;
    if (state.funds < cost) { pushTicker(`预算不足：抢修需 ₵${cost}。`, 'warn'); return; }
    state.funds -= cost;
    obj.damaged = false;
    obj.hp = obj.maxHp;
    delete obj.eventOfflineId;
    recomputePowerGrid(world);
    sound.playStamp();
    pushTicker(`[抢修完成 -₵${cost}] 【${OBJECT_SPECS[obj.type]?.name || '设备'}】已恢复上线供电！`, 'good');
    updateHUD();
    scheduleSave();
    return;
  }
  if (obj && obj.type === 'research_desk' && !state.selectedStaffId) {
    openOpsModal();
    return;
  }

  const door = getDoorAt(world, tx, ty);
  if (door) {
    if (door.broken) {
      if (isRepairContested(tx, ty)) { pushTicker('异常仍在附近活动，无法安全抢修该门禁！', 'warn'); return; }
      const cost = door.type === 'remote' ? 55 : door.type === 'blast' ? 35 : 15;
      if (state.funds < cost) { pushTicker(`预算不足：抢修门禁需 ₵${cost}。`, 'warn'); return; }
      state.funds -= cost;
      door.broken = false;
      door.hp = door.maxHp;
      door.mode = 'auto';
      const repairedCell = world.cells.find((c) => c.doorX === door.tx && c.doorY === door.ty);
      if (repairedCell) repairedCell.sealed = false;
      sound.playStamp();
      pushTicker(`[门禁修复 -₵${cost}] ${door.label || '安保门'} 已焊复归位！`, 'good');
      updateHUD();
      scheduleSave();
      return;
    }
    door.mode = door.mode === 'locked' ? 'auto' : 'locked';
    const doorCell = world.cells.find((c) => c.doorX === door.tx && c.doorY === door.ty);
    if (doorCell) doorCell.sealed = door.mode === 'locked';
    if (door.mode === 'locked') door.openAmt = 0;
    sound.playStamp();
    pushTicker(door.mode === 'locked' ? `[门禁锁死] ${door.label || '安保门'} 已强制闭锁！` : `[门禁自动] ${door.label || '安保门'} 已恢复自动通行。`, 'info');
    scheduleSave();
    return;
  }

  // 2. Check if clicking a Breached Anomaly or CI Raider -> dispatch combat!
  const hitBreach = state.breaches.find((b) => {
    const anom = findAnomalyById(b.anomalyId);
    return anom && Math.hypot(anom.x - fx, anom.y - fy) < 1.3;
  });
  if (hitBreach) {
    dispatchCombatToBreach(hitBreach.id, state.selectedStaffId);
    state.selectedStaffId = null;
    return;
  }
  const hitRaider = state.raiders.find((r) => Math.hypot(r.x - fx, r.y - fy) < 1.25);
  if (hitRaider) {
    dispatchCombatToRaider(hitRaider.id, state.selectedStaffId);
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
    renderStaffCardPopover();
    pushTicker(`已选中【${hitStaff.name}】（HP ${Math.round(hitStaff.hp ?? hitStaff.maxHp ?? 100)}/${hitStaff.maxHp || 100} · SAN ${Math.round(hitStaff.san)}/${hitStaff.maxSan}）— 点击任意收容室巡检，或点击地图移动/拦截！`, 'info');
    return;
  }

  // 4. Check if clicking a Containment Cell!
  const cell = getCellAt(world, tx, ty);
  if (cell) {
    if (state.selectedStaffId && cell.anomaly) {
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
    if (st && isDclass(st)) {
      pushTicker('D 级人员不能自由行动：请通过巡检或镇压任务派遣，系统会自动安排押解。', 'warn');
      return;
    }
    const portal = (world.portals || []).find((p) => p.tx === tx && p.ty === ty);
    if (st && portal) {
      orderStaffThroughShaft(st, portal);
      state.selectedStaffId = null;
      return;
    }
    if (st && world.tiles[ty][tx] !== T_WALL && world.tiles[ty][tx] !== T_BEDROCK) {
      const path = findFloorPath(st, tx, ty, { actorKind: 'staff' });
      if (path) {
        releaseStaffConstructionJob(st);
        st.path = path;
        st.state = 'moving';
        st.targetCellId = null;
        st.targetBreachId = null;
        st.targetBedId = obj?.type === 'bed' ? obj.id : null;
        st.patrol = null;
        st.patrolMoving = false;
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
  renderStaffCardPopover();
  closeInspectorDrawer();
}

/* Right-click without dragging: adjust deployment, cancel active tool, or issue a direct staff order. */
function handleSecondaryCanvasClick(tx, ty) {
  if (!inBounds(tx, ty)) return;

  if (state.deploymentView) {
    const sector = getSectorAtTile(state.world, tx, ty);
    if (!sector) return;
    state.deployment = adjustSectorDeployment(state.deployment, sector.id, state.deploymentRole, -1);
    const count = state.deployment[sector.id]?.[state.deploymentRole] || 0;
    const roleName = state.deploymentRole === 'mtf' ? 'MTF' : '特工';
    sound.playClick();
    pushTicker(`[区域部署] 【${sector.label}】${roleName}驻守编制调减为 ${count} 人。`, 'info');
    updateHUD();
    scheduleSave();
    return;
  }

  if (state.activeTool !== 'select') {
    setCategory('select');
    pushTicker('[工具取消] 已退出当前建造／战术工具。', 'info');
    return;
  }

  const st = state.staff.find((s) => s.id === state.selectedStaffId && s.state !== 'dead');
  if (!st) {
    if (cancelConstructionJobAt(tx, ty)) return;
    state.selectedStaffId = null;
    state.selectedCellId = null;
    closeInspectorDrawer();
    return;
  }

  const world = state.world;
  const fx = tx + 0.5;
  const fy = ty + 0.5;
  const hitBreach = state.breaches.find((b) => {
    const anom = findAnomalyById(b.anomalyId);
    return anom && Math.hypot(anom.x - fx, anom.y - fy) < 1.3;
  });
  if (hitBreach) {
    dispatchCombatToBreach(hitBreach.id, st.id);
    state.selectedStaffId = null;
    return;
  }
  const hitRaider = state.raiders.find((r) => Math.hypot(r.x - fx, r.y - fy) < 1.25);
  if (hitRaider) {
    dispatchCombatToRaider(hitRaider.id, st.id);
    state.selectedStaffId = null;
    return;
  }

  const cell = getCellAt(world, tx, ty);
  if (cell?.anomaly) {
    dispatchFieldworkToCell(cell.id, st.id);
    state.selectedStaffId = null;
    return;
  }

  if (world.tiles[ty][tx] === T_WALL || world.tiles[ty][tx] === T_BEDROCK) {
    pushTicker('无法向基岩或墙体内部下达移动命令。', 'warn');
    return;
  }
  if (isDclass(st)) {
    pushTicker('D 级人员不能自由行动：请通过巡检或镇压任务派遣，系统会自动安排押解。', 'warn');
    return;
  }
  const path = findFloorPath(st, tx, ty, { actorKind: 'staff' });
  if (!path) {
    pushTicker(`${st.name} 无法到达该位置（检查门禁是否锁死或处于封锁状态）！`, 'warn');
    return;
  }
  releaseStaffConstructionJob(st);
  st.path = path;
  st.state = 'moving';
  st.targetCellId = null;
  st.targetBreachId = null;
  st.targetRaiderId = null;
  st.patrol = null;
  st.patrolMoving = false;
  const targetObj = getObjectAt(world, tx, ty);
  st.targetBedId = targetObj?.type === 'bed' ? targetObj.id : null;
  state.selectedStaffId = null;
  sound.playClick();
  pushFx({ type: 'floatText', x: fx, y: fy, text: '移动指令' });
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
  if (!isContainmentCellOperational(state.world, cell)) {
    pushTicker(`${cell.id} 没有有效门或对外通道，不能接收新异常。`, 'warn');
    return;
  }
  if (state.transfer) {
    const cc = cellCenter(cell);
    const path = findFloorPath(state.transfer.anomaly, Math.floor(cc.x), Math.floor(cc.y), { actorKind: 'staff' });
    if (!path) { pushTicker('押运路线被封锁，请检查沿途门禁。', 'warn'); return; }
    state.transfer.targetCellId = cellId;
    state.transfer.path = path;
    pushTicker(`[异常押运] 押运目标已指定为 ${cellId}，实体正从入口移动。`, 'info');
    updateHUD();
    scheduleSave();
    return;
  }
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

function stepAnomalyTransfer(simDt) {
  const transfer = state.transfer;
  if (!transfer?.targetCellId) return;
  const cell = state.world.cells.find((c) => c.id === transfer.targetCellId);
  if (!cell || cell.anomaly) {
    transfer.targetCellId = null;
    transfer.path = [];
    pushTicker('目标收容室已不可用，请重新指定押运终点。', 'warn');
    return;
  }
  const anom = transfer.anomaly;
  if (!transfer.path || transfer.path.length === 0) {
    const cc = cellCenter(cell);
    transfer.path = findFloorPath(anom, Math.floor(cc.x), Math.floor(cc.y), { actorKind: 'staff' }) || [];
    if (transfer.path.length === 0) return;
  }
  const wp = transfer.path[0];
  const anomFloor = isFloorId(anom.floor) ? anom.floor : FLOOR_B1;
  if (wp.viaPortal || (wp.floor && wp.floor !== anomFloor)) {
    // Shaft hop: the mover appears on the landing tile of the other floor.
    anom.floor = wp.floor || anomFloor;
    transfer.floor = anom.floor;
    anom.x = wp.tx + 0.5;
    anom.y = wp.ty + 0.5;
    transfer.path.shift();
    return;
  }
  const door = getDoorAt(getFloorWorld(anomFloor), wp.tx, wp.ty);
  if (door && isDoorBlocking(getFloorWorld(anomFloor), door, 'staff')) { transfer.path = []; return; }
  const gx = wp.tx + 0.5;
  const gy = wp.ty + 0.5;
  const dx = gx - anom.x;
  const dy = gy - anom.y;
  const dist = Math.hypot(dx, dy);
  if (dist > 0.06) {
    const step = Math.min(dist, 3.4 * simDt);
    anom.x += (dx / dist) * step;
    anom.y += (dy / dist) * step;
    return;
  }
  anom.x = gx;
  anom.y = gy;
  transfer.path.shift();
  if (transfer.path.length > 0) return;
  const cc = cellCenter(cell);
  anom.x = cc.x;
  anom.y = cc.y;
  anom.cellId = cell.id;
  cell.anomaly = anom;
  state.pendingAnomaly = null;
  state.transfer = null;
  state.arrivalNotice = { cellId: cell.id, name: anom.name, expiresAt: performance.now() + 7000 };
  sound.playUnlock();
  pushFx({ type: 'floatText', x: cc.x, y: cc.y, text: '押运入舱完成' });
  pushTicker(`[入舱收容] ${anom.name} 已由入口押运至 ${cell.id}！`, 'good');
  updateHUD();
  scheduleSave();
}

function deferPendingAnomaly() {
  if (!state.pendingAnomaly) return;
  state.deferredAnomaly = {
    anomaly: state.pendingAnomaly,
    transfer: state.transfer ? { anomaly: state.transfer.anomaly, originCellId: state.transfer.originCellId } : null,
  };
  state.pendingAnomaly = null;
  state.transfer = null;
  pushTicker('[入口暂存] 异常已转入入口隔离缓冲区，可继续建造并在调度台恢复押运。', 'info');
  updateHUD();
  scheduleSave();
}

function resumeDeferredAnomaly() {
  if (!state.deferredAnomaly || state.pendingAnomaly) return;
  const deferred = state.deferredAnomaly;
  state.deferredAnomaly = null;
  state.pendingAnomaly = deferred.anomaly;
  state.transfer = deferred.transfer
    ? { id: uid('transfer'), floor: DEFAULT_FLOOR, targetCellId: null, originCellId: deferred.transfer.originCellId, path: [], anomaly: ensureEntityFloor(deferred.transfer.anomaly) }
    : null;
  pushTicker('[恢复押运] 异常已离开入口暂存区，请指定有效收容室。', 'info');
  updateHUD();
  scheduleSave();
}

function autoAssignPendingAnomaly() {
  if (!state.pendingAnomaly) return;
  const a = state.pendingAnomaly;
  const research = ensureAnomalyResearch(a);
  const preferIso = research.traits.includes('memetic') || a.tier === 'WAW' || a.tier === 'ALEPH';
  const empty = state.world.cells.filter((c) => !c.anomaly && c.id !== state.transfer?.originCellId && isContainmentCellOperational(state.world, c));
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
  ensureAnomalyResearch(anom);
  const mutation = prepareAnomalyContainment(anom);
  state.pendingAnomaly = structuredClone(anom);
  if (mutation) pushTicker(`[未知变异信号] ${anom.name}存在未鉴定异常特征，需通过巡检与收容试验确认。`, 'info');
  setCategory('select');
  updateHUD();
}

/* =========================================================
   NON-MODAL RANDOM EVENTS, TIMED OUTCOMES & SITE DISPATCH
   ========================================================= */
function createEventInstance(def, contextOverride = {}) {
  const context = { ...contextOverride };
  if (def.id === 'anomaly_transfer') {
    const minCycle = { ZAYIN: 1, TETH: 2, HE: 3, WAW: 4, ALEPH: 6 };
    const pool = ALL_ANOMALIES.filter((a) => context.highRisk
      ? ['HE', 'WAW', 'ALEPH'].includes(a.tier)
      : state.cycle >= (minCycle[a.tier] || 2));
    context.anomaly = structuredClone(pool[Math.floor(Math.random() * pool.length)] || INITIAL_ANOMALIES[0]);
  } else if (def.id === 'anomaly_whisper') {
    const occupied = getOccupiedCells();
    const cell = occupied[Math.floor(Math.random() * occupied.length)];
    if (cell) { context.cellId = cell.id; context.anomalyId = cell.anomaly.id; }
  } else if (def.id === 'ci_entrance_raid') {
    context.airlockId = context.airlockId || pickRaidAirlockId();
  }
  return { uid: uid('evt'), defId: def.id, cycle: state.cycle, context };
}

function queueRandomEvent(forceId = null, silent = false, contextOverride = {}) {
  const total = (state.activeEvent ? 1 : 0) + state.eventQueue.length;
  if (total >= 3) return false;
  const excludedIds = [state.activeEvent?.defId, ...state.eventQueue.map((e) => e.defId)].filter(Boolean);
  const def = forceId
    ? getEventDef(forceId)
    : rollEventDef({
      cycle: state.cycle,
      recentIds: state.recentEventIds,
      excludedIds,
      occupiedCount: getOccupiedCells().length,
      goiState: state.goiState,
    });
  if (!def) return false;
  const event = createEventInstance(def, contextOverride);
  if (state.activeEvent) state.eventQueue.push(event);
  else state.activeEvent = event;
  if (!silent) pushTicker(`[调度电报]【${def.title}】已送达，可在右上角调度台处理。`, def.tags?.includes('raid') || def.tags?.includes('followup') ? 'warn' : 'info');
  eventBus.emit('siteEventQueued', event);
  renderEventDesk();
  return true;
}

function requestRandomEvent() {
  if (state.requestEventCycle === state.cycle) { pushTicker('本周期已申请过人工调度，请等待下周期频道开放。', 'info'); return; }
  if ((state.activeEvent ? 1 : 0) + state.eventQueue.length >= 3) { pushTicker('调度队列已满，请先处理现有电报。', 'warn'); return; }
  if (state.funds < 30) { pushTicker('预算不足：人工调度需要 ₵30。', 'warn'); return; }
  state.funds -= 30;
  state.requestEventCycle = state.cycle;
  if (queueRandomEvent()) {
    sound.playStamp();
    updateHUD();
    scheduleSave();
  }
}

function appendEventLog(title, text) {
  state.eventLog.unshift({ cycle: state.cycle, title, text });
  state.eventLog = state.eventLog.slice(0, 8);
}

function finishActiveEvent(result) {
  const event = state.activeEvent;
  if (!event) return;
  const def = getEventDef(event.defId);
  appendEventLog(def?.title || '调度事件', result);
  state.recentEventIds = [event.defId, ...state.recentEventIds.filter((id) => id !== event.defId)].slice(0, 4);
  state.activeEvent = state.eventQueue.shift() || null;
  eventBus.emit('siteEventResolved', { event, result });
  updateHUD();
  scheduleSave();
}

function chooseActiveEvent(choiceId) {
  const event = state.activeEvent;
  const def = event && getEventDef(event.defId);
  const choice = def?.choices.find((c) => c.id === choiceId);
  if (!event || !def || !choice) return;
  if (def.id === 'personnel_convoy' && choiceId === 'mtf' && !state.unlockedTechs.has('C3')) {
    pushTicker('MTF 驻守需要先研发 C3 战术科技。', 'warn');
    return;
  }
  if (def.id === 'anomaly_transfer' && choiceId === 'accept' && (state.pendingAnomaly || state.transfer || state.deferredAnomaly)) {
    pushTicker('已有一项异常等待入舱或暂存，请先完成当前押运。', 'warn');
    return;
  }
  if (def.id === 'anomaly_transfer' && choiceId === 'accept' && !state.world.cells.some((c) => c.anomaly?.code === event.context.anomaly?.code) && !state.world.cells.some((c) => !c.anomaly && isContainmentCellOperational(state.world, c))) {
    pushTicker('暂无有效空收容室，请先建造、修复或重新启用房间。', 'warn');
    return;
  }
  const whisperCell = def.id === 'anomaly_whisper'
    ? state.world.cells.find((c) => c.id === event.context.cellId && c.anomaly?.id === event.context.anomalyId)
    : null;
  if (def.id === 'anomaly_whisper' && !whisperCell) {
    finishActiveEvent('声源已消失，本事件无需继续处置。');
    return;
  }
  const cost = choice.cost || 0;
  if (state.funds < cost) { pushTicker(`预算不足：该处置方案需要 ₵${cost}。`, 'warn'); return; }
  state.funds -= cost;
  let result = choice.label;

  if (def.id === 'o5_requisition') {
    if (choiceId === 'funds') { state.funds += 120; result = '应急预算 +₵120 已入账。'; }
    else if (choiceId === 'dclass') { spawnStaffAtEntrance('dclass'); spawnStaffAtEntrance('dclass'); result = '两名 D 级人员已从入口报到。'; }
    else {
      state.world.objects.forEach((o) => { o.hp = o.maxHp; o.damaged = false; delete o.eventOfflineId; });
      state.world.doors.forEach((d) => { d.hp = d.maxHp; d.broken = false; });
      recomputePowerGrid(state.world);
      result = '检修班组已恢复全站设备与门禁完整度。';
    }
  } else if (def.id === 'personnel_convoy') {
    if (choiceId === 'dclass') { spawnStaffAtEntrance('dclass'); spawnStaffAtEntrance('dclass'); result = 'D 级编队已完成交接。'; }
    else if (choiceId === 'agent') { spawnStaffAtEntrance('agent'); result = '外勤特工已抵达并进入待命状态。'; }
    else { spawnStaffAtEntrance('mtf'); result = 'MTF 驻守小组已抵达 SITE-09。'; }
  } else if (def.id === 'anomaly_transfer') {
    if (choiceId === 'decline') result = '转运公函已退回，未接收新异常。';
    else {
      const anom = event.context.anomaly;
      receiveAnomalyIntoSite(anom);
      if (state.pendingAnomaly) {
        const data = structuredClone(state.pendingAnomaly);
        state.transfer = {
          id: uid('transfer'), targetCellId: null, path: [],
          anomaly: { id: uid('anom'), code: data.code, name: data.name, tier: data.tier, level: 1, cellId: null, x: SITE_ANCHORS.entranceSpawn.x, y: SITE_ANCHORS.entranceSpawn.y, anomalyData: data, antimemeState: null },
        };
        ensureEntityFloor(state.transfer);
        ensureEntityFloor(state.transfer.anomaly);
        result = `【${data.name}】已抵达南侧入口，请选择收容室安排押运。`;
      } else result = `重复项目【${anom.name}】已完成升阶交接。`;
    }
  } else if (def.id === 'equipment_fault') {
    if (choiceId === 'repair') {
      state.world.objects.forEach((o) => { o.hp = o.maxHp; o.damaged = false; delete o.eventOfflineId; });
      recomputePowerGrid(state.world);
      result = '故障设备已由工程组修复。';
    } else {
      const generators = state.world.objects.filter((o) => o.type === 'generator' && !o.damaged);
      const states = generators.map((o) => ({ id: o.id, hp: o.hp }));
      const offlineId = uid('timed');
      generators.forEach((o) => { o.damaged = true; o.eventOfflineId = offlineId; });
      recomputePowerGrid(state.world);
      state.timedEvents.push({ id: offlineId, type: 'blackout', left: 15, generatorStates: states });
      result = '区域供电已切断，将在 15 秒检修后自动恢复。';
    }
  } else if (def.id === 'goc_inspection') {
    if (choiceId === 'accept') {
      state.timedEvents.push({ id: uid('timed'), type: 'inspection', left: 20 });
      result = 'GOC 稽查已开始，20 秒后核查站点安全记录。';
    } else {
      result = '秘密捐赠已交付，本次稽查撤销（异常资金往来已引起 GOC 上层留意）。';
    }
  } else if (def.id === 'black_market') {
    if (choiceId === 'protocols') {
      state.inventory.amnestics += 1;
      state.inventory.mnestics += 1;
      result = 'A 级与 W 级协议各一份已入库（黑市追踪热度上升）。';
    } else if (choiceId === 'ego') {
      const sample = ALL_ANOMALIES[Math.floor(Math.random() * ALL_ANOMALIES.length)];
      state.inventory.egos.push({ id: uid('ego'), name: `E.G.O · ${sample.name}`, tier: sample.tier });
      result = `【${sample.name}】E.G.O 样本已入库（黑市追踪热度上升）。`;
    } else result = '黑市报价单已销毁，未发生交易。';
  } else if (def.id === 'anomaly_whisper') {
    const ad = whisperCell.anomaly.anomalyData;
    if (choiceId === 'fortify') {
      const door = state.world.doors.find((d) => d.tx === whisperCell.doorX && d.ty === whisperCell.doorY);
      if (door) { door.maxHp += 30; door.hp = door.maxHp; door.broken = false; }
      ad.stability = Math.min(ad.maxStability, ad.stability + 1);
      result = `${whisperCell.id} 屏蔽与门禁已加固，稳定度回升。`;
    } else {
      const domain = getAnomalyDomain(ad);
      state.insights[domain] += 1;
      adjustCellStability(whisperCell, -1, '隐蔽监听异常低语');
      result = `监听获得 ${DOMAIN_META[domain]?.short || '异常'}洞察 +1（无可变现拨款），但目标稳定度下降。`;
    }
  } else if (def.id === 'research_breakthrough') {
    if (choiceId === 'publish') { const dm = ['reality','memetic','antimeme','entity'][Math.floor(Math.random()*4)]; state.insights[dm] = (state.insights[dm] || 0) + 2; result = `内部论文已发布，回收 ${DOMAIN_META[dm]?.short || '异常'}洞察 +2（研究产出不计现金）。`; }
    else {
      const domains = Object.keys(state.insights);
      const domain = domains[Math.floor(Math.random() * domains.length)];
      state.insights[domain] += 1;
      state.inventory.clues.push({ id: uid('clue'), name: '加密封存实验结论', tier: 'HE' });
      result = `机密结论已入库，${DOMAIN_META[domain]?.short || '异常'}洞察 +1。`;
    }
  } else if (def.id === 'ci_entrance_raid') {
    const airlock = getRaidAirlock(event.context.airlockId || 'south');
    if (choiceId === 'intercept') {
      const squad = spawnCiRaid({ strength: 'standard', hpRatio: 1, airlockId: airlock.id, reason: `混沌分裂者突袭（${airlock.label}）` });
      result = `已拉响防卫警报！${squad.length} 名混沌分裂者武装人员正突破【${airlock.label}】！`;
    } else if (choiceId === 'fortify_airlock') {
      const doorSet = new Set(airlock.doorTiles.map(([tx, ty]) => `${tx},${ty}`));
      state.world.doors.forEach((d) => {
        if (doorSet.has(`${d.tx},${d.ty}`) && !d.broken) {
          d.mode = 'locked';
          d.openAmt = 0;
        }
      });
      pushFx({ type: 'shockwave', x: airlock.marker.x, y: airlock.marker.y, color: '#d97b2c', maxRadius: 125, duration: 640 });
      const squad = spawnCiRaid({ strength: 'fortified', hpRatio: 0.65, airlockId: airlock.id, reason: `${airlock.label}阻绝后的残余分裂者` });
      result = `【${airlock.label}】已闭锁并重创先头部队，剩余 ${squad.length} 名重伤分裂者正在强拆门禁！`;
    } else {
      state.hume = Math.max(0.05, state.hume - 0.04);
      result = `伪造货单已投放，分裂者小队从【${airlock.label}】外廊撤离（休谟 -0.04）。`;
    }
  } else if (def.id === 'blood_moon') {
    if (choiceId === 'endure') {
      const bm = { id: uid('timed'), type: 'blood_moon', left: 28, mitigated: false, harvested: false };
      state.timedEvents.push(bm);
      eventBus.emit('bloodMoonStarted', bm);
      sound.playAlarm();
      pushFx({ type: 'shockwave', x: SITE_ANCHORS.spineCenter.x, y: SITE_ANCHORS.spineCenter.y, color: '#9e2636', maxRadius: 260, duration: 920 });
      result = '血月共振全面降临（28 秒），收容压迫大幅提升，请严防越狱！';
    } else if (choiceId === 'hume_shield') {
      state.hume = Math.min(1.0, state.hume + 0.06);
      const bm = { id: uid('timed'), type: 'blood_moon', left: 20, mitigated: true, harvested: false };
      state.timedEvents.push(bm);
      eventBus.emit('bloodMoonStarted', bm);
      pushFx({ type: 'shockwave', x: SITE_ANCHORS.spineCenter.x, y: SITE_ANCHORS.spineCenter.y, color: '#5da8ff', maxRadius: 230, duration: 820 });
      result = '已启动稳定锚过载屏蔽（休谟 +0.06），血月共振缩短至 20 秒并显著削弱。';
    } else {
      const domains = Object.keys(state.insights);
      const d1 = domains[Math.floor(Math.random() * domains.length)];
      const d2 = domains[(domains.indexOf(d1) + 1) % domains.length];
      state.insights[d1] += 1;
      state.insights[d2] += 1;
      const targetCell = getOccupiedCells().find((c) => !c.anomaly.anomalyData.breached);
      if (targetCell) adjustCellStability(targetCell, -1, '血月逆向抽样降盾');
      const bm = { id: uid('timed'), type: 'blood_moon', left: 28, mitigated: false, harvested: true };
      state.timedEvents.push(bm);
      eventBus.emit('bloodMoonStarted', bm);
      sound.playAlarm();
      result = `月相样本采集完成（${DOMAIN_META[d1]?.short || d1}/${DOMAIN_META[d2]?.short || d2} 洞察各 +1），但收容稳定度受损并进入完整血月！`;
    }
  } else if (def.id === 'goc_ultimatum') {
    if (choiceId === 'accept_strict') {
      state.timedEvents.push({ id: uid('timed'), type: 'goc_strict_inspection', left: 25 });
      result = '已接受 GOC 25 秒高压复核！期间须维持零突破、零入侵与全站稳定供电。';
    } else if (choiceId === 'formal_restitution') {
      result = '已签署外交补偿协定并支付 ₵160，GOC 质询正式撤销。';
    } else {
      state.funds = Math.max(0, state.funds - 45);
      result = '已驱逐 GOC 观察团（O5 扣罚纪律金 ₵45）；外交孤立将在下周期引来分裂者突袭！';
    }
  } else if (def.id === 'black_market_fallout') {
    if (choiceId === 'pay_settlement') {
      result = '已结清内务审计罚金与黑市尾款 ₵115，异常流水痕迹已清除。';
    } else if (choiceId === 'surrender_asset') {
      const asset = selectBlackMarketSurrenderAsset(state.inventory);
      if (asset?.kind === 'clue') {
        state.inventory.clues.shift();
        result = `已上缴【${asset.label}】抵账，黑市审计风波平息。`;
      } else if (asset?.kind === 'amnestics') {
        state.inventory.amnestics -= 1;
        result = '已上缴 1 份【A级记忆删除剂】抵账，黑市审计风波平息。';
      } else if (asset?.kind === 'mnestics') {
        state.inventory.mnestics -= 1;
        result = '已上缴 1 份【W级记忆强化剂】抵账，黑市审计风波平息。';
      } else if (asset?.kind === 'ego') {
        state.inventory.egos.shift();
        result = `已上缴闲置【${asset.label}】抵账，黑市审计风波平息。`;
      } else {
        state.funds = Math.max(0, state.funds - 85);
        const witness = getLivingStaff().find((s) => s.kind !== 'dclass') || getLivingStaff()[0];
        if (witness) commitStaffSanDamage(witness, 15, { label: 'O5 内务审查问询' });
        result = '库房无可抵账物资，强制扣除 ₵85 并对在岗外勤执行问询审查。';
      }
    } else {
      state.hume = Math.max(0.05, state.hume - 0.05);
      const squad = spawnCiRaid({ strength: 'retaliation', hpRatio: 0.9, reason: '黑市讨债武装报复突袭' });
      result = `黑市账本已焚毁（休谟 -0.05），但 ${squad.length} 名地下武装分子已从入口发动报复突袭！`;
    }
  } else if (def.id === 'whisper_echo') {
    const domains = Object.keys(state.insights);
    const domain = domains[Math.floor(Math.random() * domains.length)];
    if (choiceId === 'compile_report') {
      state.insights[domain] += 2;
      state.inventory.clues.push({ id: uid('clue'), name: '低语破译频谱简报', tier: 'HE' });
      result = `低语破译简报已归档，获 ${DOMAIN_META[domain]?.short || '异常'}洞察 +2 与 1 份机密密文。`;
    } else {
      state.insights[domain] += 2;
      const targetCell = getOccupiedCells().find((c) => !c.anomaly.anomalyData.breached);
      if (targetCell) adjustCellStability(targetCell, -1, '深挖低语源头频段');
      result = `反演声源获 ${DOMAIN_META[domain]?.short || '异常'}洞察 +2（无可变现拨款），但引发收容稳度波动。`;
    }
  } else if (def.id === 'paper_repercussion') {
    if (choiceId === 'secure_citation') {
      const dm = ['reality','memetic','antimeme','entity'][Math.floor(Math.random()*4)];
      state.insights[dm] = (state.insights[dm] || 0) + 2;
      result = `已支出 ₵45 封锁外网节点，回收 ${DOMAIN_META[dm]?.short || '异常'}洞察 +2，GOC 信誉 +1（学术产出不计现金）。`;
    } else {
      const domains = Object.keys(state.insights);
      const domain = domains[Math.floor(Math.random() * domains.length)];
      state.insights[domain] += 2;
      result = `公开答辩回收 ${DOMAIN_META[domain]?.short || '异常'}洞察 +2（不计现金），但外部情报暴露（下周期警惕分裂者突袭）。`;
    }
  }

  state.goiState = recordGoiDecision(state.goiState, def.id, choiceId, state.cycle);
  sound.playStamp();
  finishActiveEvent(result);
}

function promoteQueuedEvent(index) {
  const idx = Number(index);
  if (!Number.isInteger(idx) || idx < 0 || idx >= state.eventQueue.length) return;
  const [picked] = state.eventQueue.splice(idx, 1);
  if (state.activeEvent) state.eventQueue.splice(idx, 0, state.activeEvent);
  state.activeEvent = picked;
  sound.playClick();
  renderEventDesk();
  scheduleSave();
}

function dismissActiveEvent() {
  if (!state.activeEvent) return;
  const def = getEventDef(state.activeEvent.defId);
  if (!def?.dismissible) return;
  sound.playClick();
  finishActiveEvent(`已搁置/驳回【${def.title}】，未支付或领取相关配额。`);
}

function stepTimedEvents(simDt) {
  for (const timed of [...state.timedEvents]) {
    timed.left -= simDt;
    if (timed.left > 0) continue;
    state.timedEvents = state.timedEvents.filter((e) => e.id !== timed.id);
    if (timed.type === 'blackout') {
      (timed.generatorStates || []).forEach((saved) => {
        const gen = state.world.objects.find((o) => o.id === saved.id);
        if (gen?.eventOfflineId === timed.id) {
          if (gen.damaged) { gen.hp = saved.hp; gen.damaged = false; }
          delete gen.eventOfflineId;
        }
      });
      recomputePowerGrid(state.world);
      appendEventLog('区域供电检修', '检修倒计时结束，发电机与区域供电已恢复。');
      pushTicker('[供电恢复] 区域检修完成，远程闸与力场重新上线。', 'good');
    } else if (timed.type === 'inspection') {
      const safe = state.breaches.length === 0
        && state.raiders.length === 0
        && getOccupiedCells().every((c) => isContainmentCellOperational(state.world, c));
      state.goiState = recordGocInspectionOutcome(state.goiState, safe, state.cycle, { strict: false });
      if (safe) {
        const dm = ['reality','entity'][Math.floor(Math.random()*2)];
        state.insights[dm] = (state.insights[dm] || 0) + 2;
        appendEventLog('GOC 稽查', `站点通过安全核查，回收 ${DOMAIN_META[dm]?.short || dm}洞察 +2（合作情报配额，不计现金）。`);
        pushTicker(`[GOC 稽查通过] 安全记录合格，${DOMAIN_META[dm]?.short || dm}洞察 +2。`, 'good');
      } else {
        state.funds = Math.max(0, state.funds - 60);
        const cell = getOccupiedCells()[0];
        if (cell) adjustCellStability(cell, -1, 'GOC 稽查问责');
        appendEventLog('GOC 稽查', '安全核查未通过，罚款 ₵60；GOC 上层将在后续周期发来二次通牒。');
        pushTicker('[GOC 稽查问责] 站点存在突破、入侵或失效收容室，罚款 ₵60（已触发后续二次巡检预警）。', 'warn');
      }
    } else if (timed.type === 'goc_strict_inspection') {
      const powerOk = !state.world.objects.some((o) => o.type === 'generator' && o.damaged);
      const safe = state.breaches.length === 0
        && state.raiders.length === 0
        && powerOk
        && getOccupiedCells().every((c) => isContainmentCellOperational(state.world, c));
      state.goiState = recordGocInspectionOutcome(state.goiState, safe, state.cycle, { strict: true });
      if (safe) {
        const domain = Math.random() < 0.5 ? 'reality' : 'entity';
        state.insights[domain] = (state.insights[domain] || 0) + 3;
        sound.playReveal('WAW');
        appendEventLog('GOC 高压复核', `通过最终复核，回收 ${DOMAIN_META[domain]?.short || domain}洞察 +3（外交情报配额，不计现金）。`);
        pushTicker(`[GOC 复核通过] 站点安全评级恢复，${DOMAIN_META[domain]?.short || domain}洞察 +3！`, 'good');
      } else {
        state.funds = Math.max(0, state.funds - 110);
        state.hume = Math.max(0.05, state.hume - 0.08);
        getOccupiedCells().filter((c) => !c.anomaly.anomalyData.breached).slice(0, 2).forEach((cell) => {
          adjustCellStability(cell, -1, 'GOC 最终通牒制裁');
        });
        sound.playAlarm();
        appendEventLog('GOC 高压复核', '高压复核失败，重罚 ₵110、休谟 -0.08 并引发收容动荡。');
        pushTicker('[GOC 复核失败 -₵110] 站点未能维持安全基线，遭到重罚与收容震荡！', 'warn');
      }
    } else if (timed.type === 'blood_moon') {
      // #39: no cash from events. A survived blood moon yields observation insight only.
      let insightNote = '';
      const gain = timed.mitigated ? 1 : 2;
      if (!timed.mitigated) {
        const domains = Object.keys(state.insights);
        const domain = domains[Math.floor(Math.random() * domains.length)];
        state.insights[domain] += gain;
        insightNote = `，回收 ${DOMAIN_META[domain]?.short || domain}洞察 +${gain}`;
      }
      eventBus.emit('bloodMoonEnded', { timed, stipend: 0 });
      sound.playUnlock();
      appendEventLog('血月异常共振', `猩红月相退去（无拨款），${insightNote || '观测平稳'}。`);
      pushTicker(`[血月退散] 站点渡过猩红月相共振${insightNote}！`, 'good');
    }
    eventBus.emit('siteTimedEventResolved', timed);
    updateHUD();
    scheduleSave();
  }
}

function getEventMarkers() {
  const markers = [];
  if (state.activeEvent?.defId === 'anomaly_whisper') {
    const cell = state.world.cells.find((c) => c.id === state.activeEvent.context.cellId);
    if (cell?.anomaly?.id === state.activeEvent.context.anomalyId) markers.push({ id: state.activeEvent.uid, x: cell.doorX + 0.5, y: cell.doorY + 0.5, label: '低语来源', tone: 'amber' });
  } else if (state.activeEvent?.defId === 'ci_entrance_raid') {
    const airlock = getRaidAirlock(state.activeEvent.context.airlockId || 'south');
    markers.push({ id: state.activeEvent.uid, x: airlock.marker.x, y: airlock.marker.y, label: `突袭预警：${airlock.label}`, tone: 'danger' });
  }
  state.timedEvents.forEach((timed) => {
    if (timed.type === 'blackout') {
      const gen = state.world.objects.find((o) => o.id === timed.generatorStates?.[0]?.id);
      markers.push({ id: timed.id, x: gen ? gen.tx + 0.5 : SITE_ANCHORS.entranceSpawn.x, y: gen ? gen.ty + 0.5 : SITE_ANCHORS.entranceSpawn.y, label: '供电检修', tone: 'amber' });
    } else if (timed.type === 'inspection' || timed.type === 'goc_strict_inspection') {
      markers.push({ id: timed.id, x: SITE_ANCHORS.entranceSpawn.x, y: SITE_ANCHORS.entranceSpawn.y - 1.2, label: timed.type === 'goc_strict_inspection' ? 'GOC 高压复核' : 'GOC 稽查', tone: 'goc' });
    } else if (timed.type === 'blood_moon') {
      markers.push({ id: timed.id, x: SITE_ANCHORS.spineCenter.x, y: SITE_ANCHORS.spineCenter.y, label: timed.mitigated ? '血月(屏蔽中)' : '血月共振', tone: 'crimson' });
    }
  });
  if (state.raiders.length > 0) {
    markers.push({ id: 'ci-raid-marker', x: state.raiders[0].x, y: state.raiders[0].y, label: `分裂者入侵×${state.raiders.length}`, tone: 'danger' });
  }
  if (state.transfer) markers.push({ id: state.transfer.id, x: state.transfer.anomaly.x, y: state.transfer.anomaly.y, label: '异常押运', tone: 'amber' });
  return markers;
}

function spawnCiRaid({ strength = 'standard', hpRatio = 1, airlockId = null, reason = '混沌分裂者入口突袭' } = {}) {
  const resolvedAirlockId = airlockId || pickRaidAirlockId();
  const airlock = getRaidAirlock(resolvedAirlockId);
  const waveId = uid('raid');
  const raidMods = resolveRaidDifficulty(state.difficulty);
  const squad = createCiRaidSquad({
    cycle: state.cycle,
    strength,
    hpRatio,
    airlockId: airlock.id,
    waveId,
    idFactory: (index) => `${waveId}-${index + 1}`,
    extraRoles: raidMods.extraRoles,
    hpMult: raidMods.hpMult,
  });
  // M5: raids breach the surface gates and have to come down the main shaft.
  const gate = getSurfaceGate(airlock.id);
  squad.forEach((raider, index) => {
    ensureEntityFloor(raider);
    raider.floor = FLOOR_G0;
    raider.x = gate.x + ((index % 3) - 1) * 0.8;
    raider.y = gate.y + Math.floor(index / 3) * 0.8;
    raider.angle = gate.angle;
    raider.airlockLabel = gate.label;
  });
  state.raiders.push(...squad);
  sound.playAlarm();
  pushFx({ type: 'shockwave', x: gate.x, y: gate.y, color: '#d9483b', maxRadius: 135, duration: 720 });
  pushTicker(`[入侵警报 · ${reason}] ${squad.length} 名混沌分裂者已从【${gate.label}】攻入地表，正经主竖井下潜！点击敌军或拍下【紧急封锁】拦截！`, 'warn');
  eventBus.emit('goiRaidStarted', { waveId, count: squad.length, strength, airlockId: airlock.id, reason });
  updateHUD();
  scheduleSave();
  return squad;
}

function dispatchCombatToRaider(raiderId, explicitStaffId = null) {
  const raider = state.raiders.find((r) => r.id === raiderId);
  if (!raider) return;
  if (explicitStaffId && state.staff.find((s) => s.id === explicitStaffId)?.kind === 'engineer') {
    pushTicker('工程师不参与武装迎击，请派遣特工、MTF 或 D 级人员。', 'info');
    return;
  }

  const rank = (s) => (s.kind === 'mtf' ? 100 : s.equippedEgo ? 85 : s.kind === 'agent' ? 60 : 25);
  const units = explicitStaffId
    ? state.staff.filter((s) => s.id === explicitStaffId && isActiveStaff(s))
    : state.staff.filter((s) => isActiveStaff(s) && s.kind !== 'engineer' && !isDclass(s) && !s.targetBreachId && !s.targetRaiderId)
        .sort((a, b) => rank(b) - rank(a))
        .slice(0, 2);

  if (units.length === 0) {
    pushTicker('无可用防卫人员！可在【编制征召】紧急增援或释放空闲特工。', 'warn');
    return;
  }

  const dclassUnits = units.filter(isDclass);
  if (dclassUnits.length > 0) {
    const need = escortNeedFor('special') * dclassUnits.length;
    if (pickEscorts(state.staff, need, null).length < need) {
      pushTicker(`[D 级监管] 镇压任务需要为每名 D 级人员配备 ${escortNeedFor('special')} 名监视人员，当前人数不足，任务已拒绝。`, 'warn');
      return;
    }
  }

  let dispatched = 0;
  units.forEach((u) => {
    if (isDclass(u)) assignEscorts(u, 'special');
    if (u.escortTargetId) releaseEscortDuty(u);
    const p = findFloorPath(u, Math.floor(raider.x), Math.floor(raider.y), { goalFloor: isFloorId(raider.floor) ? raider.floor : FLOOR_B1, actorKind: 'staff' });
    if (p) {
      releaseStaffConstructionJob(u);
      u.path = p;
      u.state = 'moving';
      u.targetRaiderId = raider.id;
      u.targetBreachId = null;
      u.targetCellId = null;
      u.targetBedId = null;
      u.patrol = null;
      u.patrolMoving = false;
      dispatched += 1;
    }
  });
  if (dispatched > 0) {
    state.combatBlockInfo = null;
    sound.playStamp();
    pushTicker(`[反突袭出警] 已派遣 ${dispatched} 名外勤迎击【${raider.name}】！`, 'warn');
    renderContextPill();
  } else {
    const blockedDoors = [];
    const seenIds = new Set();
    units.forEach((u) => {
      findBlockingLockedDoors(state.world, u.x, u.y, Math.floor(raider.x), Math.floor(raider.y), isOnFloor(u, FLOOR_B1) && isOnFloor(raider, FLOOR_B1) ? {} : { portalContext: getPortalContext(isFloorId(u.floor) ? u.floor : FLOOR_B1, isFloorId(raider.floor) ? raider.floor : FLOOR_B1) }).forEach((d) => {
        if (!seenIds.has(d.id)) { seenIds.add(d.id); blockedDoors.push(d); }
      });
    });
    state.combatBlockInfo = blockedDoors.length
      ? { targetKind: 'raider', targetId: raider.id, doorIds: blockedDoors.map((d) => d.id) }
      : null;
    renderContextPill();
    pushTicker(blockedDoors.length
      ? '迎击路线被封锁门阻挡！请点击顶部警报条【临时放行阻挡门 (10s)】或手动点击门禁放行！'
      : '暂无可达迎击路线！请检查防卫编制或入口走廊连通性。', 'warn');
  }
}

function engageRaiderCombat(st, raider, simDt) {
  const techMods = getCurrentTechMods();
  const morale = computeStaffMorale(st);
  if (st.attackCd <= 0) {
    st.attackCd = 0.38;
    pushFx({
      type: 'beam',
      x1: st.x, y1: st.y, x2: raider.x, y2: raider.y,
      color: st.kind === 'mtf' ? '#68e8f5' : st.equippedEgo ? '#f1c253' : '#f4d9a6',
      width: st.kind === 'mtf' ? 3.0 : 2.1,
      duration: 210,
    });
  }

  let dps = 22 * morale.dpsMult;
  let hpDps = (raider.sanDps || 11) * 0.95;
  let sanDps = (raider.sanDps || 11) * 0.45;
  if (st.kind === 'mtf') { dps = 38 * morale.dpsMult; hpDps = techMods.mtfImmuneCasualty ? 4 : 7; sanDps = 2.5; }
  else if (st.equippedEgo) { dps = 30 * morale.dpsMult; hpDps = 6.5; sanDps = 3; }
  else if (st.kind === 'dclass') { dps = 14 * morale.dpsMult; hpDps = 13; sanDps = 8; raider.pinned = true; }
  if (isTileUnderCCTV(raider.x, raider.y)) dps *= isSecurityManned(state.world, state.staff) ? 1.3 : 1.2;

  raider.hp = Math.max(0, raider.hp - dps * simDt);
  const physOutcome = commitStaffPhysicalDamage(st, hpDps * simDt, { combat: true, highRisk: false, label: `${raider.name} 交火` });
  if (physOutcome !== 'active') return;
  const sanOutcome = commitStaffSanDamage(st, sanDps * simDt, { combat: true, highRisk: false, label: `${raider.name} 交火` });
  if (sanOutcome !== 'active') return;

  if (raider.hp <= 0) {
    completeRaiderDefeat(raider);
  }
}

function completeRaiderDefeat(raider) {
  state.raiders = state.raiders.filter((r) => r.id !== raider.id);
  state.staff.forEach((s) => {
    if (s.targetRaiderId === raider.id) {
      s.targetRaiderId = null;
      s.path = [];
      if (s.state === 'moving') s.state = 'idle';
    }
  });
  const bloodMoon = getBloodMoonModifiers(state.timedEvents);
  const killBounty = Math.round(35 * bloodMoon.suppressBonusMult);
  state.funds += killBounty;
  pushFx({ type: 'shockwave', x: raider.x, y: raider.y, color: '#f1c253', maxRadius: 68, duration: 420 });

  const waveRemaining = state.raiders.some((r) => r.waveId === raider.waveId);
  if (!waveRemaining) {
    const waveBonus = Math.round(50 * (getCurrentTechMods().breachBonusMult || 1));
    const domain = Math.random() < 0.5 ? 'entity' : 'reality';
    state.funds += waveBonus;
    state.insights[domain] += 1;
    state.goiState = normalizeGoiState({
      ...state.goiState,
      ciRaidsRepelled: (state.goiState?.ciRaidsRepelled || 0) + 1,
    });
    sound.playReveal('WAW');
    appendEventLog('击退分裂者突袭', `成功全歼入侵小队，缴获装备赏金 +₵${killBounty + waveBonus} 与 ${DOMAIN_META[domain]?.short || domain}洞察 +1。`);
    pushTicker(`[突袭瓦解 +₵${killBounty + waveBonus}] 混沌分裂者小队已被全歼，回收 ${DOMAIN_META[domain]?.short || domain}洞察 +1！`, 'good');
    eventBus.emit('goiRaidRepelled', { waveId: raider.waveId, bounty: killBounty + waveBonus, domain });
  } else {
    sound.playUnlock();
    pushTicker(`[击溃入侵者 +₵${killBounty}] ${raider.name} 已被制服！剩余 ${state.raiders.length} 名敌人。`, 'good');
  }
  updateHUD();
  scheduleSave();
}

function stepRaidersAI(simDt) {
  if (state.raiders.length === 0 || state.gameOver) return;
  const world = state.world;
  const bloodMoon = getBloodMoonModifiers(state.timedEvents);

  for (const raider of [...state.raiders]) {
    if (state.gameOver) break;
    raider.stunLeft = Math.max(0, (raider.stunLeft || 0) - simDt);
    raider.repathCd = Math.max(0, (raider.repathCd || 0) - simDt);
    raider.sparkCd = Math.max(0, (raider.sparkCd || 0) - simDt);
    raider.attackCd = Math.max(0, (raider.attackCd || 0) - simDt);
    raider.abilityCd = (raider.abilityCd ?? 3) - simDt;
    if (raider.stunLeft > 0) continue;

    if ((!raider.path || raider.path.length === 0) && raider.repathCd <= 0) {
      raider.repathCd = 2.0;
      let goal = { tx: Math.floor(SITE_ANCHORS.spineCenter.x), ty: Math.floor(SITE_ANCHORS.spineCenter.y) };
      let goalFloor = FLOOR_B1;
      if (raider.role === 'saboteur') {
        const targetObj = world.objects.find((o) => o.type === 'generator' && !o.damaged)
          || world.objects.find((o) => (o.type === 'sra' || o.type === 'faraday') && !o.damaged);
        if (targetObj) goal = { tx: targetObj.tx, ty: targetObj.ty };
      } else if (raider.role === 'breacher') {
        const targetCell = getOccupiedCells().find((c) => !c.anomaly.anomalyData.breached);
        if (targetCell) goal = { tx: targetCell.doorX, ty: targetCell.doorY };
      } else {
        // Prefer defenders on this floor; otherwise chase the nearest one through the shaft.
        const raiderFloor = isFloorId(raider.floor) ? raider.floor : FLOOR_B1;
        const byDistance = (a, b) => Math.hypot(a.x - raider.x, a.y - raider.y) - Math.hypot(b.x - raider.x, b.y - raider.y);
        const defenders = getLivingStaff().filter((s) => s.kind !== 'engineer').sort(byDistance);
        const prey = defenders.find((s) => isOnFloor(s, raiderFloor)) || defenders[0];
        if (prey) {
          goal = { tx: Math.floor(prey.x), ty: Math.floor(prey.y) };
          goalFloor = isFloorId(prey.floor) ? prey.floor : FLOOR_B1;
        }
      }
      raider.path = findFloorPath(raider, goal.tx, goal.ty, { goalFloor, actorKind: 'breach', allowBashDoors: true }) || [];
    }

    if (raider.path && raider.path.length > 0) {
      const wp = raider.path[0];
      const raiderFloor = isFloorId(raider.floor) ? raider.floor : FLOOR_B1;
      if (wp.viaPortal || (wp.floor && wp.floor !== raiderFloor)) {
        raider.floor = wp.floor || raiderFloor;
        raider.x = wp.tx + 0.5;
        raider.y = wp.ty + 0.5;
        raider.path.shift();
        continue;
      }
      const raiderWorld = getFloorWorld(raiderFloor);
      const door = getDoorAt(raiderWorld, wp.tx, wp.ty);
      if (door && isDoorBlocking(raiderWorld, door, 'breach')) {
        const dps = (raider.doorDps || 32) * bloodMoon.breachDoorDpsMult;
        door.hp = Math.max(0, door.hp - dps * simDt);
        if (raider.sparkCd <= 0) {
          raider.sparkCd = 0.45;
          pushFx({ type: 'sparks', x: door.tx + 0.5, y: door.ty + 0.5, duration: 360 });
        }
        if (door.hp <= 0) {
          door.broken = true;
          door.openAmt = 1;
          sound.playAlarm();
          pushTicker(`[气闸/门禁爆破!] ${raider.name} 炸毁了 ${door.label || '安保门'} 强行闯入！`, 'warn');
        }
      } else {
        const gx = wp.tx + 0.5;
        const gy = wp.ty + 0.5;
        const dx = gx - raider.x;
        const dy = gy - raider.y;
        const dist = Math.hypot(dx, dy);
        const spd = raider.pinned ? 0.55 : (raider.speed || 2.5);
        raider.pinned = false;
        if (dist > 0.08) {
          raider.angle = Math.atan2(dy, dx);
          const step = Math.min(dist, spd * simDt);
          raider.x += (dx / dist) * step;
          raider.y += (dy / dist) * step;
        } else {
          raider.x = gx;
          raider.y = gy;
          raider.path.shift();
        }
      }
    }

    if (raider.abilityCd <= 0) {
      raider.abilityCd = 3.6;
      if (raider.role === 'saboteur') {
        const obj = isOnFloor(raider, FLOOR_B1)
          ? world.objects.find((o) => (o.type === 'generator' || o.type === 'sra' || o.type === 'faraday')
            && !o.damaged && Math.hypot(o.tx + 0.5 - raider.x, o.ty + 0.5 - raider.y) <= 2.2)
          : null;
        if (obj) {
          obj.hp = Math.max(0, (obj.hp ?? obj.maxHp) - 55);
          obj.damaged = obj.hp <= 0;
          pushFx({ type: 'sparks', x: obj.tx + 0.5, y: obj.ty + 0.5, duration: 480 });
          if (obj.damaged) {
            delete obj.eventOfflineId;
            recomputePowerGrid(world);
            sound.playAlarm();
            pushTicker(`[分裂者破坏!] ${raider.name} 炸毁了【${OBJECT_SPECS[obj.type]?.name}】！`, 'warn');
          } else {
            sound.playClick();
            pushTicker(`[设备遭袭] ${raider.name} 破坏【${OBJECT_SPECS[obj.type]?.name}】（${Math.ceil(obj.hp)}/${obj.maxHp}）！`, 'warn');
          }
          updateHUD();
          continue;
        }
      }
      if (raider.role === 'breacher') {
        const nearCell = isOnFloor(raider, FLOOR_B1) ? getOccupiedCells().find((c) => !c.anomaly.anomalyData.breached
          && (c.chainCooldown || 0) <= 0
          && Math.hypot(c.doorX + 0.5 - raider.x, c.doorY + 0.5 - raider.y) <= 1.8) : null;
        if (nearCell) {
          nearCell.chainCooldown = 14;
          pushFx({ type: 'sparks', x: nearCell.doorX + 0.5, y: nearCell.doorY + 0.5, duration: 460 });
          pushTicker(`[收容撬门!] ${raider.name} 正在强拆 ${nearCell.id} 门锁企图释放异常！`, 'warn');
          adjustCellStability(nearCell, -1, '混沌分裂者强拆收容门');
          continue;
        }
      }
      const nearStaff = getLivingStaff()
        .filter((s) => onSameFloor(s, raider) && Math.hypot(s.x - raider.x, s.y - raider.y) <= 2.8
          && hasBreachLineOfSight(getFloorWorld(raider.floor), raider.x, raider.y, s.x, s.y))
        .sort((a, b) => Math.hypot(a.x - raider.x, a.y - raider.y) - Math.hypot(b.x - raider.x, b.y - raider.y))[0];
      if (nearStaff) {
        raider.angle = Math.atan2(nearStaff.y - raider.y, nearStaff.x - raider.x);
        pushFx({ type: 'beam', x1: raider.x, y1: raider.y, x2: nearStaff.x, y2: nearStaff.y, color: '#e5484d', width: 2.2, duration: 220 });
        commitStaffSanDamage(nearStaff, 10, { combat: true, highRisk: false, label: `${raider.name} 火力压制` });
      }
    }
  }
}

let goiEventBusBound = false;
function registerGoiEventBusHooks() {
  if (goiEventBusBound) return;
  goiEventBusBound = true;
  eventBus.on('cycleSettled', ({ cycle }) => {
    if (state.gameOver) return;
    const excludedIds = [state.activeEvent?.defId, ...state.eventQueue.map((e) => e.defId)].filter(Boolean);
    const { goiState, followup } = popDueGoiFollowup(state.goiState, cycle, excludedIds);
    state.goiState = goiState;
    if (followup) {
      queueRandomEvent(followup.defId, false, followup.context);
    } else {
      queueRandomEvent();
    }
  });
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
  if (explicitStaffId && state.staff.find((s) => s.id === explicitStaffId)?.kind === 'engineer') {
    pushTicker('工程师负责施工队列，不能执行异常巡检。', 'info');
    return;
  }
  if (state.staff.some((s) => s.targetCellId === cellId && isActiveStaff(s))) {
    pushTicker(`已有外勤正在前往或巡检 ${cell.id}。`, 'info');
    return;
  }

  let worker = explicitStaffId
    ? state.staff.find((s) => s.id === explicitStaffId && s.state !== 'dead')
    : state.staff
        .filter((s) => s.state === 'idle' && s.kind !== 'engineer')
        .sort((a, b) => (b.kind === 'agent' ? 50 : 20) + b.san - ((a.kind === 'agent' ? 50 : 20) + a.san))[0];

  if (!worker) {
    pushTicker('当前暂无空闲外勤！可在底部【编制征召】增派特工或 D级人员。', 'warn');
    return;
  }

  if (isDclass(worker) && !assignEscorts(worker, 'special')) return;
  if (worker.escortTargetId) releaseEscortDuty(worker);
  const cc = cellCenter(cell);
  const path = findFloorPath(worker, Math.floor(cc.x), Math.floor(cc.y), { actorKind: 'staff' });
  if (!path) {
    pushTicker(`${worker.name} 无法进入 ${cell.id}（请检查沿途门禁或紧急封锁状态）！`, 'warn');
    return;
  }
  releaseStaffConstructionJob(worker);
  worker.path = path;
  worker.state = 'moving';
  worker.targetCellId = cell.id;
  worker.targetBreachId = null;
  worker.targetRaiderId = null;
  worker.targetBedId = null;
  worker.patrol = null;
  worker.patrolMoving = false;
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
  if (explicitStaffId && state.staff.find((s) => s.id === explicitStaffId)?.kind === 'engineer') {
    pushTicker('工程师不参与镇压，请派遣特工、MTF 或 D 级人员。', 'info');
    return;
  }

  const rank = (s) => (s.kind === 'mtf' ? 100 : s.equippedEgo ? 85 : s.kind === 'agent' ? 60 : 25);
  const units = explicitStaffId
    ? state.staff.filter((s) => s.id === explicitStaffId && isActiveStaff(s))
    : state.staff.filter((s) => isActiveStaff(s) && s.kind !== 'engineer' && !isDclass(s) && !s.targetBreachId).sort((a, b) => rank(b) - rank(a)).slice(0, 2);

  if (units.length === 0) {
    pushTicker('无可用作战人员！请在【编制征召】紧急增援！', 'warn');
    return;
  }

  const dclassUnits = units.filter(isDclass);
  if (dclassUnits.length > 0) {
    const need = escortNeedFor('special') * dclassUnits.length;
    if (pickEscorts(state.staff, need, null).length < need) {
      pushTicker(`[D 级监管] 镇压任务需要为每名 D 级人员配备 ${escortNeedFor('special')} 名监视人员，当前人数不足，任务已拒绝。`, 'warn');
      return;
    }
  }

  let dispatched = 0;
  units.forEach((u) => {
    if (isDclass(u)) assignEscorts(u, 'special');
    if (u.escortTargetId) releaseEscortDuty(u);
    const p = findFloorPath(u, Math.floor(anom.x), Math.floor(anom.y), { goalFloor: isFloorId(br.floor) ? br.floor : FLOOR_B1, actorKind: 'staff' });
    if (p) {
      releaseStaffConstructionJob(u);
      u.path = p;
      u.state = 'moving';
      u.targetBreachId = br.id;
      u.targetRaiderId = null;
      u.targetCellId = null;
      u.targetBedId = null;
      u.patrol = null;
      u.patrolMoving = false;
      dispatched += 1;
    }
  });
  if (dispatched > 0) {
    state.combatBlockInfo = null;
    sound.playStamp();
    pushTicker(`[紧急出警] 已派遣 ${dispatched} 名外勤沿走廊包抄【${br.shortName}】！`, 'warn');
    renderContextPill();
  } else {
    const blockedDoors = [];
    const seenIds = new Set();
    units.forEach((u) => {
      findBlockingLockedDoors(state.world, u.x, u.y, Math.floor(anom.x), Math.floor(anom.y), isOnFloor(u, FLOOR_B1) && isOnFloor(br, FLOOR_B1) ? {} : { portalContext: getPortalContext(isFloorId(u.floor) ? u.floor : FLOOR_B1, isFloorId(br.floor) ? br.floor : FLOOR_B1) }).forEach((d) => {
        if (!seenIds.has(d.id)) { seenIds.add(d.id); blockedDoors.push(d); }
      });
    });
    state.combatBlockInfo = blockedDoors.length
      ? { targetKind: 'breach', targetId: br.id, doorIds: blockedDoors.map((d) => d.id) }
      : null;
    renderContextPill();
    pushTicker(blockedDoors.length
      ? '增援路线被封锁门阻挡！请点击顶部警报条【临时放行阻挡门 (10s)】放进镇压人员！'
      : '暂无可达镇压路线！请检查门禁与走廊连通状态。', 'warn');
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
    floor: DEFAULT_FLOOR,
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
  // #42: mass breaches no longer trigger an O5 nuke wipe; the site fights on.
  updateHUD();
  scheduleSave();
}

function stepDoorsAnimation(simDt) {
  const world = state.world;
  world.doors.forEach((door) => {
    if ((door.tempUnlockLeft || 0) > 0) {
      door.tempUnlockLeft = Math.max(0, door.tempUnlockLeft - simDt);
    }
    if (door.broken) { door.openAmt = 1; return; }
    const cx = door.tx + 0.5;
    const cy = door.ty + 0.5;
    const staffNear = !isDoorBlocking(world, door, 'staff') && getLivingStaff().some((s) => isOnFloor(s, FLOOR_B1) && Math.hypot(s.x - cx, s.y - cy) < 1.35);
    const desired = door.mode === 'open' || (door.type === 'remote' && !door.powered) || staffNear ? 1 : 0;
    const diff = desired - door.openAmt;
    if (Math.abs(diff) > 0.01) {
      door.openAmt = Math.max(0, Math.min(1, door.openAmt + Math.sign(diff) * Math.min(Math.abs(diff), 4.2 * simDt)));
    }
  });
}


/* How many stranded/unreachable queued jobs one engineer probes per tick before giving up
   (keeps a large drag-painted excavation queue from costing a pathfind storm every frame). */
const CONSTRUCTION_SCAN_LIMIT = 24;
/* Cooldown applied to a queued job that is currently unreachable, so the frontier can grow
   (neighbouring tiles excavated) before we waste another pathfind on it. */
const CONSTRUCTION_STRAND_COOLDOWN = 0.9;

function tryAssignReachableJob(st) {
  /* Pick the first queued job the engineer can actually path to right now. Jobs that are
     currently unreachable (bedrock with no walkable neighbour yet) are skipped and cooldown-
     flagged, so as the excavation frontier advances outward they get re-evaluated and picked
     up automatically — this is what lets a multi-tile excavation 'roll' from the edge inward. */
  const options = isOnFloor(st, FLOOR_B1) ? {} : { portalContext: getPortalContext(st.floor, FLOOR_B1) };
  const now = state.simulationTime;
  let scanned = 0;
  for (const job of state.constructionJobs) {
    if (job.status !== 'queued') continue;
    if ((job.retryAt || 0) > now) continue;
    if (scanned >= CONSTRUCTION_SCAN_LIMIT) break;
    scanned += 1;
    const path = findConstructionPath(state.world, st, job, options);
    if (!path) {
      job.retryAt = now + CONSTRUCTION_STRAND_COOLDOWN;
      continue;
    }
    job.status = 'assigned';
    job.assignedStaffId = st.id;
    st.targetJobId = job.id;
    st.path = path;
    st.state = 'moving';
    st.targetCellId = null;
    st.targetBreachId = null;
    st.targetRaiderId = null;
    st.targetBedId = null;
    st.patrol = null;
    st.patrolMoving = false;
    return true;
  }
  return false;
}

function assignEngineerConstruction(st) {
  if (st.kind !== 'engineer' || !isActiveStaff(st)) return false;
  let job = st.targetJobId ? state.constructionJobs.find((j) => j.id === st.targetJobId) : null;
  if (st.targetJobId && !job) {
    st.targetJobId = null;
    if (st.state === 'building') st.state = 'idle';
  }
  if (!job) {
    if (st.state !== 'idle') return false;
    return tryAssignReachableJob(st);
  }
  if (st.state !== 'idle') return true;
  if ((job.retryAt || 0) > state.simulationTime) return true;

  const path = findConstructionPath(state.world, st, job, isOnFloor(st, FLOOR_B1) ? {} : { portalContext: getPortalContext(st.floor, FLOOR_B1) });
  if (!path) {
    /* This job went unreachable (e.g. its access corridor was walled off, or it was queued
       ahead of the tiles that connect it). Release it back to the shared queue with a short
       cooldown so another engineer / a later moment can retry, and immediately try a job that
       is reachable right now instead of stubbornly re-pathing into rock. */
    job.status = 'queued';
    job.assignedStaffId = null;
    job.retryAt = state.simulationTime + CONSTRUCTION_STRAND_COOLDOWN;
    st.targetJobId = null;
    return tryAssignReachableJob(st);
  }
  st.path = path;
  st.state = 'moving';
  st.targetCellId = null;
  st.targetBreachId = null;
  st.targetRaiderId = null;
  st.targetBedId = null;
  st.patrol = null;
  st.patrolMoving = false;
  return true;
}

function completeStaffConstruction(st, job) {
  const result = applyConstructionJob(state.world, job);
  state.constructionJobs = state.constructionJobs.filter((j) => j.id !== job.id);
  st.targetJobId = null;
  st.state = 'idle';
  st.path = [];
  st.workElapsed = 0;
  st.buildFxCd = 0;

  if (!result.ok) {
    state.funds += job.cost;
    pushTicker(`[施工撤单 +₵${job.cost}] ${job.label}因现场状态变化无法竣工，已全额退款。`, 'warn');
  } else {
    if (result.affectsContainment) warnContainmentAccessLostAt(job.tx, job.ty);
    sound.playStamp();
    pushFx({ type: 'sparks', x: job.tx + 0.5, y: job.ty + 0.5, duration: 520 });
    pushFx({ type: 'floatText', x: job.tx + 0.5, y: job.ty + 0.5, text: '竣工' });
    pushTicker(`[施工竣工 #${String(job.seq).padStart(2, '0')}] ${st.name}完成【${job.label}】${result.needsPower ? '，请检查供电连接' : ''}。`, 'good');
  }
  updateHUD();
  scheduleSave();
}

function stepStaffConstruction(st, simDt) {
  const job = state.constructionJobs.find((j) => j.id === st.targetJobId);
  if (!job) {
    st.targetJobId = null;
    st.state = 'idle';
    return;
  }
  st.angle = Math.atan2(job.ty + 0.5 - st.y, job.tx + 0.5 - st.x);
  job.elapsed = Math.min(job.duration, job.elapsed + simDt);
  st.workElapsed = job.elapsed;
  st.workDuration = job.duration;
  st.buildFxCd = Math.max(0, (st.buildFxCd || 0) - simDt);
  if (st.buildFxCd === 0) {
    pushFx({ type: 'sparks', x: job.tx + 0.5, y: job.ty + 0.5, duration: 260 });
    st.buildFxCd = 0.42;
  }
  if (job.elapsed >= job.duration) completeStaffConstruction(st, job);
}

function stepStaffAI(simDt) {
  const world = state.world;
  const techMods = getCurrentTechMods();

  state.staff.forEach((st) => {
    if (!isActiveStaff(st)) return;
    if (st.attackCd > 0) st.attackCd = Math.max(0, st.attackCd - simDt);
    if (st.escortTargetId) stepEscort(st);
    if (isDclass(st)) {
      // Lockdown: every inmate goes back to the cell, whatever they were doing.
      if (state.world.lockdown && st.state !== 'confined' && !st.returning) {
        releaseEscorts(st);
        sendDclassToCell(st, 'lockdown');
      }
      if (st.state === 'resting' || st.state === 'manning' || st.state === 'researching' || st.state === 'building') {
        // Inmates have no beds, stations or construction work: walk them back instead.
        finishStaffTask(st);
        return;
      }
      if (st.state === 'confined') {
        // Cell time: slow recovery, no autonomy, no wandering.
        const vital = ensureStaffVitals(st);
        st.maxHp = vital.maxHp;
        st.hp = Math.min(vital.maxHp, vital.hp + DCLASS_CELL_RECOVERY.hpPerSec * simDt);
        st.san = Math.min(st.maxSan, st.san + DCLASS_CELL_RECOVERY.sanPerSec * simDt);
        return;
      }
    }
    if (st.escortTargetId && st.state !== 'moving') return; // standing guard: no autonomy, no wandering
    // B1-only work states cannot run on the surface; drop them so the unit can be ordered again.
    if (!isOnFloor(st, FLOOR_B1) && (st.state === 'resting' || st.state === 'manning' || st.state === 'researching' || st.state === 'fieldwork' || st.state === 'building')) {
      if (st.targetJobId) releaseStaffConstructionJob(st);
      st.state = 'idle';
      st.targetBedId = null;
      st.targetCellId = null;
      st.targetRoomId = null;
      st.targetStationId = null;
    }

    // Resting in Psych Ward Bed (+30% speed inside an operational Medical room!)
    if (st.state === 'resting') {
      const room = getRoomAt(world, Math.floor(st.x), Math.floor(st.y));
      const medBonus = room?.type === 'medical' && evaluateRoomStatus(world, room, state.staff).operational ? 1.3 : 1;
      const rate = (techMods.restRatePerSec || 15) * medBonus;
      const vital = ensureStaffVitals(st);
      st.maxHp = vital.maxHp;
      st.hp = Math.min(vital.maxHp, vital.hp + rate * 1.1 * simDt);
      st.san = Math.min(st.maxSan, st.san + rate * simDt);
      if (st.san >= st.maxSan && st.hp >= st.maxHp) {
        st.state = 'idle';
        st.targetBedId = null;
        pushFx({ type: 'floatText', x: st.x, y: st.y, text: '状态已满' });
      }
      return;
    }

    // Station manning (Security console / Research analysis terminal)
    if (st.state === 'manning' || st.state === 'researching') {
      const station = world.objects.find((o) => o.id === st.targetStationId && !o.damaged && o.powered);
      const keepRole = st.deployedSectorId === `room:${st.targetRoomId}`;
      if (!station || !keepRole || st.san <= st.maxSan * 0.35) {
        st.state = 'idle';
        st.targetRoomId = null;
        st.targetStationId = null;
      } else {
        return;
      }
    }

    // Active Fieldwork inside a Containment Cell
    if (st.state === 'fieldwork') {
      st.workElapsed += simDt;
      if (st.workElapsed >= st.workDuration) {
        completeStaffFieldwork(st);
      }
      return;
    }

    if (st.state === 'building') {
      stepStaffConstruction(st, simDt);
      return;
    }

    // Tracking a Chaos Insurgency Raider -> engage in firefight or repath!
    if (st.targetRaiderId) {
      const raider = state.raiders.find((r) => r.id === st.targetRaiderId);
      if (!raider) {
        st.targetRaiderId = null;
        finishStaffTask(st);
        return;
      }
      const dist = Math.hypot(raider.x - st.x, raider.y - st.y);
      if (onSameFloor(st, raider) && dist <= 2.5) {
        st.angle = Math.atan2(raider.y - st.y, raider.x - st.x);
        engageRaiderCombat(st, raider, simDt);
        return;
      }
      if (!st.path || st.path.length === 0) {
        const path = findFloorPath(st, Math.floor(raider.x), Math.floor(raider.y), { goalFloor: isFloorId(raider.floor) ? raider.floor : FLOOR_B1, actorKind: 'staff' });
        st.path = path || [];
        if (path && path.length > 0) st.state = 'moving';
        else {
          finishStaffTask(st);
          return;
        }
      }
    }

    // Tracking a Breached Anomaly -> engage in combat or repath!
    if (st.targetBreachId) {
      const br = state.breaches.find((b) => b.id === st.targetBreachId);
      const anom = br ? findAnomalyById(br.anomalyId) : null;
      if (!br || !anom || (br.domain === 'antimeme' && !br.revealed)) {
        st.targetBreachId = null;
        finishStaffTask(st);
        return;
      }
      const dist = Math.hypot(anom.x - st.x, anom.y - st.y);
      if (onSameFloor(st, br) && dist <= 2.3) {
        st.angle = Math.atan2(anom.y - st.y, anom.x - st.x);
        engageCombat(st, br, anom, simDt);
        return;
      }
      if (!st.path || st.path.length === 0) {
        const path = findFloorPath(st, Math.floor(anom.x), Math.floor(anom.y), { goalFloor: isFloorId(br.floor) ? br.floor : FLOOR_B1, actorKind: 'staff' });
        st.path = path || [];
        // A moving target may have left the old endpoint; resume pursuit after every repath.
        if (path && path.length > 0) st.state = 'moving';
        else {
          finishStaffTask(st);
          return;
        }
      }
    }

    // Follow A* Waypoints
    if (st.state === 'moving' && st.path && st.path.length > 0) {
      const wp = st.path[0];
      const staffFloor = isFloorId(st.floor) ? st.floor : FLOOR_B1;
      if (wp.viaPortal || (wp.floor && wp.floor !== staffFloor)) {
        st.floor = wp.floor || staffFloor;
        st.x = wp.tx + 0.5;
        st.y = wp.ty + 0.5;
        st.path.shift();
        if (st.path.length === 0) onStaffArrived(st);
        return;
      }
      const staffWorld = getFloorWorld(staffFloor);
      const door = getDoorAt(staffWorld, wp.tx, wp.ty);
      if (door && isDoorBlocking(staffWorld, door, 'staff')) {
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
      const speed = st.kind === 'mtf' ? 4.4 : st.kind === 'engineer' ? 3.6 : st.equippedEgo ? 3.8 : 3.2;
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

    // D-class never idle outside the cell: an inmate with nothing to do is walked back.
    if (isDclass(st) && (st.state === 'idle' || (st.state === 'moving' && (!st.path || st.path.length === 0)))) {
      finishStaffTask(st);
      return;
    }

    // Auto-rest exhausted idle Agents at nearest Medical Bed!
    if (st.state === 'idle' && !isDclass(st) && (st.san <= st.maxSan * 0.35 || (st.hp ?? st.maxHp ?? 100) <= (st.maxHp || 100) * 0.35)) {
      const bed = world.objects.find((o) => o.type === 'bed' && !o.damaged);
      if (bed) {
        const p = findFloorPath(st, bed.tx, bed.ty, { actorKind: 'staff' });
        if (p) {
          st.path = p;
          st.state = 'moving';
          st.targetBedId = bed.id;
          return;
        }
      }
    }

    if (assignEngineerConstruction(st)) return;

    // Assigned routes loop continuously after arrival or rest; unavailable doors pause the route.
    if (st.state === 'idle' && st.patrol) {
      issueNextPatrolWaypoint(st);
      return;
    }

    // Gentle idle patrol around hub if totally free
    if (st.state === 'idle' && !isDclass(st) && Math.random() < probabilityForRate(0.48, simDt)) {
      const rx = Math.max(3, Math.min(GRID_W - 4, Math.floor(st.x + (Math.random() - 0.5) * 6)));
      const ry = Math.max(3, Math.min(GRID_H - 4, Math.floor(st.y + (Math.random() - 0.5) * 4)));
      const homeTile = getFloorWorld(st.floor).tiles[ry][rx];
      if (homeTile !== T_WALL && homeTile !== T_BEDROCK) {
        const p = findFloorPath(st, rx, ry, { goalFloor: isFloorId(st.floor) ? st.floor : FLOOR_B1, actorKind: 'staff' });
        if (p && p.length <= 8) {
          st.path = p;
          st.state = 'moving';
        }
      }
    }
  });
}

function onStaffArrived(st) {
  if (st.evacuating && isOnFloor(st, FLOOR_G0)) {
    const evac = findSurfaceFeature(state.surface, 'evac');
    if (isTileInsideFeature(evac, Math.floor(st.x), Math.floor(st.y))) {
      st.state = 'evacuated';
      st.evacuating = false;
      st.path = [];
      if (state.selectedStaffId === st.id) state.selectedStaffId = null;
      pushTicker(`[撤离] ${st.name} 已抵达撤离点并登机离场。`, 'info');
      checkEvacuationEnd();
      return;
    }
  }
  if (isDclass(st)) {
    if (st.returning) {
      st.returning = false;
      st.state = 'confined';
      st.path = [];
      releaseEscorts(st);
      return;
    }
    if (!st.targetCellId) {
      st.state = 'idle';
      return;
    }
  }
  if (st.targetJobId) {
    const job = state.constructionJobs.find((j) => j.id === st.targetJobId);
    if (job) {
      job.status = 'building';
      st.state = 'building';
      st.workElapsed = job.elapsed;
      st.workDuration = job.duration;
      st.buildFxCd = 0;
      return;
    }
    st.targetJobId = null;
  }
  if (st.targetBedId) {
    st.state = 'resting';
    return;
  }
  if (st.targetStationId) {
    const station = state.world.objects.find((o) => o.id === st.targetStationId && !o.damaged);
    if (station?.type === 'armory_rack' && !st.equippedEgo && state.inventory.egos.length > 0) {
      const ego = state.inventory.egos.shift();
      st.equippedEgo = ego;
      st.targetStationId = null;
      st.targetRoomId = null;
      st.state = 'idle';
      sound.playUnlock();
      pushFx({ type: 'floatText', x: st.x, y: st.y, text: '自动配发 E.G.O!' });
      pushTicker(`[军械整备] ${st.name} 已在军械室自动装备【${ego.name}】！`, 'good');
      updateHUD();
      scheduleSave();
      return;
    }
    if (station && station.powered && (station.type === 'security' || station.type === 'research_desk')) {
      st.state = station.type === 'security' ? 'manning' : 'researching';
      return;
    }
    st.targetStationId = null;
    st.targetRoomId = null;
  }
  if (st.patrolMoving && st.patrol) {
    st.patrolMoving = false;
    st.patrol.index = (st.patrol.index + 1) % st.patrol.waypoints.length;
    st.state = 'idle';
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
  st.targetCellId = null;
  finishStaffTask(st);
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
    const insightGain = ad.observation >= 3 ? 2 : 1;
    state.funds += grant;
    state.insights[domain] = (state.insights[domain] || 0) + insightGain;
    sound.playReveal(ad.tier);
    const suffix = ad.observation >= 3 ? ` · 满解密+${insightGain}洞察` : ` · ${domLabel}洞察+1`;
    pushFx({ type: 'floatText', x: cell.anomaly.x, y: cell.anomaly.y, text: `+₵${grant}${suffix}` });
    pushTicker(`[解密拨款] ${st.name} 揭开 ${cell.id}（${ad.name}）黑条（${ad.observation}/3），获 +₵${grant} 与【${domLabel}洞察 +${insightGain}】${ad.observation >= 3 ? '（满解密长期津贴 +45%）' : ''}！`, 'good');
  } else {
    const claim = claimMaintenanceReward(cell.anomaly, state.cycle, SCP_ECONOMY.tierMaintGrant[ad.tier] || 24);
    cell.anomaly.lastMaintGrantCycle = claim.record.lastMaintGrantCycle;
    state.funds += claim.grant;
    const insightChance = getMannedResearchRooms(state.world, state.staff).length > 0 ? 1.0 : 0.65;
    let maintInsight = false;
    if (claim.insightEligible && Math.random() < insightChance) {
      state.insights[domain] = (state.insights[domain] || 0) + 1;
      maintInsight = true;
    }
    sound.playClick();
    const grantText = claim.grant > 0
      ? `稳度+1 · +₵${claim.grant}${maintInsight ? ` · ${domLabel}洞察+1` : ''}`
      : '稳度+1 · 本周期维护拨款已领取';
    pushFx({ type: 'floatText', x: cell.anomaly.x, y: cell.anomaly.y, text: grantText });
  }

  const isoMult = cell.isolated ? 0.8 : 1.0;
  const sraMult = isCellCoveredBy(cell, 'sra') ? 0.72 : 1.0;
  const egoMult = st.equippedEgo ? 0.5 : 1.0;
  const containment = evaluateContainment(state.world, cell, { sraRadiusMult: techMods.sraRadiusMult || 1 });
  const researchProgress = advanceAnomalyResearch(ad, containment, { time: state.simulationTime, cellId: cell.id });
  if (researchProgress.newTraits.length || researchProgress.newFactors.length) {
    pushTicker(`[研究进展] ${cell.id}新增 ${researchProgress.newTraits.length} 项特性鉴定、${researchProgress.newFactors.length} 条环境证据（${researchProgress.level}/3）。`, 'good');
  }
  const baseDrain = (SCP_ECONOMY.tierFieldSanDrain[ad.tier] || 14) * techMods.sanDrainMult * isoMult * sraMult * egoMult * containment.sanDrainMult;
  const drain = Math.max(3, Math.round(applyDifficultySanDrain(baseDrain, state.difficulty)));
  const sanOutcome = commitStaffSanDamage(st, drain, { label: cell.id + ' 巡检' });
  if (sanOutcome !== 'active') adjustCellStability(cell, -2, '人员理智崩溃');
  updateHUD();
  if (state.selectedCellId === cell.id) openInspectorForCell(cell.id);
  scheduleSave();
}


function commitStaffPhysicalDamage(st, amount, context) {
  const options = context || {};
  if (st.targetJobId) releaseStaffConstructionJob(st);
  const result = applyStaffPhysicalDamage(st, amount, options);
  Object.assign(st, result.staff);
  if (result.outcome === 'active') return result.outcome;
  sound.playAlarm();
  const source = options.label || '战斗伤害';
  if (result.outcome === 'dead') {
    pushTicker('[人员阵亡] ' + st.name + ' 因' + source + '伤重归零，已确认阵亡。', 'warn');
    checkStaffWipe();
  } else {
    pushTicker('[负伤撤离] ' + st.name + ' 生命垂危，正在撤往心理休养室。', 'warn');
  }
  return result.outcome;
}

function commitStaffSanDamage(st, amount, context) {
  const options = context || {};
  if (st.targetJobId) releaseStaffConstructionJob(st);
  const result = applyStaffSanDamage(st, amount, options);
  Object.assign(st, result.staff);
  if (result.outcome === 'active') return result.outcome;
  sound.playAlarm();
  const source = options.label || '异常影响';
  if (result.outcome === 'dead') {
    pushTicker('[人员战损] ' + st.name + ' 因' + source + '导致 SAN 归零，已死亡。', 'warn');
    checkStaffWipe();
  } else if (result.outcome === 'withdrawn') {
    pushTicker('[重伤撤离] ' + st.name + ' SAN 归零，正在撤往心理休养室。', 'warn');
  } else {
    pushTicker('[理智崩溃] ' + st.name + ' 因' + source + '导致 SAN 归零，当前任务已中止。', 'warn');
  }
  return result.outcome;
}

function engageCombat(st, br, anom, simDt) {
  const isHighRisk = br.tier === 'WAW' || br.tier === 'ALEPH';
  const techMods = getCurrentTechMods();
  const morale = computeStaffMorale(st);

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

  let dps = 16 * morale.dpsMult;
  let sanDps = isHighRisk ? 14 : 7;
  if (st.kind === 'mtf') { dps = 29 * morale.dpsMult; sanDps = techMods.mtfImmuneCasualty ? 3 : 6; }
  else if (st.equippedEgo) { dps = 24 * morale.dpsMult; sanDps = 5; }
  else if (st.kind === 'dclass') { dps = (isHighRisk ? 4 : 13) * morale.dpsMult; sanDps = 14; br._pinned = true; }
  const tierDpsMult = br.tier === 'ALEPH' ? 0.55 : br.tier === 'WAW' ? 0.85 : 1.0;
  dps *= tierDpsMult;
  if (isTileUnderCCTV(anom.x, anom.y, br.floor)) dps *= isSecurityManned(state.world, state.staff) ? 1.3 : 1.2;

  const hpDps = br.domain === 'entity' ? sanDps * 0.75 : sanDps * 0.35;
  const effSanDps = br.domain === 'entity' ? sanDps * 0.65 : sanDps;

  br.suppressProgress = Math.min(100, br.suppressProgress + dps * simDt);
  const physOutcome = commitStaffPhysicalDamage(st, hpDps * simDt, { combat: true, highRisk: isHighRisk, label: br.shortName + ' 镇压战' });
  if (physOutcome !== 'active') return;
  const sanOutcome = commitStaffSanDamage(st, effSanDps * simDt, { combat: true, highRisk: isHighRisk, label: br.shortName + ' 镇压战' });
  if (sanOutcome !== 'active') return;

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
    cell.anomaly.floor = FLOOR_B1;
    cell.anomaly.anomalyData.breached = false;
    cell.anomaly.anomalyData.stability = cell.anomaly.anomalyData.maxStability;
  }
  state.staff.forEach((s) => {
    if (s.targetBreachId === br.id) {
      s.targetBreachId = null;
      finishStaffTask(s);
    }
  });
  const baseBonus = Math.round((SCP_ECONOMY.tierBreachFine[br.tier] || 45) * SCP_ECONOMY.breachSuppressRewardRatio);
  const bloodMoon = getBloodMoonModifiers(state.timedEvents);
  const bonus = Math.round(baseBonus * (getCurrentTechMods().breachBonusMult || 1) * bloodMoon.suppressBonusMult);
  state.funds += bonus;
  state.hume = Math.min(1.0, state.hume + 0.08);
  state.breachesSuppressedThisRun += 1;
  state.meta.totalBreachesSuppressed += 1;
  saveMeta();
  sound.playReveal('WAW');
  pushTicker(`[镇压成功 +₵${bonus}] 【${br.shortName}】已被押回 ${br.originCellId}！休谟 +0.08！`, 'good');
  updateHUD();
  scheduleSave();
}

function stepBreachRiotAI(simDt) {
  if (state.breaches.length === 0 || state.gameOver) return;
  const world = state.world;
  world.cells.forEach((cell) => { cell.chainCooldown = Math.max(0, (cell.chainCooldown || 0) - simDt); });

  for (const br of [...state.breaches]) {
    if (state.gameOver) break;
    const anom = findAnomalyById(br.anomalyId);
    if (!anom) continue;

    br.repathCd = Math.max(0, br.repathCd - simDt);
    br.sparkCd = Math.max(0, br.sparkCd - simDt);
    br.abilityCd -= simDt;
    br.elapsed = (br.elapsed || 0) + simDt;
    if (isOnFloor(br, FLOOR_G0)) {
      br.revealed = true;
      if (!br.surfaceWarned) {
        br.surfaceWarned = true;
        pushTicker(`[地表暴露!] ${br.shortName} 已冲出地表，休谟与预算将持续流失，立即派员经竖井镇压！`, 'warn');
      }
    }

    // Pick strategic Prison-Riot goal by domain!
    if ((!br.path || br.path.length === 0) && br.repathCd <= 0) {
      br.repathCd = 2.4;
      let goal = { tx: Math.floor(SITE_ANCHORS.spineCenter.x), ty: Math.floor(SITE_ANCHORS.spineCenter.y) };
      let goalFloor = FLOOR_B1;
      if (isOnFloor(br, FLOOR_G0) && br.domain !== 'entity') {
        // Loose on the surface: roam the open ground instead of heading back underground.
        goal = { tx: 10 + Math.floor(Math.random() * 80), ty: 30 + Math.floor(Math.random() * 45) };
        goalFloor = FLOOR_G0;
      } else if (br.domain === 'reality') {
        const gen = world.objects.find((o) => o.type === 'generator' && !o.damaged) ||
          world.objects.find((o) => o.type === 'sra' && !o.damaged);
        if (gen) goal = { tx: gen.tx, ty: gen.ty };
      } else if (br.domain === 'entity') {
        const breachFloor = isFloorId(br.floor) ? br.floor : FLOOR_B1;
        const prey = getLivingStaff().find((s) => isOnFloor(s, breachFloor)) || getLivingStaff()[0];
        const otherCell = getOccupiedCells().find((c) => c.id !== br.originCellId && !c.anomaly.anomalyData.breached);
        if (otherCell && Math.random() < 0.55) goal = { tx: otherCell.doorX, ty: otherCell.doorY };
        else if (prey) {
          goal = { tx: Math.floor(prey.x), ty: Math.floor(prey.y) };
          goalFloor = isFloorId(prey.floor) ? prey.floor : FLOOR_B1;
        }
      } else {
        goal = { tx: 14 + Math.floor(Math.random() * 28), ty: 9 + Math.floor(Math.random() * 4) };
      }
      br.path = findFloorPath({ x: anom.x, y: anom.y, floor: br.floor }, goal.tx, goal.ty, { goalFloor, actorKind: 'breach', allowBashDoors: true }) || [];
    }

    // Move along A* path OR bash closed Door in front!
    if (br.path && br.path.length > 0) {
      const wp = br.path[0];
      const breachFloor = isFloorId(br.floor) ? br.floor : FLOOR_B1;
      if (wp.viaPortal || (wp.floor && wp.floor !== breachFloor)) {
        br.floor = wp.floor || breachFloor;
        anom.floor = br.floor;
        anom.x = wp.tx + 0.5;
        anom.y = wp.ty + 0.5;
        br.path.shift();
        continue;
      }
      const breachWorld = getFloorWorld(breachFloor);
      const door = getDoorAt(breachWorld, wp.tx, wp.ty);
      if (door && isDoorBlocking(breachWorld, door, 'breach')) {
        // Bashing door down!
        const bloodMoon = getBloodMoonModifiers(state.timedEvents);
        const dps = (br.domain === 'entity' ? 42 : 24) * (br.tier === 'ALEPH' ? 1.25 : br.tier === 'WAW' ? 1.2 : 1.0) * bloodMoon.breachDoorDpsMult;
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
      if (isOnFloor(br, FLOOR_G0)) {
        state.hume = Math.max(0.04, state.hume - SURFACE_EXPOSURE.humeLoss);
        state.funds = Math.max(0, state.funds - SURFACE_EXPOSURE.fundsLoss);
        pushFx({ type: 'shockwave', x: anom.x, y: anom.y, color: '#d9483b', maxRadius: 190, duration: 760 });
        updateHUD();
      }
      if (br.domain === 'reality') {
        state.hume = Math.max(0.04, state.hume - 0.06);
        pushFx({ type: 'shockwave', x: anom.x, y: anom.y, color: '#5da8ff', maxRadius: 160, duration: 700 });
        const victimObj = isOnFloor(br, FLOOR_B1) ? world.objects.find(
          (o) => (o.type === 'generator' || o.type === 'sra' || o.type === 'faraday') && !o.damaged &&
            Math.hypot(o.tx + 0.5 - anom.x, o.ty + 0.5 - anom.y) <= 4.2 &&
            hasBreachLineOfSight(world, anom.x, anom.y, o.tx + 0.5, o.ty + 0.5),
        ) : null;
        if (victimObj) {
          const pulseDamage = 60 * (br.tier === 'ALEPH' ? 1.25 : br.tier === 'WAW' ? 1.1 : 1.0);
          victimObj.hp = Math.max(0, (victimObj.hp ?? victimObj.maxHp) - pulseDamage);
          victimObj.damaged = victimObj.hp <= 0;
          if (victimObj.damaged) delete victimObj.eventOfflineId;
          if (victimObj.damaged) {
            recomputePowerGrid(world);
            sound.playAlarm();
          } else sound.playClick();
          pushTicker(
            victimObj.damaged
              ? victimObj.type === 'generator'
                ? `[全站大断电!!] ${br.shortName} 震瘫了站点主发电机！所有远程电控闸已失锁弹开！`
                : `[设备震瘫] ${br.shortName} 震毁了附近的【${OBJECT_SPECS[victimObj.type]?.name}】！`
              : `[设备受创] ${br.shortName} 击中【${OBJECT_SPECS[victimObj.type]?.name}】，完整度 ${Math.ceil(victimObj.hp)}/${victimObj.maxHp}！`,
            'warn',
          );
        }
        updateHUD();
      } else if (br.domain === 'memetic') {
        state.hume = Math.max(0.04, state.hume - 0.05);
        pushFx({ type: 'shockwave', x: anom.x, y: anom.y, color: '#b86bff', maxRadius: 180, duration: 720 });
        getLivingStaff().forEach((s) => {
          if (onSameFloor(s, br) && Math.hypot(s.x - anom.x, s.y - anom.y) <= 6) commitStaffSanDamage(s, 14, { label: br.shortName + ' 模因脉冲' });
        });
        updateHumeHUD();
      } else if (br.domain === 'antimeme') {
        state.hume = Math.max(0.04, state.hume - 0.05);
        state.funds = Math.max(0, state.funds - 22);
        updateHUD();
      } else if (br.domain === 'entity') {
        state.hume = Math.max(0.04, state.hume - 0.05);
        const nearCell = isOnFloor(br, FLOOR_B1) ? getOccupiedCells().find((c) => {
          if (c.id === br.originCellId || c.anomaly.anomalyData.breached || (c.chainCooldown || 0) > 0) return false;
          const door = world.doors.find((d) => d.tx === c.doorX && d.ty === c.doorY && !d.broken && d.hp > 0);
          if (!door || Math.hypot(c.doorX + 0.5 - anom.x, c.doorY + 0.5 - anom.y) > 1.35) return false;
          const ax = Math.floor(anom.x);
          const ay = Math.floor(anom.y);
          return (ax === door.tx && ay === door.ty) || Math.abs(ax - door.tx) + Math.abs(ay - door.ty) === 1;
        }) : null;
        if (nearCell) {
          nearCell.chainCooldown = 18;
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
   PA DEPLOYMENT AUTONOMY, O5 GRANTS & VOLUNTARY INTAKE
   ========================================================= */
function applyRecommendedDeployment() {
  let next = createInitialDeployment();
  const agents = getLivingStaff().filter((s) => s.kind === 'agent').length;
  const mtf = getLivingStaff().filter((s) => s.kind === 'mtf').length;
  const secRoom = (state.world.rooms || []).find((r) => r.type === 'security');
  const labRoom = (state.world.rooms || []).find((r) => r.type === 'research');
  let leftAgents = agents;
  if (leftAgents > 0) { next = adjustSectorDeployment(next, 'b1', 'agents', 1); leftAgents -= 1; }
  if (leftAgents > 0 && secRoom) { next = adjustSectorDeployment(next, `room:${secRoom.id}`, 'agents', 1); leftAgents -= 1; }
  if (leftAgents > 0 && labRoom) { next = adjustSectorDeployment(next, `room:${labRoom.id}`, 'agents', 1); leftAgents -= 1; }
  if (leftAgents > 0) { next = adjustSectorDeployment(next, 'b2', 'agents', 1); leftAgents -= 1; }
  if (mtf > 0) next = adjustSectorDeployment(next, 'south_airlock', 'mtf', Math.min(2, mtf));
  state.deployment = next;
  sound.playStamp();
  pushTicker('[推荐防卫部署] 已按当前在编特工与 MTF 自动分配 B1 / 安保室 / 气闸防线。', 'good');
  checkAndRewardGrants();
  updateHUD();
  scheduleSave();
}

function checkAndRewardGrants() {
  if (state.gameOver) return;
  const res = evaluateActiveGrants(state.grants, {
    world: state.world,
    staff: state.staff,
    powerSummary: state.world.powerSummary,
    deployment: state.deployment,
    goiState: state.goiState,
    isCellOperational: isContainmentCellOperational,
  });
  state.grants = res.grantsState;
  if (!res.newlyCompleted.length) return;
  res.newlyCompleted.forEach(({ def, reward }) => {
    state.funds += reward;
    sound.playReveal('WAW');
    appendEventLog('O5 拨款验收', `【${def.title}】已达标验收，结算尾款 +₵${reward}。`);
    pushTicker(`[O5 拨款验收 +₵${reward}] 【${def.title}】已达标！尾款入账！`, 'good');
  });
  updateHUD();
  scheduleSave();
}

function handleAcceptGrant(grantId) {
  const res = acceptGrant(state.grants, grantId);
  if (!res.ok) {
    pushTicker(res.reason, 'warn');
    return;
  }
  state.grants = res.grantsState;
  state.funds += res.advance;
  sound.playStamp();
  appendEventLog('O5 拨款签约', `已承接【${res.def.title}】，预付启动资金 +₵${res.advance}。`);
  pushTicker(`[O5 拨款签约 +₵${res.advance}] 已承接【${res.def.title}】，达标后再奖 ₵${res.def.reward}！`, 'good');
  checkAndRewardGrants();
  updateHUD();
  scheduleSave();
}

function handleVoluntaryIntake(tierId) {
  if (state.intakeCycle === state.cycle) {
    pushTicker('本周期已签收过自主收容配额，请等待下周期开放新额度。', 'info');
    return;
  }
  if (state.pendingAnomaly || state.transfer || state.deferredAnomaly) {
    pushTicker('当前已有异常等待入舱或押运，请先安置后再签收新异常。', 'warn');
    return;
  }
  const hasEmptyCell = state.world.cells.some((c) => !c.anomaly && isContainmentCellOperational(state.world, c));
  if (!hasEmptyCell) {
    pushTicker('暂无合格空收容室！请先建造或修复空舱再申请自主接收。', 'warn');
    return;
  }
  const occupiedCodes = getOccupiedCells().map((c) => c.anomaly.code);
  const res = selectIntakeAnomaly({
    tierId,
    cycle: state.cycle,
    activeAnomalies: ALL_ANOMALIES,
    occupiedCodes,
  });
  if (!res.ok) {
    pushTicker(res.reason, 'warn');
    return;
  }
  state.intakeCycle = state.cycle;
  state.funds += res.signingBonus;
  receiveAnomalyIntoSite(res.anomaly);
  if (state.pendingAnomaly) {
    const data = structuredClone(state.pendingAnomaly);
    state.transfer = {
      id: uid('transfer'),
      targetCellId: null,
      path: [],
      anomaly: {
        id: uid('anom'),
        code: data.code,
        name: data.name,
        tier: data.tier,
        level: 1,
        cellId: null,
        x: SITE_ANCHORS.entranceSpawn.x,
        y: SITE_ANCHORS.entranceSpawn.y,
        anomalyData: data,
        antimemeState: null,
      },
    };
    ensureEntityFloor(state.transfer);
    ensureEntityFloor(state.transfer.anomaly);
  }
  sound.playStamp();
  appendEventLog('自主收容接收', `已主动签收【${res.tier.label}】，获签收补贴 +₵${res.signingBonus}，异常已抵达南侧主气闸。`);
  pushTicker(`[自主接收 +₵${res.signingBonus}] 已签收 ${res.tier.badge} 配额异常，请在地图点击空收容室安排押运！`, 'good');
  updateHUD();
  scheduleSave();
}

function stepStaffAutonomy() {
  if (state.gameOver) return;
  const world = state.world;
  const assignments = assignStaffToDeploymentSectors(world, state.staff, state.deployment);
  const secManned = isSecurityManned(world, state.staff);

  state.staff.forEach((st) => {
    if (!isActiveStaff(st) || st.kind === 'engineer' || isDclass(st) || st.escortTargetId) return;
    const sector = assignments.get(st.id) || null;
    st.deployedSectorId = sector?.id || null;

    const busy = st.state === 'resting' || st.state === 'fieldwork' || st.state === 'building'
      || Boolean(st.targetBreachId || st.targetRaiderId || st.targetCellId || st.targetBedId);
    if (busy) return;
    if (st.state === 'moving' && st.path?.length > 0 && !st.patrolMoving) return;

    const order = planAutonomousStaffOrder({
      staffMember: st,
      sector,
      world,
      allStaff: state.staff,
      breaches: state.breaches,
      raiders: state.raiders,
      inventory: state.inventory,
      cycle: state.cycle,
      securityManned: secManned,
      findAnomalyById,
      isCellCloaked: isCellCloakedAntimeme,
    });
    if (!order) return;

    if (order.kind === 'combat_raider') {
      dispatchCombatToRaider(order.raiderId, st.id);
    } else if (order.kind === 'combat_breach') {
      dispatchCombatToBreach(order.breachId, st.id);
    } else if (order.kind === 'fieldwork') {
      dispatchFieldworkToCell(order.cellId, st.id);
    } else if (order.kind === 'equip_ego') {
      const rack = world.objects.find((o) => o.type === 'armory_rack' && !o.damaged && o.tx === order.tx && o.ty === order.ty);
      if (!rack) return;
      const path = findFloorPath(st, order.tx, order.ty, { actorKind: 'staff' });
      if (path) {
        st.path = path;
        st.state = 'moving';
        st.targetRoomId = order.roomId;
        st.targetStationId = rack.id;
      }
    } else if (order.kind === 'man_station') {
      if ((st.state === 'manning' || st.state === 'researching') && st.targetStationId === order.objectId) return;
      const path = findFloorPath(st, order.tx, order.ty, { actorKind: 'staff' });
      if (path) {
        st.path = path;
        st.state = 'moving';
        st.targetRoomId = order.roomId;
        st.targetStationId = order.objectId;
      }
    } else if (order.kind === 'guard_post') {
      const path = findFloorPath(st, order.tx, order.ty, { actorKind: 'staff' });
      if (path && path.length > 0) {
        st.path = path;
        st.state = 'moving';
        st.targetRoomId = null;
        st.targetStationId = null;
      }
    }
  });
}

/* =========================================================
   CYCLE SETTLEMENT & COMMAND DESK
   ========================================================= */

function resolveTimeCycle(manual = false) {
  const guard = getCycleSettlementGuard(state, manual);
  if (!guard.ok) {
    if (manual) pushTicker(guard.reason, 'info');
    return false;
  }
  state.lastSettledCycle = state.cycle;
  const techMods = getCurrentTechMods();
  const { stipend, upkeep } = computeExpectedNet();
  const net = stipend - upkeep;

  state.cycle += 1;
  state.cycleElapsed = 0;
  state.warningLockedThisCycle.clear();
  if (state.cycle > state.meta.bestCycle) { state.meta.bestCycle = state.cycle; saveMeta(); }

  state.funds += net;
  runConvoySupply();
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
    pushTicker(`[周期 ${String(state.cycle).padStart(2, '0')} 结算] O5 津贴 +₵${stipend}，运营支出 -₵${upkeep}（净 ${net >= 0 ? `+₵${net}` : `-₵${Math.abs(net)}`}），调度频道状态已更新。`, net >= 0 ? 'good' : 'info');
  } else {
    const deficitRes = evaluateDeficitOutcome(state.consecutiveDeficits, { hasActiveBreach: state.breaches.length > 0 });
    state.hume = Math.max(0.05, state.hume + deficitRes.humeDelta);
    sound.playAlarm();
    if (deficitRes.stage === 'ultimatum') {
      pushTicker(`[O5 财务最后通牒 ${state.consecutiveDeficits}/${MAX_CONSECUTIVE_DEFICITS}] 连续赤字警告！再连续 1 班次赤字将强制接管站点（可点击顶栏收支缩编自救）！`, 'warn');
    } else {
      pushTicker(`[预算赤字 ${state.consecutiveDeficits}/${MAX_CONSECUTIVE_DEFICITS}] 运营支出超额导致休谟 ${deficitRes.humeDelta.toFixed(2)} 并引发收容波动！`, 'warn');
    }
    // #42: budget deficit never terminates the run; it only strains the site.
    if (deficitRes.stabilityHit) {
      const v = getOccupiedCells().find((c) => !c.anomaly.anomalyData.breached);
      if (v) adjustCellStability(v, -1, '预算赤字安保降级');
    }
  }

  if (techMods.sraAutoHeal && !state.gameOver) {
    getOccupiedCells().forEach((c) => {
      const ad = c.anomaly.anomalyData;
      const containment = evaluateContainment(state.world, c, { sraRadiusMult: techMods.sraRadiusMult || 1 });
      const recoveryChance = Math.min(0.95, 0.65 + containment.recoveryChanceBonus);
      if (!ad.breached && isCellCoveredBy(c, 'sra') && ad.stability < ad.maxStability && Math.random() < recoveryChance) {
        ad.stability += 1;
      }
    });
  }

  if (!state.gameOver && state.cycle >= 2) {
    const bloodMoon = getBloodMoonModifiers(state.timedEvents);
    getOccupiedCells().forEach((c) => {
      if (state.gameOver) return;
      const ad = c.anomaly.anomalyData;
      if (ad.breached) return;
      const domain = getAnomalyDomain(ad);
      if (domain === 'memetic' && techMods.faradayImmuneMemetic && (c.isolated || isCellCoveredBy(c, 'faraday'))) return;
      const containment = evaluateContainment(state.world, c, { sraRadiusMult: techMods.sraRadiusMult || 1 });
      let chance = applyDifficultyPressure((SCP_ECONOMY.tierCyclePressureChance[ad.tier] || 0.15) * (c.isolated ? 0.65 : 1.0) * containment.pressureMult * bloodMoon.pressureMult, state.difficulty);
      if (isCellCoveredBy(c, 'sra')) chance *= (1 - techMods.sraProtectChance);
      if (Math.random() < chance) adjustCellStability(c, -1, bloodMoon.active ? '血月周期收容压迫' : '周期收容压迫');
      if (!ad.breached && containment.cycleStabilityDelta !== 0) adjustCellStability(c, containment.cycleStabilityDelta, '异常特性与邻近联动');
      // #39: protocols are recurring upkeep — every missing required protocol bleeds stability.
      if (!ad.breached) {
        const missing = getMissingProtocols(state.world, c, state.inventory);
        if (missing.length > 0) {
          adjustCellStability(c, -missing.length, `协议维持缺失（${missing.map((m) => m.label).join('、')}）`);
        }
      }
    });
  }

  // #39: research economy — contained, fully-studied anomalies in a manned lab yield funds + protocol top-ups.
  if (!state.gameOver) {
    const manned = getMannedResearchRooms(state.world, state.staff).length > 0;
    if (manned) {
      let researchFunds = 0;
      let protocolDrops = 0;
      getOccupiedCells().forEach((c) => {
        if (c.anomaly?.anomalyData?.breached) return;
        const y = applyResearchYield(c, state, { manned: true });
        if (y) { researchFunds += y.funds; if (y.protocol) protocolDrops += 1; }
      });
      if (researchFunds > 0) {
        pushTicker(`[研究产出] 值守分析室对满解密异常见习产出研究拨款 +₵${researchFunds}${protocolDrops ? ` · 协议补给 ×${protocolDrops}` : ''}。`, 'good');
      }
    }
  }

  if (!state.gameOver) eventBus.emit('cycleSettled', { cycle: state.cycle, net, hadDeficit });
  checkStaffWipe();
  updateHUD();
  scheduleSave();
  return true;
}

function checkStaffWipe() {
  if (!state.gameOver && getLivingStaff().length <= 0 && state.funds < 25) triggerGameOver('terminated');
}

function triggerGameOver(endingType = 'ck', reason = '') {
  // #42: forced-failure endings (ck / nuke / terminated) are disabled — only voluntary
  // evacuation closes a run. Everything else is ignored so no failure state ends the game.
  if (endingType !== 'evacuated') return;
  if (state.gameOver) return;
  state.gameOver = true;
  state.speed = 0;
  clearSave();
  sound.playAlarm();
  $('kclassBanner')?.classList.remove('show');
  const terminatedDesc = reason === 'deficit'
    ? `站点连续 ${MAX_CONSECUTIVE_DEFICITS} 个班次陷入预算赤字无法履约，O5 财务稽核组已强制接管并冻结主管权限。`
    : '站点失去全部在编人员或叠加失控赤字，总部已派驻接管部队接管 SITE-09。';
  const map = {
    ck: { k: 'CK-CLASS REALITY RESTRUCTURING', t: 'SITE-09 现实失稳结案报告', d: '站点休谟归零，地下建筑群已坍缩入高维裂隙。永久档案馆记录已保留。' },
    nuke: { k: 'O5 ALPHA WARHEAD DETONATION', t: '连锁越狱全面失守 — O5 启动原地核弹清洗', d: '同时爆发 3 处以上收容暴动，O5 议会引爆了站底核弹。' },
    terminated: { k: 'O5 COUNCIL TAKEOVER', t: reason === 'deficit' ? '连续预算赤字 — O5 财务接管结案' : '全员覆灭 / 连续赤字 — 主管权限已撤销', d: terminatedDesc },
    evacuated: { k: 'SITE-09 EVACUATION ORDER', t: '全员撤离 — 站点封存结案', d: '在编人员已全部经地表撤离点离场，SITE-09 进入封存状态，等待 O5 议会后续处置。' },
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

function renderEventDesk() {
  const desk = $('eventDesk');
  if (!desk) return;
  desk.classList.toggle('open', state.eventDeskOpen);
  const pendingCount = (state.activeEvent ? 1 : 0) + state.eventQueue.length;
  const badge = $('eventCountBadge');
  if (badge) badge.textContent = String(pendingCount);
  $('btnOpenPacks')?.classList.toggle('gold', pendingCount > 0);

  const tab = state.eventDeskTab || 'dispatch';
  desk.querySelectorAll('[data-desk-tab]').forEach((btn) => {
    const active = btn.dataset.deskTab === tab;
    btn.classList.toggle('active', active);
    btn.setAttribute('aria-selected', active ? 'true' : 'false');
  });
  desk.querySelectorAll('[data-dispatch-only]').forEach((el) => {
    el.style.display = tab === 'dispatch' ? '' : 'none';
  });

  const body = $('eventDeskBody');
  if (!body) return;
  body.querySelectorAll('[data-event-dynamic]').forEach((node) => node.remove());
  let html = '';

  if (state.pendingAnomaly) {
    html += `<div class="event-transfer-card" data-event-dynamic><strong>待入舱：${state.pendingAnomaly.name}</strong><span>${state.transfer ? '押运实体正在等待路径指令。' : '异常档案等待分配。'}</span><button class="event-choice-btn" data-auto-transfer type="button">推荐空房并开始押运</button><button class="event-choice-btn" data-defer-transfer type="button">暂存入口并继续建造</button></div>`;
  }
  if (state.deferredAnomaly) {
    html += `<div class="event-transfer-card" data-event-dynamic><strong>入口暂存：${state.deferredAnomaly.anomaly.name}</strong><span>异常安全保留在入口缓冲区，不会丢失。</span><button class="event-choice-btn" data-resume-transfer type="button">恢复押运</button></div>`;
  }

  if (tab === 'grants') {
    const gState = normalizeGrantsState(state.grants);
    const ctx = {
      world: state.world,
      staff: state.staff,
      powerSummary: state.world.powerSummary,
      deployment: state.deployment,
      goiState: state.goiState,
      isCellOperational: isContainmentCellOperational,
    };
    html += `<div class="event-transfer-card" data-event-dynamic><strong>O5 建站拨款合同（进行中 ${gState.active.length}/2 · 已验收 ${gState.completed.length}/${GRANT_DEFS.length}）</strong><span>承接合同立即获得预付启动资金，达成建筑/部署条件后自动发放尾款。</span></div>`;
    GRANT_DEFS.forEach((def) => {
      const isActive = gState.active.includes(def.id);
      const isDone = gState.completed.includes(def.id);
      const prog = def.check(ctx);
      if (isDone) {
        html += `<article class="event-card" data-event-dynamic><div class="event-card-kicker">已验收 · 尾款已结清</div><h3>${def.title}</h3><p>${def.desc}</p></article>`;
      } else if (isActive) {
        html += `<article class="event-card" data-event-dynamic style="border-left-color:#3f6d4c;"><div class="event-card-kicker">执行中 · 达标尾款 +₵${def.reward}</div><h3>${def.title}</h3><p>${def.desc}</p><p class="event-choice-meta">当前进度：${prog.summary}</p></article>`;
      } else {
        const disabled = gState.active.length >= 2;
        html += `<article class="event-card" data-event-dynamic><div class="event-card-kicker">预付 +₵${def.advance} · 验收 +₵${def.reward}</div><h3>${def.title}</h3><p>${def.desc}</p><button class="event-choice-btn" data-accept-grant="${def.id}" type="button" ${disabled ? 'disabled' : ''}><strong>签约承接拨款</strong><span>立即入账预付款 +₵${def.advance}</span><small class="event-choice-meta">${disabled ? '已达上限(2)' : '签约'}</small></button></article>`;
      }
    });
    body.insertAdjacentHTML('afterbegin', html);
    updateZoomPillVisibility();
    return;
  }

  if (tab === 'intake') {
    const usedThisCycle = state.intakeCycle === state.cycle;
    const hasEmpty = state.world.cells.some((c) => !c.anomaly && isContainmentCellOperational(state.world, c));
    const busyTransfer = Boolean(state.pendingAnomaly || state.transfer || state.deferredAnomaly);
    html += `<div class="event-transfer-card" data-event-dynamic><strong>O5 自主收容接收（每周期 1 次）</strong><span>由站点主管自主掌控扩张节奏：按危级主动签收异常并领取签收补贴，异常将从南侧主气闸押运入站。</span></div>`;
    INTAKE_TIERS.forEach((tier) => {
      const locked = state.cycle < tier.minCycle;
      const disabled = locked || usedThisCycle || !hasEmpty || busyTransfer;
      const reason = locked ? `第 ${tier.minCycle} 周期解锁` : usedThisCycle ? '本周期已签收' : busyTransfer ? '等待当前押运完成' : !hasEmpty ? '暂无合格空舱' : `签收 +₵${tier.signingBonus}`;
      html += `<article class="event-card" data-event-dynamic><div class="event-card-kicker">${tier.badge} · 自主接收配额</div><h3>${tier.label}</h3><p>${tier.desc}</p><button class="event-choice-btn" data-intake-tier="${tier.id}" type="button" ${disabled ? 'disabled' : ''}><strong>核准签收新异常</strong><span>实体将抵达南侧主气闸，特征与规则未知待查</span><small class="event-choice-meta">${reason}</small></button></article>`;
    });
    body.insertAdjacentHTML('afterbegin', html);
    updateZoomPillVisibility();
    return;
  }

  if (state.activeEvent) {
    const def = getEventDef(state.activeEvent.defId);
    if (def) {
      let target = state.activeEvent.context.cellId ? `<p class="event-choice-meta">目标：${state.activeEvent.context.cellId}</p>` : '';
      if (def.id === 'ci_entrance_raid') {
        const airlock = getRaidAirlock(state.activeEvent.context.airlockId || 'south');
        target = `<p class="event-choice-meta">突袭气闸：${airlock.label}</p>`;
      } else if (def.id === 'goc_ultimatum') {
        const why = state.activeEvent.context.reason === 'bribe' ? '上次稽查中的秘密捐赠流水被 GOC 上层查获' : '上次 GOC 稽查存在未通过记录';
        target = `<p class="event-choice-meta">通牒诱因：${why}</p>`;
      } else if (def.id === 'black_market_fallout') {
        const deals = state.activeEvent.context.deals || state.goiState?.blackMarketDeals || 1;
        target = `<p class="event-choice-meta">审计追踪：已定位 ${deals} 笔匿名 MC&D 黑市采购</p>`;
      }
      const choices = def.choices.map((choice) => {
        const techLocked = def.id === 'personnel_convoy' && choice.id === 'mtf' && !state.unlockedTechs.has('C3');
        const transferBlocked = def.id === 'anomaly_transfer' && choice.id === 'accept' && (state.pendingAnomaly || state.transfer || state.deferredAnomaly);
        const noCell = def.id === 'anomaly_transfer' && choice.id === 'accept' && !state.world.cells.some((c) => c.anomaly?.code === state.activeEvent.context.anomaly?.code) && !state.world.cells.some((c) => !c.anomaly && isContainmentCellOperational(state.world, c));
        const poor = state.funds < (choice.cost || 0);
        const disabled = techLocked || transferBlocked || noCell || poor;
        let reason = techLocked ? '需 C3 科技' : transferBlocked ? '已有待入舱或暂存异常' : noCell ? '暂无有效空房' : choice.cost ? `₵${choice.cost}` : '无预算消耗';
        if (def.id === 'black_market_fallout' && choice.id === 'surrender_asset') {
          const asset = selectBlackMarketSurrenderAsset(state.inventory);
          reason = asset ? `交出：${asset.label}` : '无库存（改扣₵85+问询）';
        }
        const tagsHtml = Array.isArray(choice.tags) && choice.tags.length
          ? `<div class="event-choice-tags">${choice.tags.map((t) => `<span class="event-choice-tag">${t}</span>`).join('')}</div>`
          : '';
        return `<button class="event-choice-btn" data-event-choice="${choice.id}" type="button" ${disabled ? 'disabled' : ''}><strong>${choice.label}</strong><span>${choice.detail}${tagsHtml}</span><small class="event-choice-meta">${reason}</small></button>`;
      }).join('');
      const dismissBtn = def.dismissible
        ? `<button class="event-dismiss-btn" data-dismiss-event type="button">搁置/驳回</button>`
        : '';
      html += `<article class="event-card" data-event-dynamic><div class="event-card-head-row"><div class="event-card-kicker">${def.kicker}</div>${dismissBtn}</div><h3>${def.title}</h3><p>${def.description}</p>${target}<div class="event-choice-list">${choices}</div></article>`;
    }
  } else html += '<div class="event-empty" data-event-dynamic>当前频道平静，暂无待处置电报。</div>';
  state.timedEvents.forEach((timed) => {
    const meta = timed.type === 'inspection'
      ? { title: 'GOC 稽查中', cls: '' }
      : timed.type === 'goc_strict_inspection'
        ? { title: 'GOC 高压复核中', cls: 'is-danger' }
        : timed.type === 'blood_moon'
          ? { title: timed.mitigated ? '血月共振（屏蔽中）' : '血月异常共振', cls: 'is-crimson' }
          : { title: '区域供电检修中', cls: '' };
    html += `<div class="event-transfer-card ${meta.cls}" data-event-dynamic><strong>${meta.title}</strong><span data-event-countdown="${timed.id}">剩余 ${Math.max(0, Math.ceil(timed.left))} 秒，效果将在时间推进后结算。</span></div>`;
  });
  const goi = normalizeGoiState(state.goiState);
  const gocLabel = goi.gocUltimatumArmed ? '复核预警' : goi.gocStanding >= 1 ? `良好 +${goi.gocStanding}` : goi.gocStanding < 0 ? `紧张 ${goi.gocStanding}` : '中立';
  const gocCls = goi.gocUltimatumArmed || goi.gocStanding < 0 ? 'is-warn' : goi.gocStanding > 0 ? 'is-good' : '';
  const marketCls = goi.blackMarketHeat > 0 ? 'is-warn' : '';
  html += `
    <div class="goi-intel-strip" data-event-dynamic>
      <div class="goi-intel-cell"><small>GOC 外交</small><strong class="${gocCls}">${gocLabel}</strong></div>
      <div class="goi-intel-cell"><small>黑市热度</small><strong class="${marketCls}">${goi.blackMarketHeat > 0 ? `追踪 LV.${goi.blackMarketHeat}` : '清白'}</strong></div>
      <div class="goi-intel-cell"><small>击退分裂者</small><strong>${goi.ciRaidsRepelled} 波</strong></div>
    </div>
  `;
  body.insertAdjacentHTML('afterbegin', html);

  const queue = $('eventQueueList');
  if (queue) queue.innerHTML = state.eventQueue.length
    ? state.eventQueue.map((event, i) => `<button class="event-queue-item event-queue-item-btn" data-promote-event="${i}" type="button"><span><strong>${i + 1}.</strong> ${getEventDef(event.defId)?.title || '未知电报'}</span><small>点击优先处理</small></button>`).join('')
    : '<div class="event-empty">队列空闲。新周期会自动送达一封电报，最多保留两条。</div>';
  const log = $('eventLogList');
  if (log) log.innerHTML = state.eventLog.length
    ? state.eventLog.map((entry) => `<div class="event-log-item"><small>周期 ${String(entry.cycle).padStart(2, '0')} · ${entry.title}</small><span>${entry.text}</span></div>`).join('')
    : '<div class="event-empty">尚无处置记录。</div>';
  const request = $('btnRequestEvent');
  const full = pendingCount >= 3;
  const used = state.requestEventCycle === state.cycle;
  if (request) request.disabled = full || used || state.funds < 30;
  const hint = $('eventRequestHint');
  if (hint) hint.textContent = full ? '队列已满，请先处理电报。' : used ? '本周期人工频道已使用。' : '每周期可申请一次，世界不会暂停。';
  updateZoomPillVisibility();
}

function updateEventClocks() {
  state.timedEvents.forEach((timed) => {
    const node = document.querySelector(`[data-event-countdown="${timed.id}"]`);
    if (node) node.textContent = `剩余 ${Math.max(0, Math.ceil(timed.left))} 秒，效果将在时间推进后结算。`;
  });
}

function getCellDoor(cell) {
  return state.world.doors.find((d) => d.tx === cell.doorX && d.ty === cell.doorY) || null;
}

function upgradeCellDoor(cell) {
  const door = getCellDoor(cell);
  if (!door || door.type === 'remote') return;
  if (isRepairContested(door.tx, door.ty)) { pushTicker('异常仍在附近活动，无法安全升级门禁！', 'warn'); return; }
  const nextType = door.type === 'std' ? 'blast' : 'remote';
  const cost = nextType === 'blast' ? 40 : 65;
  if (state.funds < cost) { pushTicker(`预算不足：门禁升级需要 ₵${cost}。`, 'warn'); return; }
  const spec = DOOR_SPECS[nextType];
  state.funds -= cost;
  door.type = nextType;
  door.label = spec.name;
  door.maxHp = spec.maxHp;
  door.hp = spec.maxHp;
  door.broken = false;
  door.mode = cell.sealed ? 'locked' : 'auto';
  recomputePowerGrid(state.world);
  sound.playStamp();
  pushTicker(`[门禁升级] ${cell.id} 已换装【${spec.name}】${nextType === 'remote' ? '，请检查供电' : ''}。`, 'good');
  updateHUD();
  openInspectorForCell(cell.id);
  scheduleSave();
}

function toggleCellLight(cell) {
  cell.lightOn = cell.lightOn === false;
  sound.playClick();
  pushTicker(`${cell.id} 照明已${cell.lightOn ? '开启' : '关闭'}。`, 'info');
  openInspectorForCell(cell.id);
  scheduleSave();
}

function toggleCellSeal(cell) {
  const doors = getCellDoors(state.world, cell);
  if (doors.length === 0 || doors.some((door) => door.broken)) { pushTicker(cell.id + ' 没有完整有效的门禁组。', 'warn'); return; }
  const locked = !doors.every((door) => door.mode === 'locked');
  doors.forEach((door) => {
    door.mode = locked ? 'locked' : 'auto';
    if (locked) door.openAmt = 0;
  });
  cell.sealed = locked;
  sound.playStamp();
  pushTicker(cell.id + (locked ? ' 已封锁全部出入口。' : ' 已解除全部出入口封锁。'), 'info');
  openInspectorForCell(cell.id);
  scheduleSave();
}

function beginAnomalyRelocation(cell) {
  if (!cell.anomaly || cell.anomaly.anomalyData.breached) { pushTicker('失控异常不能直接迁移，请先完成镇压。', 'warn'); return; }
  if (state.pendingAnomaly || state.deferredAnomaly) { pushTicker('已有待入舱或暂存异常，请先完成当前转运。', 'warn'); return; }
  const hasTarget = state.world.cells.some((c) => c.id !== cell.id && !c.anomaly && isContainmentCellOperational(state.world, c));
  if (!hasTarget) { pushTicker('暂无其他有效空收容室，请先建造或修复目标房间。', 'warn'); return; }
  const anomaly = cell.anomaly;
  cell.anomaly = null;
  anomaly.cellId = null;
  state.pendingAnomaly = anomaly.anomalyData;
  state.transfer = { id: uid('transfer'), floor: DEFAULT_FLOOR, targetCellId: null, originCellId: cell.id, path: [], anomaly };
  ensureEntityFloor(anomaly);
  closeInspectorDrawer();
  setCategory('select');
  pushTicker(`[室内迁移] ${anomaly.name} 已离开 ${cell.id}，请选择新的收容室。`, 'info');
  updateHUD();
  scheduleSave();
}

function createContainmentRuleSummary(cell) {
  const anomalyData = cell.anomaly?.anomalyData;
  const evaluation = evaluateContainment(state.world, cell, { sraRadiusMult: getCurrentTechMods().sraRadiusMult || 1 });
  const research = getAnomalyResearchView(anomalyData, evaluation);
  const env = evaluation.environment || {};
  const obs = Math.max(0, Math.min(3, Math.floor(Number(anomalyData?.observation || 0))));
  const wrap = document.createElement('div');
  wrap.className = 'room-quick-actions containment-rule-summary';
  const envPills = [
    { label: env.isolated ? '铅壁隔离' : '常规地面', on: env.isolated },
    { label: env.lightOn ? '照明开启' : '照明关闭', on: env.lightOn },
    { label: env.coveredByCamera ? 'CCTV 监控' : '无监控', on: env.coveredByCamera },
    { label: env.coveredBySra ? '稳定锚' : '无稳定锚', on: env.coveredBySra },
    { label: env.coveredByFaraday ? '法拉第笼' : '无屏蔽笼', on: env.coveredByFaraday },
    { label: env.coveredByDamper ? '声学阻尼' : '无阻尼器', on: env.coveredByDamper },
    { label: env.coveredByCryo ? '低温抑焰' : '无抑焰喷淋', on: env.coveredByCryo },
  ];
  const traitText = [
    research.traitLabels.length ? research.traitLabels.join(' · ') : '未鉴定特性',
    research.unknownTraitCount > 0 ? `待研究 ×${research.unknownTraitCount}` : '',
  ].filter(Boolean).join(' · ');
  const knownFactors = research.factors.map((factor) => `${factor.label}${factor.sourceCellId ? `（${factor.sourceCellId}）` : ''}`);
  if (research.hasUnknownActiveFactors) knownFactors.push('存在未验证环境反应');
  const obsGuide = obs < 3
    ? `<div class="room-status-line" style="color:#26486e;"><span>档案解密 ${obs}/3</span><span>下次巡检解锁 2 项指标 + 1 条规则 + 拨款与洞察</span></div>`
    : '<div class="room-status-line" style="color:#1e5742;"><span>档案解密 3/3</span><span>已享 +45% 长期收容津贴加成</span></div>';

  wrap.innerHTML = `
    <div class="room-quick-title">物理收容环境监测与研究（${research.level}/3）</div>
    <div class="env-pill-row">${envPills.map((p) => `<span class="env-pill ${p.on ? 'is-on' : ''}">${p.label}</span>`).join('')}</div>
    ${obsGuide}
    <div class="room-status-line"><span>${traitText}</span><span>压迫 ${research.pressureText}</span></div>
    ${research.mutation ? `<div class="room-status-line"><span>已确认变异</span><span>${research.mutation.label}</span></div>` : ''}
    <div class="room-status-line"><span>${knownFactors.join('；') || '尚无环境证据，请通过物理建房/设施布置后巡检验证'}</span></div>
    ${research.experiments.length ? `<div class="room-quick-title">实验日志</div>${research.experiments.map((entry) => `<div class="room-status-line"><span>T+${entry.time.toFixed(1)}s</span><span>${entry.text}${entry.sourceCellId ? `（${entry.sourceCellId}）` : ''}</span></div>`).join('')}` : ''}`;
  return wrap;
}

function createRoomQuickActions(cell) {
  const wrap = document.createElement('div');
  wrap.className = 'room-quick-actions';
  const door = getCellDoor(cell);
  const nextType = door?.type === 'std' ? 'blast' : door?.type === 'blast' ? 'remote' : null;
  const upgradeCost = nextType === 'blast' ? 40 : 65;
  const canRelocate = Boolean(cell.anomaly && !cell.anomaly.anomalyData.breached && !state.pendingAnomaly && !state.deferredAnomaly);
  wrap.innerHTML = `
    <div class="room-quick-title">房间快捷操作</div>
    <div class="room-status-line"><span>门禁 ${door ? `${door.label} · ${Math.ceil(door.hp)}/${door.maxHp}` : '无有效门'}</span><span>${cell.isolated ? '铅壁隔离' : '常规结构'} · ${cell.lightOn === false ? '照明关闭' : '照明开启'}</span></div>
    <div class="room-action-grid">
      ${cell.anomaly ? `<button class="btn" data-room-action="relocate" ${canRelocate ? '' : 'disabled'}>迁移异常</button>` : ''}
      <button class="btn" data-room-action="upgrade" ${nextType && state.funds >= upgradeCost ? '' : 'disabled'}>${nextType ? `升级${nextType === 'blast' ? '防爆门' : '远程闸'} ₵${upgradeCost}` : '门禁已满级'}</button>
      <button class="btn" data-room-action="light">${cell.lightOn === false ? '开启照明' : '关闭照明'}</button>
      <button class="btn" data-room-action="seal" ${door && !door.broken ? '' : 'disabled'}>${door?.mode === 'locked' ? '解除封锁' : '封锁房间'}</button>
    </div>`;
  wrap.querySelector('[data-room-action="relocate"]')?.addEventListener('click', () => beginAnomalyRelocation(cell));
  wrap.querySelector('[data-room-action="upgrade"]')?.addEventListener('click', () => upgradeCellDoor(cell));
  wrap.querySelector('[data-room-action="light"]')?.addEventListener('click', () => toggleCellLight(cell));
  wrap.querySelector('[data-room-action="seal"]')?.addEventListener('click', () => toggleCellSeal(cell));
  return wrap;
}

/* --- 3D Inspector Drawer (with Direct Fieldwork Dispatch & Room Actions) --- */
function openInspectorForCell(cellId) {
  const cell = state.world.cells.find((c) => c.id === cellId);
  if (!cell) return;
  state.selectedCellId = cellId;
  if (cell.anomaly) touchAntimemeCard(cell.anomaly);
  sound.playClick();

  const drawer = $('inspectDrawer');
  const mount = $('inspectMount');
  const extra = $('inspectExtraControls');
  mount.innerHTML = '';
  extra.innerHTML = '';
  inspectorDioramaCanvas = null;

  if (cell.anomaly) {
    $('inspectHeaderCode').textContent = `${cell.id} · ${cell.anomaly.code}`;
    const fullCard = createFullCardElement(cell.anomaly.anomalyData, state.tick, null, state.artStyle);
    fullCard.style.width = '276px';
    inspectorDioramaCanvas = fullCard.querySelector('.full-diorama-canvas');
    mount.appendChild(fullCard);
  } else {
    $('inspectHeaderCode').textContent = `${cell.id} · 空收容室`;
    const empty = document.createElement('div');
    empty.className = 'room-empty-card';
    empty.innerHTML = `<strong>可用收容空间</strong><span>${isContainmentCellOperational(state.world, cell) ? '结构、门禁与入口通道有效。' : '收容资格失效，请检查门禁与通道。'}</span><small>${cell.isolated ? '双层铅壁隔离结构' : '常规混凝土收容结构'}</small>`;
    mount.appendChild(empty);
  }

  if (cell.anomaly) {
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
  }
  if (cell.anomaly) extra.appendChild(createContainmentRuleSummary(cell));
  extra.appendChild(createRoomQuickActions(cell));

  drawer?.classList.add('open');
  updateZoomPillVisibility();
}

function closeInspectorDrawer() {
  state.selectedCellId = null;
  inspectorDioramaCanvas = null;
  $('inspectDrawer')?.classList.remove('open');
  updateZoomPillVisibility();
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
  // True tree layout: each branch is a horizontal node chain T1 -> T2 -> T3.
  // Nodes are compact pips (state dot + code + short name); a shared detail strip below
  // shows the selected node's description + research action. Coloured rails link the chain.
  let selected = state._techSelected && getTechNode(state._techSelected) ? state._techSelected : null;
  const detail = document.createElement('div');
  detail.className = 'tech-detail-strip';
  const renderDetail = () => {
    const node = selected ? getTechNode(selected) : null;
    if (!node) { detail.innerHTML = '<span class="tech-detail-hint">点击节点查看详情并研发</span>'; return; }
    const unlocked = state.unlockedTechs.has(node.id);
    const chk = canUnlockTech(node.id, { funds: state.funds, insights: state.insights, unlockedTechs: state.unlockedTechs, clearance });
    detail.innerHTML = `
      <div class="tech-detail-main">
        <div class="tech-detail-head"><span class="tech-node-code">${node.id}</span> <strong>${node.name}</strong> <span class="tech-node-tier">T${node.tier}</span></div>
        <div class="tech-detail-desc">${node.summary}</div>
      </div>
      <div class="tech-detail-side">
        <div class="tech-detail-cost">₵${node.costFunds} · 洞察${node.insightCost}</div>
        <button class="tech-node-btn ${unlocked ? 'done' : chk.ok ? 'ready' : ''}" ${unlocked || !chk.ok ? 'disabled' : ''}>${unlocked ? '已激活' : chk.ok ? '立即研发' : chk.reason}</button>
      </div>
    `;
    if (!unlocked && chk.ok) detail.querySelector('button').addEventListener('click', () => unlockTechNode(node.id));
  };

  TECH_BRANCHES.forEach((branch) => {
    const lane = document.createElement('div');
    lane.className = 'tech-lane';
    lane.style.setProperty('--lane-accent', branch.accent);
    const laneNodes = TECH_NODES.filter((n) => n.branch === branch.id).sort((a, b) => a.tier - b.tier);
    const head = document.createElement('div');
    head.className = 'tech-lane-head';
    head.innerHTML = `<span class="tech-lane-title">${branch.name}</span><span class="tech-lane-sub">${branch.insightLabel}</span>`;
    lane.appendChild(head);
    const track = document.createElement('div');
    track.className = 'tech-lane-track';
    laneNodes.forEach((node, idx) => {
      const unlocked = state.unlockedTechs.has(node.id);
      const chk = canUnlockTech(node.id, { funds: state.funds, insights: state.insights, unlockedTechs: state.unlockedTechs, clearance });
      const stateCls = unlocked ? 'is-unlocked' : chk.ok ? 'is-ready' : 'is-locked';
      if (idx > 0) {
        const prev = laneNodes[idx - 1];
        const prevUnlocked = state.unlockedTechs.has(prev.id);
        const conn = document.createElement('div');
        conn.className = `tech-rail ${prevUnlocked ? 'is-passed' : 'is-blocked'}`;
        track.appendChild(conn);
      }
      const pip = document.createElement('button');
      pip.type = 'button';
      pip.className = `tech-pip ${stateCls}${selected === node.id ? ' is-selected' : ''}`;
      pip.innerHTML = `<span class="tech-pip-dot"></span><span class="tech-pip-body"><span class="tech-pip-code">${node.id}</span><span class="tech-pip-name">${node.name}</span></span>`;
      pip.addEventListener('click', () => { state._techSelected = node.id; sound.playClick(); openTechModal(); });
      track.appendChild(pip);
    });
    lane.appendChild(track);
    grid.appendChild(lane);
  });
  grid.appendChild(detail);
  renderDetail();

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
  const payment = spendInsights(state.insights, node.insightType, node.insightCost);
  if (!payment.ok) { pushTicker('科研洞察不足，研发未提交。', 'warn'); return; }
  state.funds -= node.costFunds;
  state.insights = payment.insights;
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

const INLINE_DISCOVERY_LABELS = {
  work_with_ego: '特工穿戴逆向 E.G.O 武装',
  work_safe_amnestics: '记忆删除剂紧急稳控异常',
  work_mnestics_antimeme: 'W级记忆强化剂显影锁定逆模因',
};

function getDiscoveryLabelById(id) {
  const rule = RECIPE_REGISTRY.find((r) => r.id === id);
  return rule?.discoveryLabel || INLINE_DISCOVERY_LABELS[id] || id;
}

function populateOpsModalOptions() {
  const total = getTotalRecipeCount('pa');
  if ($('opsRecipeTotal')) $('opsRecipeTotal').textContent = String(total);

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
  if ($('opsSlotA')) $('opsSlotA').innerHTML = html;
  if ($('opsSlotB')) $('opsSlotB').innerHTML = `<option value="">（无样本 B）</option>${html}`;

  const box = $('opsDiscoveredBox');
  if (box) {
    const found = state.meta.discoveredRecipes || [];
    const tags = found.length
      ? `<div class="ops-discovered-tags">${found.map((id) => `<span class="ops-discovered-tag">${getDiscoveryLabelById(id)}</span>`).join('')}</div>`
      : '<div style="margin-top:4px;color:var(--muted);">尚未试出隐藏配方；请观察异常档案线索或在现场试验协议。</div>';
    box.innerHTML = `<strong>已记录隐秘实验（${found.length} / ${total}）</strong>${tags}`;
  }
}

function setOpsStudyFeedback(tone, text) {
  const fb = $('opsStudyFeedback');
  if (!fb) return;
  if (!text) {
    fb.hidden = true;
    fb.textContent = '';
    fb.className = 'ops-feedback';
    return;
  }
  fb.hidden = false;
  fb.textContent = text;
  fb.className = `ops-feedback ${tone === 'good' ? 'is-good' : tone === 'warn' ? 'is-warn' : ''}`;
}

function openOpsModal() {
  sound.playClick();
  populateOpsModalOptions();
  renderDiploPanel();
  setOpsStudyFeedback(null, '');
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
      if (spec?.kind === 'anomaly' || spec?.kind === 'personnel') return spec;
      if (spec?.kind === 'ego') state.inventory.egos.push({ id: uid('ego'), name: spec.name, tier: spec.tier || 'WAW' });
      else if (spec?.kind === 'clue') state.inventory.clues.push({ id: uid('clue'), name: spec.name, tier: spec.tier || 'HE' });
      else if (spec?.protoId === 'amnestics') state.inventory.amnestics += 1;
      else if (spec?.protoId === 'mnestics') state.inventory.mnestics += 1;
      else throw new Error('Unsupported PA recipe output: ' + (spec?.protoId || spec?.kind || 'unknown'));
      return spec;
    },
    addFunds: (d) => { state.funds = Math.max(0, state.funds + d); },
    addInsight: (dom, amt = 1) => { state.insights[DOMAIN_META[dom] ? dom : 'reality'] += amt; },
    spawnEnergy: (n) => { state.funds += n * 70; },
    spawnSingularity: () => { state.funds += 220; },
    spawnPouch: (_packId) => { queueRandomEvent('anomaly_transfer', false, { highRisk: true }); },
    spawnMtf: (_x, _y, name) => spawnStaffAtEntrance('mtf', name),
    spawnClue: (name, _s, tier) => state.inventory.clues.push({ id: uid('clue'), name, tier: tier || 'HE' }),
    spawnProtocol: (pid) => { if (pid === 'mnestics') state.inventory.mnestics += 1; else state.inventory.amnestics += 1; },
    addHume: (d) => { state.hume = Math.max(0.04, Math.min(1.08, state.hume + d)); },
    triggerBreach: (target, r) => {
      const cell = state.world.cells.find((candidate) => candidate.id === target?.id && candidate.anomaly);
      if (cell) triggerCellBreach(cell, r);
    },
    consumeTarget: (target) => {
      const cell = state.world.cells.find((candidate) => candidate.id === target?.id && candidate.anomaly);
      if (cell) cell.anomaly = null;
    },
    recordDiscovery,
    log: pushTicker,
  };
}

function runStudyOp() {
  const a = resolveOpsTarget($('opsSlotA')?.value);
  const b = resolveOpsTarget($('opsSlotB')?.value);
  if (!a || (b && $('opsSlotA').value === $('opsSlotB').value)) {
    setOpsStudyFeedback('warn', '请选择有效样本（样本 A 与样本 B 不能完全相同）。');
    return;
  }
  if (a.src === 'clue' && b?.src === 'clue' && (state.activeEvent ? 1 : 0) + state.eventQueue.length >= 3) {
    const msg = '调度队列已满，密文未消耗；请先处理现有电报。';
    setOpsStudyFeedback('warn', msg);
    pushTicker(msg, 'warn');
    return;
  }
  const studySlots = [{ key: 'a', card: a.card }, { key: 'b', card: b ? b.card : null }];
  let matchedSummary = '';
  const api = buildRecipeApi();
  const baseLog = api.log;
  api.log = (msg, tone) => {
    matchedSummary = msg;
    baseLog(msg, tone);
  };
  const matched = matchAndExecuteRecipe({ kind: 'study', x: 0, y: 0, slots: studySlots }, api, { mode: 'pa' });
  if (matched) {
    if (a.src === 'amn') state.inventory.amnestics = Math.max(0, state.inventory.amnestics - 1);
    if (a.src === 'mn') state.inventory.mnestics = Math.max(0, state.inventory.mnestics - 1);
    if (a.src === 'clue') state.inventory.clues = state.inventory.clues.filter((x) => x.id !== a.clue.id);
    if (b?.src === 'amn') state.inventory.amnestics = Math.max(0, state.inventory.amnestics - 1);
    if (b?.src === 'mn') state.inventory.mnestics = Math.max(0, state.inventory.mnestics - 1);
    if (b?.src === 'clue') state.inventory.clues = state.inventory.clues.filter((x) => x.id !== b.clue.id);
    sound.playReveal('HE');
    populateOpsModalOptions();
    setOpsStudyFeedback('good', matchedSummary || '交叉实验成功触发隐秘反应！');
  } else {
    const diag = diagnoseStudyAttempt(studySlots, { mode: 'pa' });
    setOpsStudyFeedback(diag.tone, diag.message);
    pushTicker(`[交叉研究诊断] ${diag.message}`, 'info');
  }
  updateHUD();
  scheduleSave();
}

function renderDiploPanel() {
  const host = $('diploFactions');
  if (!host) return;
  const view = getFactionView(state.goiState);
  const cell = (label, f) => `<div class="diplo-faction-cell"><small>${label}</small><strong class="diplo-tone-${f.tone}">${f.label}</strong></div>`;
  host.innerHTML = [
    cell('GOC', view.goc),
    cell('黑市', view.blackMarket),
    cell('混沌分裂者', view.chaosInsurgency),
    cell('蛇之手', view.serpentHand),
  ].join('');
  const gw = planGocGoodwill(state.goiState, state.funds);
  const gwBtn = $('btnDiploGoodwill');
  if (gwBtn) {
    gwBtn.disabled = !gw.ok;
    gwBtn.textContent = `向 GOC 交好（₵${gw.cost}）`;
    gwBtn.title = gw.reason || '消耗预算提升 GOC 关系，撤销在途通牒。';
  }
  const fc = planForecast(state.goiState, state.insights);
  const fcBtn = $('btnDiploForecast');
  if (fcBtn) {
    fcBtn.disabled = !fc.ok;
    fcBtn.textContent = '情报预判（洞察 1）';
    fcBtn.title = fc.reason || '消耗 1 点洞察，预报下一次外部威胁。';
  }
}

function handleDiploGoodwill() {
  const plan = planGocGoodwill(state.goiState, state.funds);
  if (!plan.ok) { pushTicker(plan.reason || '当前无法交好。', 'warn'); return; }
  state.funds -= plan.cost;
  state.goiState = normalizeGoiState(state.goiState);
  state.goiState.gocStanding = Math.min(5, Number(state.goiState.gocStanding || 0) + plan.standingDelta);
  if (plan.disarmUltimatum) {
    state.goiState.gocUltimatumArmed = false;
    state.goiState.pendingFollowups = state.goiState.pendingFollowups.filter((f) => f.defId !== 'goc_ultimatum');
  }
  sound.playStamp();
  pushTicker(`[外交交好] 已向 GOC 递交合作档案（-₵${plan.cost}），关系改善 +${plan.standingDelta}${plan.disarmUltimatum ? '，在途通牒已撤销' : ''}。`, 'good');
  renderDiploPanel();
  updateHUD();
  scheduleSave();
}

function handleDiploForecast() {
  const plan = planForecast(state.goiState, state.insights);
  if (!plan.ok) { pushTicker(plan.reason || '无法预判。', 'warn'); return; }
  // spend 1 insight from the richest domain
  const doms = ['reality', 'memetic', 'antimeme', 'entity'];
  const richest = doms.reduce((a, b) => (Number(state.insights[b] || 0) > Number(state.insights[a] || 0) ? b : a), 'reality');
  state.insights[richest] = Math.max(0, Number(state.insights[richest] || 0) - 1);
  sound.playReveal('HE');
  const t = plan.threat;
  pushTicker(`[情报预判] 破译外部通讯：${t.label}（预计第 ${t.dueCycle} 周期）。已消耗 1 点洞察。`, 'good');
  renderDiploPanel();
  updateHUD();
  scheduleSave();
}

function updateCodexFooter() {
  if ($('btnNewRunFromCodex')) $('btnNewRunFromCodex').textContent = '开启新局…';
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
  $('codexStatsRow').innerHTML = `
    <div class="codex-stat-box"><small>最高存活周期</small><strong>DAY ${String(state.meta.bestCycle).padStart(2, '0')}</strong></div>
    <div class="codex-stat-box"><small>已收录异常</small><strong>${state.meta.discoveredAnomalies.length} / ${ALL_ANOMALIES.length}</strong></div>
    <div class="codex-stat-box"><small>已试出隐秘配方</small><strong>${state.meta.discoveredRecipes.length} / ${getTotalRecipeCount('pa')}</strong></div>
  `;
  $('codexGrid').innerHTML = ALL_ANOMALIES.map((a) => {
    const ok = state.meta.discoveredAnomalies.includes(a.code);
    return `<div class="codex-item ${ok ? '' : 'locked'}" data-tier="${a.tier}"><div><div style="font-size:12.5px;font-weight:800;">${ok ? a.name : '████████ [未收容]'}</div><div style="font-family:var(--mono);font-size:10px;color:var(--muted);">${a.code} · ${ok ? a.scpClass : 'CLASSIFIED'}</div></div><span class="dc-tier">${a.tier}</span></div>`;
  }).join('');
  updateCodexFooter();
  $('codexModal')?.classList.add('open');
}

/* =========================================================
   PHASE C: SAVE MANAGER, JSON EXPORT/IMPORT & NEW RUN DIALOG
   ========================================================= */
function formatSaveTimestamp(value) {
  const time = Number(value);
  if (!Number.isFinite(time) || time <= 0) return '时间未知';
  const t = new Date(time);
  const pad = (n) => String(n).padStart(2, '0');
  return `${t.getFullYear()}-${pad(t.getMonth() + 1)}-${pad(t.getDate())} ${pad(t.getHours())}:${pad(t.getMinutes())}`;
}

function describeSnapshotSummary(summary) {
  const info = summary || {};
  const parts = [
    `周期 ${String(info.cycle || 1).padStart(2, '0')}`,
    `预算 ₵${Math.round(Number(info.funds || 0))}`,
    `在编 ${info.staffAlive ?? 0}/${info.staffTotal ?? 0}`,
    `收容 ${info.anomalies ?? 0}`,
  ];
  if (info.raiders) parts.push(`入侵 ×${info.raiders}`);
  if (info.breaches) parts.push(`突破 ×${info.breaches}`);
  return parts.join(' · ');
}

function setSaveManagerStatus(message, tone = 'info') {
  const el = $('saveManagerStatus');
  if (!el) return;
  el.textContent = message;
  el.dataset.tone = tone;
}

function downloadTextFile(filename, text) {
  const blob = new Blob([text], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.rel = 'noopener';
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

function openSaveModal() {
  sound.playClick();
  state.saveArmed = null;
  setSaveManagerStatus('');
  renderSaveManager();
  $('saveModal')?.classList.add('open');
}

function closeSaveModal() {
  state.saveArmed = null;
  $('saveModal')?.classList.remove('open');
}

function renderSaveManager() {
  const list = $('saveSlotList');
  if (!list) return;
  const slots = listSlots(localStorage, { width: GRID_W, height: GRID_H });
  list.innerHTML = slots.map((slot) => renderSaveSlotRow(slot)).join('');
  const current = $('saveCurrentSummary');
  if (!current) return;
  const preset = getRunDifficulty();
  let summary = null;
  try { summary = summarizeRunSnapshot(buildRunSnapshot()); } catch {}
  const autosave = state.lastSavedAt ? `自动存档 ${formatSaveTimestamp(state.lastSavedAt)}` : '自动存档：尚未写入';
  current.innerHTML = summary
    ? `<div class="save-current-line"><strong>当前进度</strong><span>${describeSnapshotSummary(summary)}</span></div>
       <div class="save-current-line"><span>难度 ${preset.label}（${preset.kicker}）</span><span>${autosave}</span></div>`
    : `<div class="save-current-line"><span>当前进度无法生成快照。</span><span>${autosave}</span></div>`;
}

function renderSaveSlotRow(slot) {
  const armed = state.saveArmed && state.saveArmed.slotId === slot.slotId ? state.saveArmed.action : null;
  const usable = slot.status === 'ok';
  let main;
  if (usable) {
    const preset = getDifficultyPreset(slot.summary.difficulty);
    main = `<div class="save-slot-title"><strong>槽位 ${slot.slotId}</strong><span>${escapeSaveText(slot.label || '手动存档')}</span></div>
      <div class="save-slot-meta">${describeSnapshotSummary(slot.summary)}</div>
      <div class="save-slot-meta">难度 ${preset.label} · ${formatSaveTimestamp(slot.summary.savedAt)} · ${escapeSaveText(slot.appVersion || '未知版本')} · ${Math.max(1, Math.round(slot.bytes / 1024))} KB</div>`;
  } else if (slot.status === 'corrupt' || slot.status === 'error') {
    main = `<div class="save-slot-title"><strong>槽位 ${slot.slotId}</strong><span class="is-warn">存档不可用</span></div>
      <div class="save-slot-meta">${escapeSaveText(slot.error || '无法解析该槽位内容')}（可删除后重新保存）</div>`;
  } else {
    main = `<div class="save-slot-title"><strong>槽位 ${slot.slotId}</strong><span>空槽位</span></div>
      <div class="save-slot-meta">尚未写入任何手动存档。</div>`;
  }
  const button = (action, text, { cls = '', disabled = false } = {}) =>
    `<button class="btn ${cls}" type="button" data-save-action="${action}" data-slot-id="${slot.slotId}"${disabled ? ' disabled' : ''}>${text}</button>`;
  return `<div class="save-slot-row" data-slot-status="${slot.status}">
    <div class="save-slot-main">${main}</div>
    <div class="save-slot-actions">
      ${button('save', armed === 'save' ? '确认覆盖' : '保存', { cls: armed === 'save' ? 'btn-danger active' : '' })}
      ${button('load', armed === 'load' ? '确认载入' : '载入', { cls: armed === 'load' ? 'btn-danger active' : '', disabled: !usable })}
      ${button('export', '导出 JSON', { disabled: !usable })}
      ${button('delete', armed === 'delete' ? '确认删除' : '删除', { cls: `btn-danger${armed === 'delete' ? ' active' : ''}`, disabled: slot.status === 'empty' })}
    </div>
  </div>`;
}

function handleSaveSlotAction(slotId, action) {
  const id = normalizeSlotId(slotId);
  if (id === null) return;
  const slot = readSlot(localStorage, id, { width: GRID_W, height: GRID_H });
  const destructive = action === 'load' || action === 'delete' || (action === 'save' && slot.status === 'ok');
  const armed = Boolean(state.saveArmed && state.saveArmed.slotId === id && state.saveArmed.action === action);
  if (destructive && !armed) {
    state.saveArmed = { slotId: id, action };
    sound.playClick();
    renderSaveManager();
    return;
  }
  state.saveArmed = null;
  if (action === 'save') saveCurrentRunToSlot(id);
  else if (action === 'load') loadRunFromSlot(slot);
  else if (action === 'export') exportSlotToJson(slot);
  else if (action === 'delete') removeSaveSlot(id);
  renderSaveManager();
}

function saveCurrentRunToSlot(slotId) {
  if (state.gameOver) {
    setSaveManagerStatus('本局已结案，无法再手动存档；可载入其他槽位或导入 JSON。', 'warn');
    return;
  }
  let snapshot;
  try {
    snapshot = buildRunSnapshot();
  } catch (error) {
    setSaveManagerStatus('生成存档快照失败：' + (error?.message || error), 'warn');
    return;
  }
  const result = writeSlot(localStorage, slotId, snapshot, {
    label: `${getRunDifficulty().label} · 周期 ${String(state.cycle).padStart(2, '0')}`,
    appVersion: APP_VERSION,
    width: GRID_W,
    height: GRID_H,
  });
  if (!result.ok) {
    setSaveManagerStatus(result.error, 'warn');
    return;
  }
  sound.playStamp();
  setSaveManagerStatus(`已保存到槽位 ${slotId}（${Math.max(1, Math.round(result.bytes / 1024))} KB）。`, 'good');
}

/* Staged loads validate first, then write the autosave key and reload so restore stays a single commit. */
function commitStagedRun(raw, difficultyId) {
  const parsed = parseSaveText(raw, { width: GRID_W, height: GRID_H });
  if (!parsed.ok) {
    setSaveManagerStatus(parsed.error, 'warn');
    return false;
  }
  const nextDifficulty = normalizeDifficultyId(difficultyId || parsed.summary.difficulty || state.difficulty);
  suppressAutoSave = true;
  try {
    localStorage.setItem(PA_SAVE_KEY, JSON.stringify(parsed.snapshot));
    localStorage.setItem(SETTINGS_KEY, JSON.stringify({ difficulty: nextDifficulty }));
  } catch (error) {
    suppressAutoSave = false;
    setSaveManagerStatus('写入自动档失败：' + (error?.message || error), 'warn');
    return false;
  }
  location.reload();
  return true;
}

function loadRunFromSlot(slot) {
  if (slot.status !== 'ok') {
    setSaveManagerStatus(slot.error || '该槽位没有可载入的存档。', 'warn');
    return;
  }
  commitStagedRun(slot.raw, slot.summary?.difficulty);
}

function exportSlotToJson(slot) {
  if (slot.status !== 'ok') {
    setSaveManagerStatus('该槽位没有可导出的存档。', 'warn');
    return;
  }
  try {
    const text = buildExportText(slot.snapshot, { appVersion: APP_VERSION, label: `槽位 ${slot.slotId}`, width: GRID_W, height: GRID_H });
    downloadTextFile(suggestExportFilename(slot.summary), text);
    setSaveManagerStatus(`已导出槽位 ${slot.slotId} 的 JSON。`, 'good');
  } catch (error) {
    setSaveManagerStatus('导出失败：' + (error?.message || error), 'warn');
  }
}

function exportCurrentRun() {
  if (state.gameOver) {
    setSaveManagerStatus('本局已结案，无法导出当前进度；可导出槽位或导入 JSON。', 'warn');
    return;
  }
  let snapshot;
  try {
    snapshot = buildRunSnapshot();
  } catch (error) {
    setSaveManagerStatus('生成存档快照失败：' + (error?.message || error), 'warn');
    return;
  }
  try {
    const text = buildExportText(snapshot, { appVersion: APP_VERSION, label: '当前进度', width: GRID_W, height: GRID_H });
    downloadTextFile(suggestExportFilename(summarizeRunSnapshot(snapshot)), text);
    setSaveManagerStatus('已导出当前进度 JSON。', 'good');
  } catch (error) {
    setSaveManagerStatus('导出失败：' + (error?.message || error), 'warn');
  }
}

function removeSaveSlot(slotId) {
  const result = deleteSlot(localStorage, slotId);
  if (!result.ok) {
    setSaveManagerStatus(result.error, 'warn');
    return;
  }
  sound.playClick();
  setSaveManagerStatus(`已删除槽位 ${slotId} 的存档。`, 'info');
}

function importJsonIntoSlot(text, slotId) {
  const id = normalizeSlotId(slotId);
  if (id === null) {
    setSaveManagerStatus('请先选择要导入的槽位。', 'warn');
    return;
  }
  const parsed = parseSaveText(text, { width: GRID_W, height: GRID_H });
  if (!parsed.ok) {
    setSaveManagerStatus(parsed.error, 'warn');
    return;
  }
  const result = writeSlot(localStorage, id, parsed.snapshot, {
    label: parsed.label || '导入的存档',
    appVersion: parsed.appVersion || APP_VERSION,
    width: GRID_W,
    height: GRID_H,
  });
  if (!result.ok) {
    setSaveManagerStatus(result.error, 'warn');
    return;
  }
  sound.playStamp();
  setSaveManagerStatus(`已导入到槽位 ${id}（${describeSnapshotSummary(parsed.summary)}），点击【载入】即可恢复。`, 'good');
}

async function handleImportFile(file) {
  if (!file) return;
  if (Number(file.size) > MAX_IMPORT_CHARS) {
    setSaveManagerStatus('存档文件过大（超过 4 MB），已拒绝导入。', 'warn');
    return;
  }
  let text = '';
  try {
    text = await file.text();
  } catch (error) {
    setSaveManagerStatus('读取文件失败：' + (error?.message || error), 'warn');
    return;
  }
  importJsonIntoSlot(text, $('saveImportTarget')?.value);
  renderSaveManager();
}

function openNewRunDialog(source = 'codex') {
  state.newRunSource = source;
  state.newRunDifficultyId = normalizeDifficultyId(state.difficulty);
  $('saveModal')?.classList.remove('open');
  $('codexModal')?.classList.remove('open');
  renderNewRunDialog();
  sound.playClick();
  $('newRunModal')?.classList.add('open');
}

function closeNewRunDialog() {
  $('newRunModal')?.classList.remove('open');
  if (state.newRunSource === 'saves') openSaveModal();
  else if (state.newRunSource === 'codex') openCodexModal();
}

function renderNewRunDialog() {
  const list = $('newRunDifficultyList');
  if (list) {
    list.innerHTML = listDifficultyPresets().map((preset) => {
      const selected = preset.id === state.newRunDifficultyId;
      return `<label class="difficulty-option${selected ? ' is-selected' : ''}">
        <input type="radio" name="newRunDifficulty" value="${preset.id}"${selected ? ' checked' : ''} />
        <span class="difficulty-head"><strong>${preset.label}</strong><em>${preset.kicker}</em></span>
        <span class="difficulty-desc">${preset.summary}</span>
        <span class="difficulty-mods">${describeDifficultyModifiers(preset)}</span>
      </label>`;
    }).join('');
  }
  const warn = $('newRunWarning');
  if (!warn) return;
  const archive = `永久档案馆记录（已收录异常 ${state.meta.discoveredAnomalies.length} 项、隐秘配方 ${state.meta.discoveredRecipes.length} 项、最高周期 ${state.meta.bestCycle}）会保留。`;
  warn.innerHTML = state.gameOver
    ? `<p>当前站点已结案。确认后将按所选难度重建 SITE-09。</p><p>${archive}</p>`
    : `<p>当前第 ${String(state.cycle).padStart(2, '0')} 周期、预算 ₵${state.funds}、难度「${getRunDifficulty().label}」的站点进度与全部建筑将被清除，且无法撤销。</p><p>${archive}</p>`;
}

function startNewRun(difficultyId) {
  const id = normalizeDifficultyId(difficultyId);
  suppressAutoSave = true;
  try { localStorage.setItem(SETTINGS_KEY, JSON.stringify({ difficulty: id })); } catch {}
  clearSave();
  location.reload();
}

/* =========================================================
   MAIN 60FPS GAME LOOP & INPUT BINDING
   ========================================================= */
function isModalOpen() {
  return Boolean(
    $('techModal')?.classList.contains('open') ||
    $('codexModal')?.classList.contains('open') ||
    $('opsModal')?.classList.contains('open') ||
    $('victoryModal')?.classList.contains('open') ||
    $('gameoverModal')?.classList.contains('open') ||
    $('saveModal')?.classList.contains('open') ||
    $('newRunModal')?.classList.contains('open'),
  );
}

function setSpeed(spd) {
  if (state.gameOver) return;
  state.speed = spd;
  $('btnPause')?.classList.toggle('active', spd === 0);
  $('btnSpeed1')?.classList.toggle('active', spd === 1);
  $('btnSpeed2')?.classList.toggle('active', spd === 2);
  $('btnSpeed3')?.classList.toggle('active', spd === 3);
  $('pausedPill')?.classList.toggle('show', spd === 0);
  sound.playClick();
}

const keysDown = new Set();
let lastFrame = performance.now();
let tickAccum = 0;

const SIM_STEP = 1 / 60;
let simAccum = 0;

function stepSimulation(simDt) {
  state.simulationTime += simDt;
  if (state.airlockPulseCd > 0) state.airlockPulseCd = Math.max(0, state.airlockPulseCd - simDt);
  state.saveAccum += simDt;
  if (state.saveAccum >= 10) {
    state.saveAccum = 0;
    scheduleSave();
  }
  state.cycleElapsed += simDt;
  if (state.cycleElapsed >= state.cycleDuration) resolveTimeCycle();
  else updateCycleBarDOM();

  stepDoorsAnimation(simDt);
  stepStaffAI(simDt);
  stepAnomalyTransfer(simDt);
  stepBreachRiotAI(simDt);
  stepRaidersAI(simDt);
  stepTimedEvents(simDt);

  state.autonomyAccum += simDt;
  if (state.autonomyAccum >= 0.6) {
    state.autonomyAccum = 0;
    stepStaffAutonomy();
  }

  state.grantCheckAccum += simDt;
  if (state.grantCheckAccum >= 1.5) {
    state.grantCheckAccum = 0;
    checkAndRewardGrants();
  }

  const mannedLabs = getMannedResearchRooms(state.world, state.staff);
  if (mannedLabs.length > 0) {
    state.researchLabAccum += simDt * mannedLabs.length;
    if (state.researchLabAccum >= 18) {
      state.researchLabAccum = 0;
      const occ = getOccupiedCells();
      const targetCell = occ.length ? occ[Math.floor(Math.random() * occ.length)] : null;
      const domains = Object.keys(state.insights);
      const domain = targetCell ? getAnomalyDomain(targetCell.anomaly.anomalyData) : domains[Math.floor(Math.random() * domains.length)];
      state.insights[domain] += 1;
      state.funds += 25;
      const lab = mannedLabs[0];
      pushFx({ type: 'floatText', x: (lab.x1 + lab.x2 + 1) / 2, y: (lab.y1 + lab.y2 + 1) / 2, text: `+₵25 · ${DOMAIN_META[domain]?.short || domain}洞察+1` });
      pushTicker(`[研究分析室产出 +₵25] 坐岗特工提交阶段观测简报，${DOMAIN_META[domain]?.short || domain}洞察 +1！`, 'good');
      updateHUD();
      scheduleSave();
    }
  }

  state.hazardAccum += simDt;
  if (state.hazardAccum >= 10) {
    state.hazardAccum = 0;
    const bloodMoon = getBloodMoonModifiers(state.timedEvents);
    const cloaked = getOccupiedCells().filter((c) => isCellCloakedAntimeme(c)).length;
    const unshieldedMem = getOccupiedCells().filter(
      (c) => c.anomaly.anomalyData.metaTrait === 'memetic' && !c.isolated && !isCellCoveredBy(c, 'faraday'),
    ).length;
    const ruleHumeDelta = getOccupiedCells().reduce((sum, cell) =>
      sum + evaluateContainment(state.world, cell, { sraRadiusMult: getCurrentTechMods().sraRadiusMult || 1 }).humePerPulse, 0);
    if (ruleHumeDelta !== 0 || bloodMoon.humeDrainPerPulse > 0) {
      state.hume = Math.max(0.03, Math.min(1, state.hume + ruleHumeDelta - bloodMoon.humeDrainPerPulse));
      updateHumeHUD();
    }
    if (cloaked > 0 || unshieldedMem > 0) {
      state.hume = Math.max(0.03, state.hume - cloaked * 0.03 - unshieldedMem * 0.02);
      updateHumeHUD();
    } else if (state.breaches.length === 0 && state.raiders.length === 0 && !bloodMoon.active && state.hume < 1.0) {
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

function gameLoop(now) {
  const dt = Math.min(0.25, (now - lastFrame) / 1000);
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
    if (state.tick % 10 === 0) {
      if (state.eventDeskOpen) updateEventClocks();
      if (state.arrivalNotice && performance.now() >= state.arrivalNotice.expiresAt) {
        state.arrivalNotice = null;
        renderContextPill();
      }
      if (state.raiders.length > 0 && state.airlockPulseCd > 0) renderContextPill();
      if (state.selectedStaffId) renderStaffCardPopover();
      if (state.breaches.length === 0 && state.raiders.length === 0 && getBloodMoonModifiers(state.timedEvents).active) {
        renderContextPill();
      }
    }
    if (inspectorDioramaCanvas && state.selectedCellId) {
      const c = state.world.cells.find((x) => x.id === state.selectedCellId);
      if (c?.anomaly) renderStyledDiorama(inspectorDioramaCanvas, c.anomaly.anomalyData, state.tick);
    }
  }

  if (state.speed > 0 && !state.gameOver && !isModalOpen()) {
    const advance = advanceFixedSteps(simAccum, dt * state.speed);
    simAccum = advance.accumulator;
    for (let step = 0; step < advance.steps && !state.gameOver; step += 1) stepSimulation(SIM_STEP);
  } else {
    simAccum = 0;
  }

  // Prune expired FX & render 60fps Top-Down Prison Architect World!
  state.fxList = state.fxList.filter((f) => now - f.startAt <= f.duration);
  /* M2: draw the active floor only; movers, overlays and build tools stay on B1 until M3/M5. */
  const viewFloor = state.viewFloor === FLOOR_G0 ? FLOOR_G0 : FLOOR_B1;
  const onUnderground = viewFloor === FLOOR_B1;
  renderSiteCanvas($('siteCanvas'), {
    world: onUnderground ? state.world : state.surface,
    activeFloor: viewFloor,
    breachSprites: state.breaches
      .filter((br) => isOnFloor(br, viewFloor))
      .map((br) => ({ anomaly: findAnomalyById(br.anomalyId), breach: br }))
      .filter((entry) => entry.anomaly),
    camera: state.camera,
    staff: state.staff.filter((st) => isActiveStaff(st) && isOnFloor(st, viewFloor)),
    breaches: state.breaches,
    raiders: state.raiders.filter((raider) => isOnFloor(raider, viewFloor)),
    bloodMoon: getBloodMoonModifiers(state.timedEvents),
    fxList: onUnderground && !reducedMotionQuery.matches ? state.fxList : [],
    utilitiesView: onUnderground && state.utilitiesView,
    surveillanceView: state.surveillanceView,
    deploymentView: onUnderground && state.deploymentView,
    deployment: state.deployment,
    deploymentSectors: onUnderground && state.deploymentView ? getDeploymentSectors(state.world) : [],
    patrolDraft: onUnderground ? state.patrolDraft : [],
    constructionJobs: onUnderground ? state.constructionJobs : [],
    activeTool: onUnderground ? state.activeTool : 'select',
    hoverTile: onUnderground ? state.hoverTile : null,
    selectedStaffId: state.selectedStaffId,
    selectedCellId: state.selectedCellId,
    pendingAnomaly: onUnderground ? state.pendingAnomaly : null,
    transfers: state.transfer && isOnFloor(state.transfer, viewFloor) ? [state.transfer] : [],
    eventMarkers: onUnderground ? getEventMarkers() : [],
    sraRadiusMult: getCurrentTechMods().sraRadiusMult || 1,
    tick: reducedMotionQuery.matches ? 0 : state.tick,
    now,
  });

  requestAnimationFrame(gameLoop);
}

function hydrateIcons() {
  if ($('appVersionBadge')) $('appVersionBadge').textContent = APP_VERSION;
  /* Phase D: HUD icons are declared in markup via data-ico so badge elements stay intact. */
  document.querySelectorAll('.hud-ico[data-ico]').forEach((el) => { el.innerHTML = sigil(el.dataset.ico); });
  updateFloorHUD();
  if ($('opsRecipeTotal')) $('opsRecipeTotal').textContent = String(getTotalRecipeCount('pa'));
  /* Phase D: bottom toolbar buttons are blueprint squares with a label underneath. */
  const bpButton = (id, icon, label) => {
    const el = $(id);
    if (el) el.innerHTML = '<span class="bp-ico">' + sigil(icon) + '</span><span class="bp-label">' + label + '</span>';
  };
  bpButton('catSelect', 'center', '选择');
  bpButton('catBuild', 'wrench', '建造');
  bpButton('catObjects', 'facility', '设施');
  bpButton('catStaff', 'personnel', '编制');
  bpButton('catProtocols', 'protocol', '协议');
  bpButton('btnUtilities', 'energy', '管网 U');
  bpButton('btnSurveillance', 'cctv', '监控 V');
  bpButton('btnDeployment', 'shield', '部署 D');
}

function bindEvents() {
  /* Phase D: dossier tabs switch between the four site windows without leaving the modal layer. */
  document.addEventListener('click', (e) => {
    const tab = e.target.closest('[data-dossier-target]');
    if (!tab) return;
    const target = tab.dataset.dossierTarget;
    ['techModal', 'opsModal', 'codexModal', 'saveModal'].forEach((id) => $(id)?.classList.remove('open'));
    if (target === 'techModal') openTechModal();
    else if (target === 'opsModal') openOpsModal();
    else if (target === 'codexModal') openCodexModal();
    else if (target === 'saveModal') openSaveModal();
  });

  const cv = $('siteCanvas');
  const activePtrs = new Map();
  let pinch = null;
  let dragPan = null;
  let isPainting = false;
  let downMoved = false;
  let gesturePaintJobs = [];

  cv.addEventListener('contextmenu', (e) => e.preventDefault());
  cv.addEventListener('pointerdown', (e) => {
    activePtrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    try { cv.setPointerCapture(e.pointerId); } catch {}
    downMoved = false;

    if (activePtrs.size === 2) {
      dragPan = null; isPainting = false;
      gesturePaintJobs.forEach((job) => cancelConstructionJobAt(job.tx, job.ty));
      gesturePaintJobs = [];
      const pts = Array.from(activePtrs.values());
      const mx = (pts[0].x + pts[1].x) / 2, my = (pts[0].y + pts[1].y) / 2;
      pinch = { dist: Math.max(10, Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y)), scale: state.camera.scale, wx: (mx - state.camera.x) / state.camera.scale, wy: (my - state.camera.y) / state.camera.scale };
      return;
    }

    const paintable = state.viewFloor === FLOOR_B1 && ['wall', 'demolish', 'isolation', 'cable'].includes(state.activeTool);
    if (e.button === 1 || e.button === 2 || (e.button === 0 && !paintable)) {
      dragPan = { sx: e.clientX, sy: e.clientY, ox: state.camera.x, oy: state.camera.y, btn: e.button };
    } else if (e.button === 0 && paintable) {
      isPainting = true;
      const t = screenToWorldTile(e.clientX, e.clientY);
      const beforeJobs = new Set(state.constructionJobs.map((job) => job.id));
      applyToolAtTile(t.tx, t.ty, false);
      gesturePaintJobs = state.constructionJobs.filter((job) => !beforeJobs.has(job.id));
    }
  });

  cv.addEventListener('pointermove', (e) => {
    if (activePtrs.has(e.pointerId)) activePtrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const t = screenToWorldTile(e.clientX, e.clientY);
    state.hoverTile = state.viewFloor === FLOOR_B1 ? { tx: t.tx, ty: t.ty } : null;

    if (activePtrs.size >= 2 && pinch) {
      const pts = Array.from(activePtrs.values());
      const mx = (pts[0].x + pts[1].x) / 2, my = (pts[0].y + pts[1].y) / 2;
      const d = Math.max(10, Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y));
      const ns = Math.max(getMinCameraScale(), Math.min(1.85, pinch.scale * (d / pinch.dist)));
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
    if (e.type === 'pointerup' && dragPan && !downMoved && (dragPan.btn === 0 || dragPan.btn === 2)) {
      const t = screenToWorldTile(e.clientX, e.clientY);
      if (state.viewFloor !== FLOOR_B1) {
        if (dragPan.btn === 0) handleSurfaceClick(t.tx, t.ty);
      } else if (dragPan.btn === 0) applyToolAtTile(t.tx, t.ty, false);
      else handleSecondaryCanvasClick(t.tx, t.ty);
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

  $('btnZoomIn')?.addEventListener('click', () => { zoomCamera(1.15); sound.playClick(); });
  $('btnZoomOut')?.addEventListener('click', () => { zoomCamera(0.87); sound.playClick(); });
  $('btnZoomCenter')?.addEventListener('click', () => { fitCameraToSite(); sound.playClick(); });

  // Category Tabs (clicking active category again collapses back to Select)
  document.querySelectorAll('.pa-cat-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      sound.playClick();
      setCategory(btn.dataset.cat, null, { toggleCollapse: true });
    });
  });

  // Utilities & Master Lockdown Switches
  $('btnUtilities')?.addEventListener('click', () => {
    state.utilitiesView = !state.utilitiesView;
    sound.playClick();
    updateHUD();
  });
  $('btnSurveillance')?.addEventListener('click', () => {
    state.surveillanceView = !state.surveillanceView;
    sound.playClick();
    updateHUD();
  });
  $('btnDeployment')?.addEventListener('click', () => {
    state.deploymentView = !state.deploymentView;
    if (state.deploymentView) setCategory('select');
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
  $('btnSpeed3')?.addEventListener('click', () => setSpeed(3));
  $('btnFloorToggle')?.addEventListener('click', toggleViewFloor);
  $('btnEvacuate')?.addEventListener('click', () => {
    if (state.gameOver) return;
    const now = performance.now();
    if (now < evacArmedUntil) {
      evacArmedUntil = 0;
      orderEvacuation();
    } else {
      evacArmedUntil = now + 4000;
      pushTicker('[撤离确认] 4 秒内再次点击【撤离】将下令全员撤往地表撤离点。', 'warn');
    }
    updateEvacButton();
  });

  $('btnOpenLedger')?.addEventListener('click', () => {
    state.ledgerOpen = !state.ledgerOpen;
    if (state.ledgerOpen) state.objectivesOpen = false;
    sound.playClick();
    updateHUD();
  });
  $('ledgerPopover')?.addEventListener('click', (e) => {
    if (e.target.closest('#btnCloseLedger')) {
      state.ledgerOpen = false;
      updateHUD();
      return;
    }
    const dismissBtn = e.target.closest('[data-dismiss-role]');
    if (dismissBtn && !dismissBtn.disabled) dismissStaffByRole(dismissBtn.dataset.dismissRole);
  });

  $('btnOpenObjectives')?.addEventListener('click', () => {
    state.objectivesOpen = !state.objectivesOpen;
    if (state.objectivesOpen) state.ledgerOpen = false;
    sound.playClick();
    updateHUD();
  });
  $('objectivesPopover')?.addEventListener('click', (e) => {
    if (e.target.closest('#btnCloseObjectives')) {
      state.objectivesOpen = false;
      updateHUD();
    }
  });
  $('briefingBanner')?.addEventListener('click', (e) => {
    if (e.target.closest('#btnDismissBriefing')) {
      state.briefingDismissed = true;
      sound.playClick();
      renderBriefingBanner();
      scheduleSave();
    }
  });

  $('btnOpenPacks')?.addEventListener('click', () => {
    state.eventDeskOpen = !state.eventDeskOpen;
    sound.playClick();
    renderEventDesk();
  });
  $('btnCloseEventDesk')?.addEventListener('click', () => { state.eventDeskOpen = false; renderEventDesk(); });
  $('btnRequestEvent')?.addEventListener('click', requestRandomEvent);
  $('eventDesk')?.addEventListener('click', (e) => {
    const tabBtn = e.target.closest('[data-desk-tab]');
    if (tabBtn) {
      state.eventDeskTab = tabBtn.dataset.deskTab || 'dispatch';
      sound.playClick();
      renderEventDesk();
      return;
    }
    const grantBtn = e.target.closest('[data-accept-grant]');
    if (grantBtn && !grantBtn.disabled) { handleAcceptGrant(grantBtn.dataset.acceptGrant); return; }
    const intakeBtn = e.target.closest('[data-intake-tier]');
    if (intakeBtn && !intakeBtn.disabled) { handleVoluntaryIntake(intakeBtn.dataset.intakeTier); return; }
    const choice = e.target.closest('[data-event-choice]');
    if (choice && !choice.disabled) chooseActiveEvent(choice.dataset.eventChoice);
    const promoteBtn = e.target.closest('[data-promote-event]');
    if (promoteBtn) { promoteQueuedEvent(promoteBtn.dataset.promoteEvent); return; }
    if (e.target.closest('[data-dismiss-event]')) { dismissActiveEvent(); return; }
    if (e.target.closest('[data-auto-transfer]')) autoAssignPendingAnomaly();
    if (e.target.closest('[data-defer-transfer]')) deferPendingAnomaly();
    if (e.target.closest('[data-resume-transfer]')) resumeDeferredAnomaly();
  });

  $('staffCardPopover')?.addEventListener('click', (e) => {
    const st = state.selectedStaffId ? state.staff.find((s) => s.id === state.selectedStaffId && s.state !== 'dead') : null;
    if (e.target.closest('#btnCloseStaffCard')) {
      state.selectedStaffId = null;
      renderStaffCardPopover();
      return;
    }
    if (!st) return;
    if (e.target.closest('#btnStaffRest')) {
      if (sendStaffToRest(st)) {
        sound.playClick();
        pushTicker(`[撤退休养] 已安排 ${st.name} 前往心理休养床恢复状态。`, 'info');
        updateHUD();
        scheduleSave();
      }
      return;
    }
    if (e.target.closest('#btnStaffAmnestics')) {
      applyAmnesticsAt(st.x, st.y);
      updateHUD();
      return;
    }
    if (e.target.closest('#btnStaffDismiss')) {
      if (getLivingStaff().length <= 1) {
        pushTicker('站点至少需保留 1 名在编人员。', 'warn');
        return;
      }
      releaseStaffConstructionJob(st);
      state.staff = state.staff.filter((s) => s.id !== st.id);
      state.selectedStaffId = null;
      sound.playStamp();
      pushTicker(`[编制缩减] 已遣散 ${st.name}。`, 'info');
      updateHUD();
      scheduleSave();
    }
  });

  $('btnOpenTech')?.addEventListener('click', openTechModal);
  $('btnCloseTech')?.addEventListener('click', () => $('techModal')?.classList.remove('open'));
  $('techModal')?.addEventListener('click', (e) => { if (e.target === $('techModal')) $('techModal').classList.remove('open'); });

  $('btnOpenOps')?.addEventListener('click', openOpsModal);
  $('btnCloseOps')?.addEventListener('click', () => $('opsModal')?.classList.remove('open'));
  $('opsModal')?.addEventListener('click', (e) => { if (e.target === $('opsModal')) $('opsModal').classList.remove('open'); });
  $('btnRunStudy')?.addEventListener('click', runStudyOp);
  $('btnDiploGoodwill')?.addEventListener('click', handleDiploGoodwill);
  $('btnDiploForecast')?.addEventListener('click', handleDiploForecast);

  $('btnOpenCodex')?.addEventListener('click', openCodexModal);
  $('btnCloseCodex')?.addEventListener('click', () => $('codexModal')?.classList.remove('open'));
  $('codexModal')?.addEventListener('click', (e) => { if (e.target === $('codexModal')) $('codexModal').classList.remove('open'); });

  $('btnNewRunFromCodex')?.addEventListener('click', () => openNewRunDialog('codex'));
  $('btnResetCodex')?.addEventListener('click', () => {
    if (!state.codexResetArmed) { state.codexResetArmed = true; sound.playMemeticGlitch(); updateCodexFooter(); return; }
    state.codexResetArmed = false;
    state.meta = { discoveredAnomalies: [INITIAL_ANOMALIES[0].code], discoveredRecipes: [], bestCycle: 1, totalBreachesSuppressed: 0 };
    saveMeta(); updateHUD(); openCodexModal();
  });

  $('btnContinueEndless')?.addEventListener('click', () => { state.endlessMode = true; $('victoryModal')?.classList.remove('open'); setSpeed(1); });
  $('btnVictoryRestart')?.addEventListener('click', () => openNewRunDialog('victory'));
  $('btnRestartRun')?.addEventListener('click', () => openNewRunDialog('gameover'));

  // Phase C: manual save slots, JSON export/import and the confirmed new-run dialog
  $('btnOpenSaves')?.addEventListener('click', openSaveModal);
  $('btnCloseSaves')?.addEventListener('click', closeSaveModal);
  $('saveModal')?.addEventListener('click', (e) => { if (e.target === $('saveModal')) closeSaveModal(); });
  $('saveSlotList')?.addEventListener('click', (e) => {
    const button = e.target.closest('button[data-save-action]');
    if (!button || button.disabled) return;
    handleSaveSlotAction(Number(button.dataset.slotId), button.dataset.saveAction);
  });
  $('btnExportCurrentRun')?.addEventListener('click', exportCurrentRun);
  $('btnImportJson')?.addEventListener('click', () => $('saveImportInput')?.click());
  $('saveImportInput')?.addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    handleImportFile(file);
  });
  $('btnNewRunFromSaves')?.addEventListener('click', () => openNewRunDialog('saves'));
  $('btnCloseNewRun')?.addEventListener('click', closeNewRunDialog);
  $('btnCancelNewRun')?.addEventListener('click', closeNewRunDialog);
  $('newRunModal')?.addEventListener('click', (e) => { if (e.target === $('newRunModal')) closeNewRunDialog(); });
  $('btnConfirmNewRun')?.addEventListener('click', () => startNewRun(state.newRunDifficultyId));
  $('newRunDifficultyList')?.addEventListener('change', (e) => {
    const input = e.target;
    if (!input || input.name !== 'newRunDifficulty') return;
    state.newRunDifficultyId = normalizeDifficultyId(input.value);
    [...$('newRunDifficultyList').querySelectorAll('.difficulty-option')].forEach((label) => {
      label.classList.toggle('is-selected', Boolean(label.querySelector('input')?.checked));
    });
  });

  $('btnCloseInspect')?.addEventListener('click', closeInspectorDrawer);

  // Keyboard shortcuts (Space pause, U utilities, V surveillance, D deployment, F floor, Escape cancel, WASD pan)
  window.addEventListener('keydown', (e) => {
    if (e.target.tagName === 'SELECT' || e.target.tagName === 'INPUT') return;
    keysDown.add(e.code);
    if (e.code === 'Space' && !e.repeat) { e.preventDefault(); setSpeed(state.speed === 0 ? 1 : 0); }
    else if (e.code === 'KeyU' && !e.repeat) { state.utilitiesView = !state.utilitiesView; sound.playClick(); updateHUD(); }
    else if (e.code === 'KeyV' && !e.repeat) { state.surveillanceView = !state.surveillanceView; sound.playClick(); updateHUD(); }
    else if (e.code === 'KeyF' && !e.repeat) { toggleViewFloor(); }
    else if (e.code === 'KeyD' && !e.repeat) {
      state.deploymentView = !state.deploymentView;
      if (state.deploymentView) setCategory('select');
      sound.playClick();
      updateHUD();
    }
    else if (e.key === 'Escape' && $('newRunModal')?.classList.contains('open')) {
      closeNewRunDialog();
    }
    else if (e.key === 'Escape' && $('saveModal')?.classList.contains('open')) {
      closeSaveModal();
    }
    else if (e.key === 'Escape') {
      state.deploymentView = false;
      setCategory('select');
      state.selectedStaffId = null;
      state.eventDeskOpen = false;
      state.ledgerOpen = false;
      state.objectivesOpen = false;
      renderEventDesk();
      renderLedgerPopover();
      renderObjectivesPopover();
      renderStaffCardPopover();
      $('btnOpenLedger')?.classList.remove('is-open');
      $('btnOpenObjectives')?.classList.remove('is-open');
      closeInspectorDrawer();
      ['techModal', 'codexModal', 'opsModal'].forEach((id) => $(id)?.classList.remove('open'));
    }
  });
  window.addEventListener('keyup', (e) => keysDown.delete(e.code));
  window.addEventListener('resize', fitCameraToSite);
  window.addEventListener('pagehide', () => saveRunNow());
  window.addEventListener('blur', () => keysDown.clear());
  document.addEventListener('visibilitychange', () => { if (document.hidden) saveRunNow(); });
}


const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

function setupAccessibility() {
  const modals = [...document.querySelectorAll('.modal-backdrop')];
  const previousFocus = new WeakMap();
  modals.forEach((modal) => {
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    const heading = modal.querySelector('h1, h2, h3');
    if (heading) {
      if (!heading.id) heading.id = modal.id + 'Title';
      modal.setAttribute('aria-labelledby', heading.id);
    } else modal.setAttribute('aria-label', '站点对话框');
  });
  const canvas = $('siteCanvas');
  if (canvas) {
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', 'SITE-09 可平移缩放的站点建筑平面图；使用底部工具建造，点击房间查看与研究异常。');
    canvas.textContent = '当前浏览器无法显示站点地图画布。';
  }
  const observer = new MutationObserver((records) => {
    records.forEach((record) => {
      const modal = record.target;
      if (!modals.includes(modal)) return;
      if (modal.classList.contains('open')) {
        previousFocus.set(modal, document.activeElement);
        requestAnimationFrame(() => modal.querySelector('button:not([disabled]), select, [tabindex="0"]')?.focus());
      } else if (previousFocus.get(modal)?.isConnected) {
        previousFocus.get(modal).focus();
        previousFocus.delete(modal);
      }
    });
  });
  modals.forEach((modal) => observer.observe(modal, { attributes: true, attributeFilter: ['class'] }));
  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Tab') return;
    const modal = [...modals].reverse().find((candidate) => candidate.classList.contains('open'));
    if (!modal) return;
    const items = [...modal.querySelectorAll('button:not([disabled]), select, input, [tabindex="0"]')]
      .filter((element) => element.getClientRects().length > 0);
    if (items.length === 0) return;
    const first = items[0], last = items[items.length - 1];
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
  });
}

/* Phase D: every title attribute becomes a catalog-card tooltip; aria-label keeps the text accessible. */
function setupTooltips() {
  const card = $('tipCard');
  if (!card) return;
  const callEl = $('tipCall');
  const bodyEl = $('tipBody');
  let active = null;
  const hide = () => { card.hidden = true; active = null; };
  const show = (target) => {
    const text = target.dataset.tipText;
    if (!text) return;
    bodyEl.textContent = text;
    callEl.textContent = target.dataset.tipLabel || 'SITE-09';
    card.hidden = false;
    const rect = target.getBoundingClientRect();
    const width = card.offsetWidth || 220;
    const height = card.offsetHeight || 60;
    const left = Math.min(window.innerWidth - width - 8, Math.max(8, rect.left));
    const below = rect.bottom + 8 + height <= window.innerHeight - 8;
    card.style.left = left + 'px';
    card.style.top = Math.max(8, below ? rect.bottom + 8 : rect.top - height - 8) + 'px';
  };
  document.addEventListener('mouseover', (e) => {
    const target = e.target.closest('[title], [data-tip-text]');
    if (!target) { if (active) hide(); return; }
    if (target.dataset.tipText === undefined) {
      const text = target.getAttribute('title') || '';
      target.dataset.tipText = text;
      target.removeAttribute('title');
      if (text && !target.hasAttribute('aria-label')) target.setAttribute('aria-label', text);
    }
    if (!target.dataset.tipText) return;
    active = target;
    show(target);
  });
  document.addEventListener('mouseout', (e) => { if (active && !active.contains(e.relatedTarget)) hide(); });
  document.addEventListener('scroll', hide, true);
}

function init() {
  document.body.dataset.art = 'styleA';
  registerGoiEventBusHooks();
  const restored = tryRestoreSave();
  initializeAnomalyResearchStates();
  saveMeta();
  saveSettings();
  if (!restored && !state.activeEvent) queueRandomEvent('o5_requisition', true);
  hydrateIcons();
  fitCameraToSite();
  bindEvents();
  setupAccessibility();
  setupTooltips();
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
