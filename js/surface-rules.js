/* ARCHIVE ZERO — Surface rules (M5): convoy supply, exposure penalties and zone lookups.
   Leaf module with no imports so the game loop and the tests share the same numbers. */

export const CONVOY_INTERVAL = 3;
export const CONVOY_BASE_SUPPLY = 60;
export const CONVOY_CYCLE_BONUS = 6;
export const CONVOY_MAX_BONUS = 120;

/* What a breached anomaly costs every ability pulse while it is loose on the surface. */
export const SURFACE_EXPOSURE = { humeLoss: 0.08, fundsLoss: 35 };

/* A convoy leaves the motor pool every third cycle. Anything hostile on the surface ambushes it. */
export function resolveConvoyRun({ cycle, nextCycle, surfaceThreat }) {
  if (!Number.isFinite(cycle) || cycle < nextCycle) return null;
  const supply = CONVOY_BASE_SUPPLY + Math.min(CONVOY_MAX_BONUS, cycle * CONVOY_CYCLE_BONUS);
  return {
    nextCycle: cycle + CONVOY_INTERVAL,
    delivered: !surfaceThreat,
    ambushed: Boolean(surfaceThreat),
    supply: surfaceThreat ? 0 : supply,
    amnestics: surfaceThreat ? 0 : 1,
  };
}

export function findSurfaceFeature(surface, kind) {
  const features = Array.isArray(surface?.features) ? surface.features : [];
  return features.find((feature) => feature.kind === kind) || null;
}

export function isTileInsideFeature(feature, tx, ty) {
  return Boolean(feature) && tx >= feature.x && tx < feature.x + feature.w && ty >= feature.y && ty < feature.y + feature.h;
}

export function featureCenterTile(feature) {
  if (!feature) return null;
  return { tx: Math.floor(feature.x + feature.w / 2), ty: Math.floor(feature.y + feature.h / 2) };
}
