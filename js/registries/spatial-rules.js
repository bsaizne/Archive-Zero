/* Extensible Scheme A Dual-Wing Blueprint Sectors & Spatial Link Rules Registry (v0.5) */

export const SECTOR_DEFS = [
  { id: 'sectorB1', code: 'B1', x: 192, y: 170, w: 546, h: 300, role: 'control', workSpeedMult: 0.8 },
  { id: 'sectorB2', code: 'B2', x: 764, y: 170, w: 546, h: 300, role: 'isolation', blocksMemetic: true },
  { id: 'sectorB3', code: 'B3', x: 192, y: 652, w: 1118, h: 212, role: 'staging' },
];

export const CONDUIT_PIPES = [
  'M 738 272 L 764 272',
  'M 738 378 L 764 378',
  'M 527 470 L 527 502',
  'M 975 470 L 975 502',
  'M 527 620 L 527 652',
  'M 751 620 L 751 652',
  'M 975 620 L 975 652',
];

export function cardCenter(card) {
  return { x: card.x + 68, y: card.y + 89 };
}

export function getCardSector(card) {
  const c = cardCenter(card);
  return SECTOR_DEFS.find((s) => c.x >= s.x && c.x <= s.x + s.w && c.y >= s.y && c.y <= s.y + s.h) || null;
}

/* Declarative Pairwise Spatial Rules — Add new spatial interactions cleanly! */
export const SPATIAL_PAIR_RULES = [
  {
    id: 'embers_vs_fairytale',
    radius: 265,
    color: 'red',
    label: '余烬熔毁',
    kind: 'hazard',
    test(a, b) {
      const ad = a.anomalyData;
      const bd = b.anomalyData;
      return (ad.weather === 'embers' || bd.weather === 'embers') &&
        (ad.realm === 'fairytale' || bd.realm === 'fairytale');
    },
  },
  {
    id: 'holy_light_resonance',
    radius: 265,
    color: 'gold',
    label: '圣光共鸣',
    kind: 'auroraBoost',
    test(a, b) {
      const ad = a.anomalyData;
      const bd = b.anomalyData;
      const clash = (ad.weather === 'embers' || bd.weather === 'embers') &&
        (ad.realm === 'fairytale' || bd.realm === 'fairytale');
      return !clash && (ad.metaTrait === 'weather-spread' || bd.metaTrait === 'weather-spread');
    },
  },
  {
    id: 'memetic_spread',
    radius: 265,
    color: 'red',
    label: '模因污染',
    kind: 'hazard',
    test(a, b, ctx) {
      const memSource = a.anomalyData.metaTrait === 'memetic' ? a : b.anomalyData.metaTrait === 'memetic' ? b : null;
      if (!memSource) return false;
      const sec = getCardSector(memSource);
      const isolated = ctx.isSectorIsolated ? ctx.isSectorIsolated(sec) : Boolean(sec?.blocksMemetic);
      return !ctx.faradayShielded.has(memSource.id) && !isolated;
    },
  },
];

export function registerSpatialRule(rule) {
  SPATIAL_PAIR_RULES.push(rule);
}

export function getEffectiveProtocolRadius(card, techMods = null) {
  if (!card || !card.radius || card.damaged) return 0;
  if (card.protoId === 'sra' && techMods?.sraRadiusMult) {
    return Math.round(card.radius * techMods.sraRadiusMult);
  }
  return card.radius;
}

export function evaluateSpatialGraph(cards, options = {}) {
  const techMods = options.techMods || null;
  const wings = options.wings || null;
  const links = [];
  const auroraBoosted = new Set();
  const humeShielded = new Set();
  const faradayShielded = new Set();
  const mnesticRevealed = new Set();
  const memeticInfected = new Map();
  const redHazardCardIds = new Set();
  let redHazardCount = 0;
  let blueShieldCount = 0;

  const isSectorIsolated = (sec) => Boolean(sec?.blocksMemetic && !(wings?.B2?.damaged));

  const anomalies = cards.filter((c) => c.kind === 'anomaly');
  const protocols = cards.filter((c) => c.kind === 'protocol' && c.radius && !c.damaged);

  // 1. Protocol Coverage Pass (SRA, Faraday & W-Class Mnestics — offline/damaged equipment skipped!)
  protocols.forEach((p) => {
    const pc = cardCenter(p);
    const effRadius = getEffectiveProtocolRadius(p, techMods);
    anomalies.forEach((a) => {
      const ac = cardCenter(a);
      if (Math.hypot(pc.x - ac.x, pc.y - ac.y) <= effRadius) {
        if (p.protoId === 'sra' || p.protoId === 'mega-sra') {
          humeShielded.add(a.id);
          blueShieldCount += 1;
          links.push({ from: pc, to: ac, color: 'blue', label: p.protoId === 'mega-sra' ? '强效稳流' : '休谟庇护' });
        } else if (p.protoId === 'faraday') {
          faradayShielded.add(a.id);
          blueShieldCount += 1;
          links.push({ from: pc, to: ac, color: 'blue', label: '模因屏蔽' });
        } else if (p.protoId === 'mnestics' && a.anomalyData?.metaTrait === 'antimeme') {
          mnesticRevealed.add(a.id);
          blueShieldCount += 1;
          links.push({ from: pc, to: ac, color: 'teal', label: '记忆显影' });
        }
      }
    });
  });

  // 2. Pairwise Anomaly Rules Pass
  const ctx = { faradayShielded, humeShielded, mnesticRevealed, isSectorIsolated };
  for (let i = 0; i < anomalies.length; i++) {
    for (let j = i + 1; j < anomalies.length; j++) {
      const a = anomalies[i];
      const b = anomalies[j];
      const ac = cardCenter(a);
      const bc = cardCenter(b);
      const dist = Math.hypot(ac.x - bc.x, ac.y - bc.y);

      SPATIAL_PAIR_RULES.forEach((rule) => {
        if (dist <= rule.radius && rule.test(a, b, ctx)) {
          links.push({ from: ac, to: bc, color: rule.color, label: rule.label });
          if (rule.kind === 'hazard') {
            redHazardCount += 1;
            redHazardCardIds.add(a.id);
            redHazardCardIds.add(b.id);
          }
          if (rule.kind === 'auroraBoost') {
            auroraBoosted.add(a.id);
            auroraBoosted.add(b.id);
          }
        }
      });
    }
  }

  // 3. Unshielded Memetic UI Corruption Spread (infects ALL neighboring cards within 265px outside intact B2!)
  const unshieldedMemeticSources = anomalies.filter(
    (a) => a.anomalyData?.metaTrait === 'memetic' && !faradayShielded.has(a.id) && !isSectorIsolated(getCardSector(a)),
  );
  unshieldedMemeticSources.forEach((src) => {
    const sc = cardCenter(src);
    cards.forEach((target) => {
      if (target.id === src.id) return;
      if (target.protoId === 'faraday' || faradayShielded.has(target.id)) return;
      if (isSectorIsolated(getCardSector(target))) return;
      const tc = cardCenter(target);
      if (Math.hypot(sc.x - tc.x, sc.y - tc.y) <= 265) {
        if (!memeticInfected.has(target.id)) {
          memeticInfected.set(target.id, {
            sourceId: src.id,
            sourceName: src.name,
            sourceSprite: src.anomalyData?.sprite || 'default',
          });
        }
      }
    });
  });

  return {
    links,
    auroraBoosted,
    humeShielded,
    faradayShielded,
    mnesticRevealed,
    memeticInfected,
    unshieldedMemeticSources,
    redHazardCardIds,
    redHazardCount,
    blueShieldCount,
  };
}
