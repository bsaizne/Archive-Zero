import { getAnomalyTraits, getContainmentMutation } from './containment-rules.js';
import { CONTAINMENT_TRAITS } from './registries/containment-registry.js';

function stringList(value) {
  return Array.isArray(value) ? [...new Set(value.filter((item) => typeof item === 'string'))] : [];
}

export function ensureAnomalyResearch(anomalyData) {
  if (!anomalyData) return null;
  const existing = anomalyData.containmentResearch;
  if (!existing || typeof existing !== 'object' || Array.isArray(existing)) {
    anomalyData.containmentResearch = {
      level: 0, traits: [], factors: [], mutationRevealed: false, logs: [],
    };
    anomalyData.observation = 0;
    (anomalyData.rules || []).forEach((rule) => { rule.revealed = false; });
    return anomalyData.containmentResearch;
  }
  existing.level = Math.max(0, Math.min(3, Math.floor(Number(existing.level) || 0)));
  existing.traits = stringList(existing.traits);
  existing.factors = stringList(existing.factors);
  existing.mutationRevealed = Boolean(existing.mutationRevealed);
  existing.logs = Array.isArray(existing.logs) ? existing.logs.filter((entry) =>
    entry && typeof entry === 'object' && typeof entry.text === 'string').slice(-12) : [];
  const revealedCount = (anomalyData.rules || []).filter((rule) => rule.revealed).length;
  anomalyData.observation = Number.isFinite(Number(anomalyData.observation))
    ? Math.max(0, Math.min(3, Math.floor(Number(anomalyData.observation)))) : revealedCount;
  return existing;
}

export function advanceAnomalyResearch(anomalyData, evaluation, context) {
  const research = ensureAnomalyResearch(anomalyData);
  if (!research) return { level: 0, newTraits: [], newFactors: [] };
  research.level = Math.min(3, research.level + 1);
  const newTraits = [];
  const nextTrait = getAnomalyTraits(anomalyData).find((trait) => !research.traits.includes(trait));
  if (nextTrait) {
    research.traits.push(nextTrait);
    newTraits.push(nextTrait);
  }
  const newFactors = [];
  (evaluation?.factors || []).forEach((factor) => {
    if (research.factors.includes(factor.id) || newFactors.length >= 2) return;
    research.factors.push(factor.id);
    newFactors.push(factor);
  });
  if (research.level >= 2) research.mutationRevealed = true;
  const time = Math.max(0, Number(context?.time || 0));
  const cellId = context?.cellId || null;
  newTraits.forEach((trait) => research.logs.push({
    time, cellId, kind: 'trait',
    text: '鉴定特性：' + (CONTAINMENT_TRAITS[trait]?.label || trait),
  }));
  newFactors.forEach((factor) => {
    if (factor.kind === 'mutation' && !research.mutationRevealed) return;
    research.logs.push({ time, cellId, kind: factor.kind, text: factor.label, sourceCellId: factor.sourceCellId || null });
  });
  if (research.mutationRevealed && !research.logs.some((entry) => entry.kind === 'mutation')) {
    const mutationFactor = (evaluation?.factors || []).find((factor) => factor.kind === 'mutation');
    if (mutationFactor) research.logs.push({ time, cellId, kind: 'mutation', text: mutationFactor.label });
  }
  research.logs = research.logs.slice(-12);
  return { level: research.level, newTraits, newFactors };
}

export function getAnomalyResearchView(anomalyData, evaluation) {
  const research = anomalyData?.containmentResearch;
  const allTraits = getAnomalyTraits(anomalyData);
  const knownTraits = stringList(research?.traits);
  const knownFactorIds = new Set(stringList(research?.factors));
  const isFactorVisible = (factor) => knownFactorIds.has(factor.id) &&
    (factor.kind !== 'mutation' || research?.mutationRevealed);
  const knownFactors = (evaluation?.factors || []).filter(isFactorVisible);
  const hasUnknownActiveFactors = (evaluation?.factors || []).some((factor) => !isFactorVisible(factor));
  return {
    level: Math.max(0, Math.min(3, Number(research?.level || 0))),
    traitLabels: knownTraits.map((trait) => CONTAINMENT_TRAITS[trait]?.label || trait),
    unknownTraitCount: Math.max(0, allTraits.length - knownTraits.length),
    mutation: research?.mutationRevealed ? getContainmentMutation(anomalyData) : null,
    pressureText: Number(research?.level || 0) >= 2 && evaluation ? '×' + evaluation.pressureMult.toFixed(2) : '待测定',
    factors: knownFactors,
    hasUnknownActiveFactors,
    experiments: Array.isArray(research?.logs) ? research.logs.slice(-4).reverse() : [],
  };
}

export function getAnomalyCardView(anomalyData) {
  if (!anomalyData?.containmentResearch) return anomalyData;
  const research = ensureAnomalyResearch(anomalyData);
  const view = Object.assign({}, anomalyData);
  const observation = Number(anomalyData.observation || 0);
  view.stats = Object.fromEntries(Object.entries(anomalyData.stats || {}).map(([axis, value], index) =>
    [axis, index < observation * 2 ? value : null]));
  view.protocols = (anomalyData.protocols || []).filter((protocol) => research.traits.includes(protocol));
  view.talents = (anomalyData.talents || []).slice(0, observation >= 3 ? 2 : observation >= 2 ? 1 : 0);
  return view;
}
