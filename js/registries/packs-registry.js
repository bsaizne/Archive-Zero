/* Extensible Pack & Loot Table Registry (Data-Driven — Add new packs without touching core engine!) */

import { INITIAL_ANOMALIES, PACK_POOL, PROTOCOLS } from '../data.js';

export const ALL_ANOMALIES = [...INITIAL_ANOMALIES, ...PACK_POOL];

export const PACK_DEFS = {
  standard: {
    id: 'standard',
    name: '标准收容档案袋',
    short: '标准收容袋',
    foilTheme: 'standard',
    costEnergy: 1,
    unlockCycle: 1,
    stockPerCycle: 2,
    tier: 'TETH',
    badge: 'Z / T / H',
    desc: '普鲁士蓝密封袋：稳定开出 ZAYIN–HE 级收容异常 + PE-能源箱 + 随机协议。',
    roll(rng = Math.random) {
      const pool = ALL_ANOMALIES.filter((a) => ['ZAYIN', 'TETH', 'HE'].includes(a.tier));
      const anom = structuredClone(pool[Math.floor(rng() * pool.length)]);
      const proto = PROTOCOLS[Math.floor(rng() * PROTOCOLS.length)];
      return {
        primaryAnomaly: anom,
        extras: [
          { type: 'energy', count: 1, label: 'PE-能源箱 ×1' },
          { type: 'protocol', proto, label: `${proto.name} ×1` },
        ],
      };
    },
  },
  logistics: {
    id: 'logistics',
    name: '后勤武装补给袋',
    short: '后勤武装袋',
    foilTheme: 'logistics',
    costEnergy: 1,
    unlockCycle: 1,
    stockPerCycle: 2,
    tier: 'TETH',
    badge: '救命装备',
    desc: '橄榄灰补给袋：不出异常！专出 MTF / 特工 / 稳定锚 / 屏蔽笼 / 记忆删除剂。',
    roll(rng = Math.random) {
      const protoA = PROTOCOLS[Math.floor(rng() * PROTOCOLS.length)];
      const protoB = PROTOCOLS[(PROTOCOLS.indexOf(protoA) + 1 + Math.floor(rng() * 2)) % PROTOCOLS.length];
      const giveMtf = rng() < 0.45;
      return {
        primaryAnomaly: null,
        headline: giveMtf ? 'MTF 机动特遣支援已抵站' : '站点定制收容武装包',
        quote: '“当防爆玻璃开始渗血时，只有铅墙、稳定锚和脉冲步枪不会背叛你。”',
        extras: [
          giveMtf
            ? { type: 'mtf', label: 'MTF 九尾狐支援 ×1' }
            : { type: 'dclass', count: 2, label: 'D 级消耗人员 ×2' },
          { type: 'protocol', proto: protoA, label: `${protoA.name} ×1` },
          { type: 'protocol', proto: protoB, label: `${protoB.name} ×1` },
        ],
      };
    },
  },
  highrisk: {
    id: 'highrisk',
    name: '高危禁闭收容袋',
    short: '高危禁闭袋',
    foilTheme: 'keter',
    costEnergy: 2,
    unlockCycle: 2,
    stockPerCycle: 1,
    tier: 'WAW',
    badge: 'W / A 必出',
    desc: '暗红黄铜密封袋：必出 WAW / ALEPH 顶级产能异常 + 2 能源，落桌初始稳定度偏低！',
    roll(rng = Math.random) {
      const pool = ALL_ANOMALIES.filter((a) => ['WAW', 'ALEPH'].includes(a.tier));
      const anom = structuredClone(pool[Math.floor(rng() * pool.length)]);
      anom.stability = Math.max(1, anom.stability - 1);
      const proto = PROTOCOLS[Math.floor(rng() * PROTOCOLS.length)];
      return {
        primaryAnomaly: anom,
        extras: [
          { type: 'energy', count: 2, label: 'PE-能源箱 ×2' },
          { type: 'protocol', proto, label: `${proto.name} ×1` },
        ],
      };
    },
  },
  blackmarket: {
    id: 'blackmarket',
    name: '黑市异常盲盒',
    short: '黑市盲盒',
    foilTheme: 'blackmarket',
    costEnergy: 2,
    unlockCycle: 3,
    stockPerCycle: 1,
    tier: 'HE',
    badge: 'GoI 珍品',
    desc: '绛紫烫金黑市货：高概率出 914 转化炉 / 奇点核 / 禁忌密文，也可能夹带精神污染！',
    roll(rng = Math.random) {
      const r = rng();
      if (r < 0.38) {
        const converter = structuredClone(ALL_ANOMALIES.find((a) => a.sprite === 'clockwork') || ALL_ANOMALIES[0]);
        return {
          primaryAnomaly: converter,
          extras: [
            { type: 'clue', label: '黑市禁忌密文 ×1' },
            { type: 'energy', count: 1, label: 'PE-能源箱 ×1' },
          ],
        };
      }
      const cursed = rng() < 0.45;
      return {
        primaryAnomaly: null,
        headline: cursed ? '黑市走私品（夹带认知污染！）' : 'GoI 走私奇物箱',
        quote: '“MC&D 拍卖行从不保证货物无害，只保证它绝对值回票价。”',
        extras: [
          { type: 'singularity', label: '高纯度奇点核 ×1（抵 3 能源）' },
          { type: 'clue', label: '黑市禁忌密文 ×1' },
          cursed
            ? { type: 'fear', label: '精神污染 · 恐惧 ×1（假货陷阱！）' }
            : { type: 'protocol', proto: PROTOCOLS[0], label: `${PROTOCOLS[0].name} ×1` },
        ],
      };
    },
  },
};

export function registerPackDef(def) {
  PACK_DEFS[def.id] = def;
}

export function getPackDef(packId) {
  return PACK_DEFS[packId] || PACK_DEFS.standard;
}

/* Generate 3 distinct blind-quote sealed pouch offers for the Every-2-Cycles Ritual */
export function generateThreeChoiceOffers(cycle = 1, rng = Math.random) {
  const shuffled = [...ALL_ANOMALIES].sort(() => rng() - 0.5);
  // Ensure escalating risk variety: 1 steady (Z/T/H), 1 medium/tool (H/W), 1 spicy (W/A) as cycles grow
  const lowPool = shuffled.filter((a) => ['ZAYIN', 'TETH', 'HE'].includes(a.tier));
  const midPool = shuffled.filter((a) => ['TETH', 'HE', 'WAW'].includes(a.tier));
  const highPool = shuffled.filter((a) => (cycle >= 3 ? ['WAW', 'ALEPH'] : ['HE', 'WAW']).includes(a.tier));

  const picks = [];
  const addUnique = (pool) => {
    const found = pool.find((a) => !picks.some((p) => p.code === a.code));
    if (found) picks.push(structuredClone(found));
  };
  addUnique(lowPool);
  addUnique(midPool);
  addUnique(highPool);
  while (picks.length < 3) {
    addUnique(shuffled);
  }

  return picks.map((anom) => ({
    anomaly: anom,
    packId: anom.tier === 'WAW' || anom.tier === 'ALEPH' ? 'highrisk' : anom.sprite === 'clockwork' ? 'blackmarket' : 'standard',
    foilTheme: anom.tier === 'WAW' || anom.tier === 'ALEPH' ? 'keter' : anom.sprite === 'clockwork' ? 'blackmarket' : 'standard',
    blindQuote: anom.quote,
    tier: anom.tier,
    scpClass: anom.scpClass,
    realmLabel: anom.type.split('·')[0].trim(),
  }));
}
