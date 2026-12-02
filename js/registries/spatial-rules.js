/* Extensible Scheme D Blueprint Sectors & Spatial Link Rules Registry */

export const SECTOR_DEFS = [
  { id: 'sectorB1', code: 'B1', x: 192, y: 178, w: 396, h: 444, role: 'control', workSpeedMult: 0.8 },
  { id: 'sectorHub', code: 'HUB', x: 614, y: 178, w: 326, h: 444, role: 'hub' },
  { id: 'sectorB2', code: 'B2', x: 966, y: 178, w: 344, h: 444, role: 'isolation', blocksMemetic: true },
  { id: 'sectorB3', code: 'B3', x: 192, y: 644, w: 944, h: 220, role: 'staging' },
];

export const CONDUIT_PIPES = [
  'M 588 320 L 614 320',
  'M 588 485 L 614 485',
  'M 940 320 L 966 320',
  'M 940 485 L 966 485',
  'M 777 622 L 777 644',
  'M 390 622 L 390 644',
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
      return !ctx.faradayShielded.has(memSource.id) && !sec?.blocksMemetic;
    },
  },
];

export function registerSpatialRule(rule) {
  SPATIAL_PAIR_RULES.push(rule);
}

export function evaluateSpatialGraph(cards) {
  const links = [];
  const auroraBoosted = new Set();
  const humeShielded = new Set();
  const faradayShielded = new Set();
  const mnesticRevealed = new Set();
  const memeticInfected = new Map();
  let redHazardCount = 0;
  let blueShieldCount = 0;

  const anomalies = cards.filter((c) => c.kind === 'anomaly');
  const protocols = cards.filter((c) => c.kind === 'protocol' && c.radius);

  // 1. Protocol Coverage Pass (SRA, Faraday & W-Class Mnestics)
  protocols.forEach((p) => {
    const pc = cardCenter(p);
    anomalies.forEach((a) => {
      const ac = cardCenter(a);
      if (Math.hypot(pc.x - ac.x, pc.y - ac.y) <= p.radius) {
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
  const ctx = { faradayShielded, humeShielded, mnesticRevealed };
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
          if (rule.kind === 'hazard') redHazardCount += 1;
          if (rule.kind === 'auroraBoost') {
            auroraBoosted.add(a.id);
            auroraBoosted.add(b.id);
          }
        }
      });
    }
  }

  // 3. Unshielded Memetic UI Corruption Spread (infects ALL neighboring cards within 265px outside B2!)
  const unshieldedMemeticSources = anomalies.filter(
    (a) => a.anomalyData?.metaTrait === 'memetic' && !faradayShielded.has(a.id) && !getCardSector(a)?.blocksMemetic,
  );
  unshieldedMemeticSources.forEach((src) => {
    const sc = cardCenter(src);
    cards.forEach((target) => {
      if (target.id === src.id) return;
      if (target.protoId === 'faraday' || faradayShielded.has(target.id)) return;
      if (getCardSector(target)?.blocksMemetic) return;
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
    redHazardCount,
    blueShieldCount,
  };
}
