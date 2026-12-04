/* ARCHIVE ZERO v0.20.0 — Manual Save Slots & JSON Export/Import (Phase C)
   DOM-free: every storage call receives an injected Storage-like object (getItem/setItem/removeItem)
   so the permanent node:test suite can verify slots, envelopes and import validation without a browser.
   Run payloads stay on the existing validated archive_zero_pa_v9 snapshot schema. */

import { normalizeRunSnapshot } from './save-game.js';

export const SLOT_COUNT = 4;
export const SLOT_KEY_PREFIX = 'archive_zero_pa_slot_';
export const SLOT_ENVELOPE_FORMAT = 'archive-zero-save-slot';
export const EXPORT_ENVELOPE_FORMAT = 'archive-zero-save-export';
export const ENVELOPE_VERSION = 1;
export const MAX_IMPORT_CHARS = 4 * 1024 * 1024;

function isObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function errorMessage(error) {
  return error && typeof error.message === 'string' ? error.message : String(error);
}

function isQuotaError(error) {
  const name = error && typeof error.name === 'string' ? error.name : '';
  const code = error && typeof error.code === 'number' ? error.code : 0;
  return name === 'QuotaExceededError' || name === 'NS_ERROR_DOM_QUOTA_REACHED' || code === 22 || code === 1014;
}

function dims(options) {
  const opts = isObject(options) ? options : {};
  const width = Number.isInteger(opts.width) ? opts.width : undefined;
  const height = Number.isInteger(opts.height) ? opts.height : undefined;
  return width && height ? { width, height } : {};
}

export function normalizeSlotId(value) {
  const id = Math.floor(Number(value));
  return Number.isInteger(id) && id >= 1 && id <= SLOT_COUNT ? id : null;
}

export function slotKey(slotId) {
  const id = normalizeSlotId(slotId);
  if (id === null) throw new Error('Invalid save slot id');
  return SLOT_KEY_PREFIX + id;
}

export function summarizeRunSnapshot(snapshot) {
  const source = isObject(snapshot) ? snapshot : {};
  const world = isObject(source.world) ? source.world : {};
  const staff = Array.isArray(source.staff) ? source.staff : [];
  const cells = Array.isArray(world.cells) ? world.cells : [];
  const rooms = Array.isArray(world.rooms) ? world.rooms : [];
  const objects = Array.isArray(world.objects) ? world.objects : [];
  return {
    cycle: Math.max(1, Math.floor(Number(source.cycle || 1))),
    funds: Math.round(Number(source.funds || 0)),
    hume: Number.isFinite(Number(source.hume)) ? Number(source.hume) : null,
    staffTotal: staff.length,
    staffAlive: staff.filter((member) => isObject(member) && member.state !== 'dead').length,
    anomalies: cells.filter((cell) => isObject(cell) && cell.anomaly).length,
    cells: cells.length,
    rooms: rooms.length,
    objects: objects.length,
    breaches: Array.isArray(source.breaches) ? source.breaches.length : 0,
    raiders: Array.isArray(source.raiders) ? source.raiders.length : 0,
    difficulty: typeof source.difficulty === 'string' ? source.difficulty : null,
    savedAt: Number.isFinite(Number(source.savedAt)) ? Number(source.savedAt) : null,
    simulationTime: Number.isFinite(Number(source.simulationTime)) ? Number(source.simulationTime) : 0,
  };
}

export function createSaveEnvelope(snapshot, {
  slotId = null,
  label = '',
  appVersion = '',
  exportedAt = Date.now(),
  format = EXPORT_ENVELOPE_FORMAT,
} = {}) {
  const summary = summarizeRunSnapshot(snapshot);
  return {
    format,
    formatVersion: ENVELOPE_VERSION,
    appVersion: typeof appVersion === 'string' && appVersion ? appVersion : null,
    savedAt: summary.savedAt !== null ? summary.savedAt : Number(exportedAt),
    exportedAt: Number(exportedAt),
    slot: normalizeSlotId(slotId),
    label: typeof label === 'string' ? label.slice(0, 60) : '',
    difficulty: summary.difficulty,
    summary,
    snapshot,
  };
}

/* Accepts an envelope (slot or export) or a bare validated v9 run snapshot. */
export function parseSaveText(text, options = {}) {
  if (typeof text !== 'string' || text.trim() === '') return { ok: false, error: '存档内容为空。' };
  if (text.length > MAX_IMPORT_CHARS) return { ok: false, error: '存档文件过大（超过 4 MB），已拒绝导入。' };
  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch {
    return { ok: false, error: '存档文件不是合法的 JSON。' };
  }
  const envelope = isObject(parsed) && isObject(parsed.snapshot) ? parsed : null;
  if (envelope) {
    const format = envelope.format;
    if (format !== undefined && format !== SLOT_ENVELOPE_FORMAT && format !== EXPORT_ENVELOPE_FORMAT) {
      return { ok: false, error: '无法识别的存档封装格式。' };
    }
    if (envelope.formatVersion !== undefined && Number(envelope.formatVersion) > ENVELOPE_VERSION) {
      return { ok: false, error: '存档封装版本过新，请升级游戏后再导入。' };
    }
  }
  const candidate = envelope ? envelope.snapshot : parsed;
  let snapshot;
  try {
    snapshot = normalizeRunSnapshot(candidate, dims(options));
  } catch (error) {
    return { ok: false, error: '存档校验失败：' + errorMessage(error) };
  }
  return {
    ok: true,
    snapshot,
    envelope,
    summary: summarizeRunSnapshot(snapshot),
    label: envelope && typeof envelope.label === 'string' ? envelope.label : '',
    appVersion: envelope && typeof envelope.appVersion === 'string' ? envelope.appVersion : null,
  };
}

export function readSlot(storage, slotId, options = {}) {
  const id = normalizeSlotId(slotId);
  if (id === null) return { ok: false, slotId: null, status: 'invalid', error: '无效的存档槽位。' };
  const key = slotKey(id);
  let raw = null;
  try {
    raw = storage.getItem(key);
  } catch (error) {
    return { ok: false, slotId: id, key, status: 'error', error: '读取存档失败：' + errorMessage(error) };
  }
  if (raw === null || raw === undefined || raw === '') return { ok: true, slotId: id, key, status: 'empty' };
  const parsed = parseSaveText(raw, options);
  if (!parsed.ok) return { ok: true, slotId: id, key, status: 'corrupt', error: parsed.error, bytes: raw.length };
  return {
    ok: true,
    slotId: id,
    key,
    status: 'ok',
    raw,
    bytes: raw.length,
    snapshot: parsed.snapshot,
    summary: parsed.summary,
    label: parsed.label,
    appVersion: parsed.appVersion,
    error: null,
  };
}

export function listSlots(storage, options = {}) {
  const slots = [];
  for (let id = 1; id <= SLOT_COUNT; id += 1) slots.push(readSlot(storage, id, options));
  return slots;
}

export function writeSlot(storage, slotId, snapshot, {
  label = '',
  appVersion = '',
  savedAt = Date.now(),
  width,
  height,
} = {}) {
  const id = normalizeSlotId(slotId);
  if (id === null) return { ok: false, error: '无效的存档槽位。' };
  let normalized;
  try {
    normalized = normalizeRunSnapshot(snapshot, dims({ width, height }));
  } catch (error) {
    return { ok: false, error: '存档校验失败：' + errorMessage(error) };
  }
  const envelope = createSaveEnvelope(normalized, {
    slotId: id,
    label,
    appVersion,
    savedAt,
    format: SLOT_ENVELOPE_FORMAT,
  });
  const text = JSON.stringify(envelope);
  try {
    storage.setItem(slotKey(id), text);
  } catch (error) {
    return {
      ok: false,
      error: isQuotaError(error)
        ? '浏览器本地存储空间不足，请先删除旧槽位或导出 JSON 后再试。'
        : '写入存档失败：' + errorMessage(error),
    };
  }
  return { ok: true, slotId: id, key: slotKey(id), bytes: text.length, envelope, summary: envelope.summary };
}

export function deleteSlot(storage, slotId) {
  const id = normalizeSlotId(slotId);
  if (id === null) return { ok: false, error: '无效的存档槽位。' };
  const key = slotKey(id);
  let existed = false;
  try {
    existed = storage.getItem(key) !== null && storage.getItem(key) !== undefined;
    storage.removeItem(key);
  } catch (error) {
    return { ok: false, slotId: id, key, error: '删除存档失败：' + errorMessage(error) };
  }
  return { ok: true, slotId: id, key, existed };
}

export function buildExportText(snapshot, { appVersion = '', exportedAt = Date.now(), label = '', width, height } = {}) {
  const normalized = normalizeRunSnapshot(snapshot, dims({ width, height }));
  const envelope = createSaveEnvelope(normalized, { appVersion, exportedAt, label, format: EXPORT_ENVELOPE_FORMAT });
  return JSON.stringify(envelope, null, 2);
}

export function suggestExportFilename(summary, now = Date.now()) {
  const info = isObject(summary) ? summary : {};
  const cycle = String(Math.max(1, Math.floor(Number(info.cycle || 1)))).padStart(2, '0');
  const date = new Date(Number(now) || Date.now());
  const pad = (value) => String(value).padStart(2, '0');
  const stamp = `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}-${pad(date.getHours())}${pad(date.getMinutes())}`;
  return `archive-zero-save-cycle${cycle}-${stamp}.json`;
}
