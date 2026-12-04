/* ARCHIVE ZERO — O5/GoI diplomacy (#39 rework).
   Diplomacy is a relationship / intel game, NOT buying or selling anomalies or people.
   Factions (GOC, Chaos Insurgency, Serpent's Hand) react to how well the site contains:
   a clean site earns standing, breaches and cover-ups cost it. The player can spend
   budget on goodwill (to cancel an incoming ultimatum) or insight on forecasting (to
   preview the next scheduled threat). Zero dependencies, pure + testable. */

import { getAnomalyDomain } from './registries/facility-registry.js';

/* Human-readable faction standing derived from raw goiState. */
export function getFactionView(goiState) {
  const g = goiState || {};
  const gocStanding = Number(g.gocStanding || 0);
  const gocLabel = g.gocUltimatumArmed ? '复核预警'
    : gocStanding >= 2 ? `盟友 +${gocStanding}`
    : gocStanding >= 1 ? `良好 +${gocStanding}`
    : gocStanding <= -2 ? `敌视 ${gocStanding}`
    : gocStanding < 0 ? `紧张 ${gocStanding}`
    : '中立';
  const gocTone = g.gocUltimatumArmed || gocStanding < 0 ? 'warn' : gocStanding > 0 ? 'good' : 'neutral';
  const heat = Number(g.blackMarketHeat || 0);
  const ci = Number(g.ciRaidsRepelled || 0);
  const ultimatumDue = Array.isArray(g.pendingFollowups)
    ? (g.pendingFollowups.find((f) => f.defId === 'goc_ultimatum') || null)
    : null;
  return {
    goc: { standing: gocStanding, label: gocLabel, tone: gocTone, ultimatumArmed: Boolean(g.gocUltimatumArmed) },
    blackMarket: { heat, label: heat > 0 ? `被追踪 LV.${heat}` : '无痕', tone: heat > 0 ? 'warn' : 'neutral' },
    chaosInsurgency: { repelled: ci, label: ci > 0 ? `已击退 ${ci} 波` : '活跃', tone: ci > 0 ? 'good' : 'warn' },
    serpentHand: { label: heat === 0 ? '静默' : '留意中', tone: 'neutral' },
    ultimatumDue: ultimatumDue ? { dueCycle: ultimatumDue.dueCycle } : null,
  };
}

/* ACTION 1 — Courting GOC: spend budget to raise standing and disarm an incoming ultimatum.
   Cost scales with how hostile they currently are. Returns a pure plan (no side effects). */
export function planGocGoodwill(goiState, funds) {
  const g = goiState || {};
  const standing = Number(g.gocStanding || 0);
  const cost = 60 + Math.max(0, -standing) * 20; // more hostile => costlier to appease
  const affordable = Number(funds || 0) >= cost;
  const worthIt = g.gocUltimatumArmed || standing < 2;
  return {
    ok: affordable && worthIt,
    cost,
    reason: !worthIt ? 'GOC 关系已足够稳固，无需再交好。'
      : !affordable ? `预算不足（需 ₵${cost}）。`
      : null,
    // effect magnitudes
    standingDelta: 2,
    disarmUltimatum: Boolean(g.gocUltimatumArmed),
  };
}

/* ACTION 2 — Forecasting: spend insight to reveal the next scheduled threat (a follow-up in flight). */
export function planForecast(goiState, insights) {
  const g = goiState || {};
  const pending = Array.isArray(g.pendingFollowups) ? g.pendingFollowups : [];
  const cost = 1;
  const totalInsight = insights
    ? ['reality', 'memetic', 'antimeme', 'entity'].reduce((s, k) => s + Number(insights[k] || 0), 0)
    : 0;
  const next = pending.slice().sort((a, b) => (a.dueCycle || 0) - (b.dueCycle || 0))[0] || null;
  const labels = {
    goc_ultimatum: 'GOC 将发来二次通牒（外交施压）',
    ci_entrance_raid: '混沌分裂者筹划武装突袭',
    whisper_echo: '低语源头将产生回声事件',
    paper_repercussion: '外部文献泄露引发连锁余波',
    black_market_fallout: '黑市交易将被审计追查',
    goc_strict_inspection: 'GOC 将启动高压复核',
  };
  return {
    ok: totalInsight >= cost && Boolean(next),
    cost,
    reason: totalInsight < cost ? '洞察不足（需 1 点）。'
      : !next ? '近期无已排定的外部威胁。'
      : null,
    threat: next ? { defId: next.defId, dueCycle: next.dueCycle, label: labels[next.defId] || '未知外部动向' } : null,
  };
}
