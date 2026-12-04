/* ARCHIVE ZERO — research economy (#39).
   Contained, fully-decrypted anomalies studied in a manned research wing yield ongoing output:
   funds, protocol re-supply and insight. This is the "growth engine" that makes a full, well-run
   prison more profitable than an empty one — and it feeds the protocols that protocol-upkeep consumes.
   Zero dependencies, pure + testable. */

import { getAnomalyDomain } from './registries/facility-registry.js';

/* Per-domain protocol re-supply: studying an anomaly of a domain occasionally yields that domain's kit. */
const DOMAIN_PROTOCOL = {
  memetic: 'amnestics',
  antimeme: 'mnestics',
  reality: 'amnestics',
  entity: 'amnestics',
};

/* Base per-cycle research funding for a fully-decrypted (3/3), contained anomaly, by tier. */
const RESEARCH_FUNDS_BY_TIER = {
  ZAYIN: 12,
  TETH: 20,
  HE: 32,
  WAW: 46,
  ALEPH: 64,
};

/* Probability of a protocol re-supply per yield, by tier (harder anomaly => richer research). */
const PROTOCOL_DROP_BY_TIER = {
  ZAYIN: 0.10,
  TETH: 0.18,
  HE: 0.28,
  WAW: 0.40,
  ALEPH: 0.55,
};

/**
 * Compute one cycle of research yield for a single contained anomaly.
 * Only fully-decrypted (observation >= 3), contained, non-breached anomalies in a manned lab yield.
 * @returns {{ funds:number, protocol:string|null, insightDomain:string, active:boolean }}
 */
export function computeResearchYield(cell, { manned = false, rng = Math.random } = {}) {
  const ad = cell?.anomaly?.anomalyData;
  const domain = getAnomalyDomain(ad);
  const result = { funds: 0, protocol: null, insightDomain: domain, active: false };
  if (!ad || ad.breached) return result;
  if ((ad.observation || 0) < 3) return result;   // only fully-studied anomalies produce
  if (!manned) return result;                       // must be studied in a manned research wing
  result.active = true;
  const tier = ad.tier;
  result.funds = RESEARCH_FUNDS_BY_TIER[tier] ?? 12;
  const dropChance = PROTOCOL_DROP_BY_TIER[tier] ?? 0.1;
  if (rng() < dropChance) result.protocol = DOMAIN_PROTOCOL[domain] || 'amnestics';
  return result;
}

/** Apply a yield to a mutable inventory/funds sink; returns a short human summary or null. */
export function applyResearchYield(cell, sink, options = {}) {
  const yieldRes = computeResearchYield(cell, options);
  if (!yieldRes.active) return null;
  if (yieldRes.funds > 0) sink.funds += yieldRes.funds;
  if (yieldRes.protocol === 'mnestics') sink.inventory.mnestics += 1;
  else if (yieldRes.protocol === 'amnestics') sink.inventory.amnestics += 1;
  return {
    funds: yieldRes.funds,
    protocol: yieldRes.protocol,
    insightDomain: yieldRes.insightDomain,
    name: cell?.anomaly?.anomalyData?.name || cell?.id || '异常',
  };
}
