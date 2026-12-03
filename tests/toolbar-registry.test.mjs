import test from 'node:test';
import assert from 'node:assert/strict';

import {
  TOOLBAR_CATEGORIES,
  getSubcategoryDef,
  getAllToolbarTools,
  findToolLocation,
} from '../js/registries/toolbar-registry.js';
import { getConstructionSpec } from '../js/construction.js';
import { ROOM_TYPES } from '../js/registries/rooms-registry.js';

test('3-level toolbar keeps unique tool IDs and splits build/objects/staff into subcategories', () => {
  const all = getAllToolbarTools();
  const ids = all.map((t) => t.id);
  assert.equal(new Set(ids).size, ids.length);
  const byId = Object.fromEntries(TOOLBAR_CATEGORIES.map((c) => [c.id, c]));
  assert.equal(byId.build.subcategories.length, 3);
  assert.equal(byId.objects.subcategories.length, 3);
  assert.equal(byId.staff.subcategories.length, 2);
  assert.equal(getSubcategoryDef('build', 'missing')?.id, 'structure');
  assert.deepEqual(findToolLocation('obj_capacitor')?.subId, 'power');
});

test('all construction and room-zoning tools map to valid specs and room types', () => {
  const all = getAllToolbarTools();
  for (const tool of all) {
    if (['wall', 'demolish', 'isolation', 'cable'].includes(tool.id) || tool.id.startsWith('door_') || tool.id.startsWith('obj_')) {
      assert.ok(getConstructionSpec(tool.id), `Missing construction spec for ${tool.id}`);
    }
    if (tool.id.startsWith('zone_') && tool.id !== 'zone_cell') {
      assert.ok(ROOM_TYPES[tool.id.slice(5)], `Missing room type for ${tool.id}`);
    }
  }
});
