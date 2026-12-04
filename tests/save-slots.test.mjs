import test from 'node:test';
import assert from 'node:assert/strict';
import {
  EXPORT_ENVELOPE_FORMAT,
  MAX_IMPORT_CHARS,
  SLOT_COUNT,
  SLOT_ENVELOPE_FORMAT,
  SLOT_KEY_PREFIX,
  buildExportText,
  deleteSlot,
  listSlots,
  normalizeSlotId,
  parseSaveText,
  readSlot,
  slotKey,
  suggestExportFilename,
  summarizeRunSnapshot,
  writeSlot,
} from '../js/save-slots.js';
import { GRID_W, GRID_H } from '../js/pa-world.js';

function createStorage(initial = {}) {
  const map = new Map(Object.entries(initial));
  return {
    getItem: (key) => (map.has(key) ? map.get(key) : null),
    setItem: (key, value) => { map.set(key, String(value)); },
    removeItem: (key) => { map.delete(key); },
  };
}

function snapshot(overrides = {}) {
  return {
    version: 9,
    savedAt: 1730000000000,
    cycle: 4,
    cycleElapsed: 3,
    simulationTime: 120.5,
    funds: 310,
    hume: 0.91,
    difficulty: 'hardened',
    staff: [
      { id: 'st-a', kind: 'agent', x: 2.5, y: 3.5, san: 100, state: 'idle' },
      { id: 'st-b', kind: 'dclass', x: 4.5, y: 3.5, san: 40, state: 'dead' },
    ],
    breaches: [],
    raiders: [{ id: 'r-1', role: 'gunner', x: 10, y: 20, hp: 80, maxHp: 95 }],
    world: {
      width: 56,
      height: 36,
      tiles: Array.from({ length: 36 }, () => Array(56).fill(1)),
      cables: Array.from({ length: 36 }, () => Array(56).fill(0)),
      doors: [],
      objects: [],
      cells: [
        { id: 'B1-01', tx: 3, ty: 3, anomaly: { anomalyData: { tier: 'TETH' } } },
        { id: 'B1-02', tx: 8, ty: 3, anomaly: null },
      ],
      rooms: [{ id: 'PWR-01', type: 'power', x1: 6, y1: 3, x2: 17, y2: 7 }],
    },
    ...overrides,
  };
}

test('slot ids are bounded and keys are namespaced', () => {
  assert.equal(SLOT_COUNT, 4);
  assert.equal(normalizeSlotId('2'), 2);
  assert.equal(normalizeSlotId(4), 4);
  assert.equal(normalizeSlotId(0), null);
  assert.equal(normalizeSlotId(5), null);
  assert.equal(normalizeSlotId('abc'), null);
  assert.equal(slotKey(3), SLOT_KEY_PREFIX + '3');
  assert.throws(() => slotKey(9), /Invalid save slot id/);
});

test('manual slot round-trips a validated snapshot with its summary', () => {
  const storage = createStorage();
  const written = writeSlot(storage, 2, snapshot(), { label: '第二周期备份', appVersion: 'v0.20.0' });
  assert.equal(written.ok, true);
  assert.equal(written.key, SLOT_KEY_PREFIX + '2');
  const read = readSlot(storage, 2);
  assert.equal(read.status, 'ok');
  assert.equal(read.label, '第二周期备份');
  assert.equal(read.appVersion, 'v0.20.0');
  assert.equal(read.summary.cycle, 4);
  assert.equal(read.summary.funds, 310);
  assert.equal(read.summary.anomalies, 1);
  assert.equal(read.summary.staffAlive, 1);
  assert.equal(read.summary.staffTotal, 2);
  assert.equal(read.summary.raiders, 1);
  assert.equal(read.summary.difficulty, 'hardened');
  assert.equal(read.snapshot.world.tiles.length, GRID_H);
  assert.equal(read.snapshot.world.tiles[0].length, GRID_W);
});

test('slot listing reports empty and corrupt slots without throwing', () => {
  const storage = createStorage({ [SLOT_KEY_PREFIX + '1']: '{not json', [SLOT_KEY_PREFIX + '3']: JSON.stringify(snapshot({ version: 8 })) });
  const slots = listSlots(storage);
  assert.equal(slots.length, SLOT_COUNT);
  assert.deepEqual(slots.map((slot) => slot.status), ['corrupt', 'empty', 'corrupt', 'empty']);
  assert.match(slots[0].error, /JSON/);
  assert.match(slots[2].error, /version/);
  assert.equal(slots[1].snapshot, undefined);
});

test('import accepts envelopes and bare v9 snapshots but rejects invalid payloads', () => {
  const bare = parseSaveText(JSON.stringify(snapshot()));
  assert.equal(bare.ok, true);
  assert.equal(bare.envelope, null);
  assert.equal(bare.summary.cycle, 4);

  const exported = buildExportText(snapshot(), { appVersion: 'v0.20.0', exportedAt: 1730000000000 });
  const fromExport = parseSaveText(exported);
  assert.equal(fromExport.ok, true);
  assert.equal(fromExport.envelope.format, EXPORT_ENVELOPE_FORMAT);
  assert.equal(fromExport.appVersion, 'v0.20.0');

  assert.equal(parseSaveText('').ok, false);
  assert.equal(parseSaveText('   ').ok, false);
  assert.match(parseSaveText('{oops').error, /JSON/);
  assert.match(parseSaveText(JSON.stringify(snapshot({ version: 8 }))).error, /version/);
  assert.match(parseSaveText(JSON.stringify({ format: 'other-game', snapshot: snapshot() })).error, /封装格式/);
  assert.match(parseSaveText(JSON.stringify({ format: EXPORT_ENVELOPE_FORMAT, formatVersion: 99, snapshot: snapshot() })).error, /版本过新/);
  assert.match(parseSaveText('x'.repeat(MAX_IMPORT_CHARS + 1)).error, /过大/);
});

test('import validation enforces the active grid dimensions', () => {
  const wrongGrid = snapshot();
  wrongGrid.world.tiles = Array.from({ length: 26 }, () => Array(42).fill(1));
  wrongGrid.world.cables = Array.from({ length: 26 }, () => Array(42).fill(0));
  assert.match(parseSaveText(JSON.stringify(wrongGrid), { width: 56, height: 36 }).error, /height/);
  assert.match(parseSaveText(JSON.stringify(wrongGrid)).error, /height/);
  assert.equal(parseSaveText(JSON.stringify(wrongGrid), { width: 42, height: 26 }).ok, true);
});

test('export filenames are stable and human readable', () => {
  const name = suggestExportFilename(summarizeRunSnapshot(snapshot()), new Date(2026, 11, 4, 9, 5).getTime());
  assert.equal(name, 'archive-zero-save-cycle04-20261204-0905.json');
  assert.equal(suggestExportFilename(null, new Date(2026, 0, 2, 23, 59).getTime()), 'archive-zero-save-cycle01-20260102-2359.json');
});

test('slot deletion reports existence and import writes never throw on quota errors', () => {
  const storage = createStorage();
  assert.deepEqual(deleteSlot(storage, 1), { ok: true, slotId: 1, key: SLOT_KEY_PREFIX + '1', existed: false });
  writeSlot(storage, 1, snapshot());
  assert.equal(deleteSlot(storage, 1).existed, true);
  assert.equal(readSlot(storage, 1).status, 'empty');
  assert.equal(deleteSlot(storage, 9).ok, false);

  const quotaError = new Error('quota');
  quotaError.name = 'QuotaExceededError';
  const full = { getItem: () => null, setItem: () => { throw quotaError; }, removeItem: () => {} };
  const failed = writeSlot(full, 2, snapshot());
  assert.equal(failed.ok, false);
  assert.match(failed.error, /存储空间不足/);
  assert.equal(writeSlot(createStorage(), 2, snapshot({ version: 3 })).ok, false);
});

test('slot envelopes keep the manual-slot format and clamp labels', () => {
  const storage = createStorage();
  const written = writeSlot(storage, 4, snapshot(), { label: 'x'.repeat(120) });
  assert.equal(written.envelope.format, SLOT_ENVELOPE_FORMAT);
  assert.equal(written.envelope.slot, 4);
  assert.equal(written.envelope.label.length, 60);
  assert.equal(written.envelope.summary.cells, 2);
});
