/* Extensible Pack & Loot Table Registry (v0.7 Pure SCP Budget ₵ Requisition Packs) */

import { INITIAL_ANOMALIES, PACK_POOL, PROTOCOLS } from '../data.js';

// Original entries remain dormant until the research/containment foundation is complete.
export const ALL_ANOMALIES = [...INITIAL_ANOMALIES, ...PACK_POOL];

export const PACK_DEFS = {
  standard: {
    id: 'standard',
    name: '常规收容转运袋',
    short: '常规转运袋',
    foilTheme: 'standard',
    costFunds: 90,
    unlockCycle: 1,
    stockPerCycle: 2,
    tier: 'TETH',
    badge: 'Z / T / H',
    desc: '普鲁士蓝转运袋：向总部申请接管 1 只 ZAYIN–HE 稳健异常（扩充周期津贴）+ 1 份随机收容协议。',
    roll(rng = Math.random) {
      const pool = ALL_ANOMALIES.filter((a) => ['ZAYIN', 'TETH', 'HE'].includes(a.tier));
      const anom = structuredClone(pool[Math.floor(rng() * pool.length)]);
      const proto = PROTOCOLS[Math.floor(rng() * PROTOCOLS.length)];
      return {
        primaryAnomaly: anom,
        extras: [
          { type: 'protocol', proto, label: `${proto.name} ×1` },
        ],
      };
    },
  },
  logistics: {
    id: 'logistics',
    name: '收容设备补给袋',
    short: '设备补给袋',
    foilTheme: 'logistics',
    costFunds: 80,
    unlockCycle: 1,
    stockPerCycle: 2,
    tier: 'TETH',
    badge: '保命装备',
    desc: '橄榄灰后勤箱：不出异常！专出 2 份随机收容设备（稳定锚/屏蔽笼/删除剂/W级强化剂）+ 安保人员支援。',
    roll(rng = Math.random) {
      const protoA = PROTOCOLS[Math.floor(rng() * PROTOCOLS.length)];
      const protoB = PROTOCOLS[(PROTOCOLS.indexOf(protoA) + 1 + Math.floor(rng() * 2)) % PROTOCOLS.length];
      const giveMtf = rng() < 0.35;
      return {
        primaryAnomaly: null,
        headline: giveMtf ? 'MTF 机动特遣支援已抵站' : 'SITE-09 收容设备补给箱',
        quote: '“面对无法毁灭的异常，只有铅墙、稳定锚与记忆删除剂能守住帷幕。”',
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
    name: '高危异常接管袋',
    short: '高危接管袋',
    foilTheme: 'keter',
    costFunds: 150,
    unlockCycle: 2,
    stockPerCycle: 1,
    tier: 'WAW',
    badge: 'W / A 高补贴',
    desc: '暗红黄铜封袋：必出 WAW / ALEPH 高额津贴异常（₵165–₵260/周期）+ 1 份协议，初始稳度偏低！',
    roll(rng = Math.random) {
      const pool = ALL_ANOMALIES.filter((a) => ['WAW', 'ALEPH'].includes(a.tier));
      const anom = structuredClone(pool[Math.floor(rng() * pool.length)]);
      anom.stability = Math.max(1, anom.stability - 1);
      const proto = PROTOCOLS[Math.floor(rng() * PROTOCOLS.length)];
      return {
        primaryAnomaly: anom,
        extras: [
          { type: 'protocol', proto, label: `${proto.name} ×1` },
        ],
      };
    },
  },
  blackmarket: {
    id: 'blackmarket',
    name: 'GoI 黑市密件袋',
    short: '黑市密件袋',
    foilTheme: 'blackmarket',
    costFunds: 160,
    unlockCycle: 3,
    stockPerCycle: 1,
    tier: 'HE',
    badge: 'GoI 珍品',
    desc: '绛紫烫金黑市袋：高概率出 914 转化炉 / 机密科研拨款 / 禁忌密文，也可能夹带认知污染陷阱！',
    roll(rng = Math.random) {
      const r = rng();
      if (r < 0.4) {
        const converter = structuredClone(ALL_ANOMALIES.find((a) => a.sprite === 'clockwork') || ALL_ANOMALIES[0]);
        return {
          primaryAnomaly: converter,
          extras: [
            { type: 'clue', label: '黑市禁忌密文 ×1' },
          ],
        };
      }
      const cursed = rng() < 0.42;
      return {
        primaryAnomaly: null,
        headline: cursed ? '黑市走私品（夹带认知污染！）' : 'GoI 秘密科研资助箱',
        quote: '“MC&D 拍卖行从不保证货物无害，只保证它绝对值回票价。”',
        extras: [
          { type: 'grant', amount: 240, label: 'GoI 机密科研拨款 +₵240' },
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

/* Generate 3 distinct blind-quote sealed pouch offers for Even-Cycle Mandatory Directive */
export function generateThreeChoiceOffers(cycle = 1, rng = Math.random) {
  const shuffled = [...ALL_ANOMALIES].sort(() => rng() - 0.5);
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
