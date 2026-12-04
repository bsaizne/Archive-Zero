/* ARCHIVE ZERO — Floor ids for the two-floor site (M1 data layer).
   Leaf module with no imports so save validation, the world layer and the UI can all share it. */

export const FLOOR_B1 = 'b1';   // Underground site (state.world)
export const FLOOR_G0 = 'g0';   // Surface administrative area (state.surface)
export const FLOOR_IDS = [FLOOR_B1, FLOOR_G0];
export const DEFAULT_FLOOR = FLOOR_B1;

export function isFloorId(value) {
  return typeof value === 'string' && FLOOR_IDS.includes(value);
}

/* Floor membership for movers; anything without a valid floor id is treated as B1. */
export function isOnFloor(entity, floorId) {
  return (entity && isFloorId(entity.floor) ? entity.floor : DEFAULT_FLOOR) === floorId;
}

/* Toggle helper for the floor switch: B1 <-> G0, and any unknown id lands on G0. */
export function nextFloorId(floorId) {
  return floorId === FLOOR_G0 ? FLOOR_B1 : FLOOR_G0;
}

/* Movers created before the two-floor work (and every v9 save) belong to B1. */
export function ensureEntityFloor(entity) {
  if (entity && typeof entity === 'object' && !isFloorId(entity.floor)) entity.floor = DEFAULT_FLOOR;
  return entity;
}
