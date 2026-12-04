/* Extensible Declarative Pure-Cultist Recipe Registry (Zero Hardcoded if/else in Core Engine!) */

import { PROTOCOLS } from '../data.js';

export const RECIPE_REGISTRY = [
  // 1. Cleanse Mental Contamination with Amnestics (WORK or STUDY)
  {
    id: 'cleanse_fear_amnestics',
    modes: ['legacy'],
    discoveryLabel: '记忆清洗精神污染',
    verb: ['work', 'study'],
    priority: 100,
    match({ cards }) {
      return cards.some((c) => c.kind === 'fear') && cards.some((c) => c.protoId === 'amnestics');
    },
    execute({ cards, verb, api }) {
      cards.filter((c) => c.kind === 'personnel').forEach((p) => api.spawn(p, verb.x + 110, verb.y));
      api.addHume(0.10);
      api.log('[认知净化] A级记忆删除剂彻底消融了精神污染，站点休谟 +0.10。', 'good');
    },
  },

  // 2. Cleanse Mental Contamination with Idle Gramophone Lullaby (STUDY)
  {
    id: 'cleanse_fear_gramophone',
    modes: ['legacy'],
    discoveryLabel: '留声机童年旋律抚平恐惧',
    verb: ['study'],
    priority: 98,
    match({ cards }) {
      return cards.some((c) => c.kind === 'fear') && cards.some((c) => c.anomalyData?.sprite === 'gramophone');
    },
    execute({ cards, verb, api }) {
      const gram = cards.find((c) => c.anomalyData?.sprite === 'gramophone');
      api.spawn(gram, verb.x - 90, verb.y);
      api.addHume(0.12);
      api.log('[听觉抚慰] 空转留声机的旧旋律安抚并消融了精神污染，休谟 +0.12。', 'good');
    },
  },

  // 2.5 Invert A-Class Amnestics into W-Class Mnestics (via 914 Converter or Clue)
  {
    id: 'invert_amnestics_to_mnestics',
    discoveryLabel: '逆转合成 W级记忆强化剂',
    verb: ['study'],
    priority: 96,
    match({ cards }) {
      return cards.some((c) => c.protoId === 'amnestics') &&
        cards.some((c) => c.anomalyData?.sprite === 'clockwork' || c.kind === 'clue');
    },
    execute({ cards, verb, api }) {
      const conv = cards.find((c) => c.anomalyData?.sprite === 'clockwork');
      if (conv) api.spawn(conv, verb.x - 100, verb.y);
      api.spawnProtocol('mnestics', verb.x + 95, verb.y + 85);
      api.log('[药剂逆转] A级记忆删除剂被逆转为【W级记忆强化剂】——现在你可以直视逆模因盲区了！', 'good');
    },
  },

  // 3. SCP-914 Converter + D-Class -> Cybernetic Elite Agent
  {
    id: 'refine_914_dclass',
    modes: ['legacy'],
    discoveryLabel: '转化炉超精加工 D级人员 → 义体特工',
    verb: ['study'],
    priority: 95,
    match({ cards }) {
      return cards.some((c) => c.anomalyData?.sprite === 'clockwork') && cards.some((c) => c.stackKey === 'dclass');
    },
    execute({ cards, verb, api }) {
      const conv = cards.find((c) => c.anomalyData?.sprite === 'clockwork');
      api.spawn(conv, verb.x - 100, verb.y);
      api.spawn({
        kind: 'personnel',
        tier: 'WAW',
        name: '914 义体改造特工',
        subtitle: '发条超精造物 · 高效镇压',
        sigil: 'suppression',
        desc: '经由黄铜四档转化炉超精加工诞生的铜铁义体特工，兼具作业与强力镇压能力。',
        aspects: ['personnel', 'suppression'],
        count: 1,
        stackable: false,
      }, verb.x + 100, verb.y + 80);
      api.log('[914 超精加工] 齿轮轰鸣！D级人员脱胎换骨为【914 义体改造特工】！', 'good');
    },
  },

  // 4. SCP-914 Converter + Clue -> Classified Budget Grant (+₵220) + Insight
  {
    id: 'refine_914_energy',
    discoveryLabel: '转化炉精炼密文换取 O5 专项拨款',
    verb: ['study'],
    priority: 94,
    match({ cards }) {
      return cards.some((c) => c.anomalyData?.sprite === 'clockwork') && cards.some((c) => c.kind === 'clue');
    },
    execute({ cards, verb, api }) {
      const conv = cards.find((c) => c.anomalyData?.sprite === 'clockwork');
      api.spawn(conv, verb.x - 100, verb.y);
      api.addFunds(220);
      api.addInsight('reality', 1);
      api.log('[914 精炼] 禁忌密文经黄铜转化炉解析为 O5 机密白皮书：获得专项拨款 +₵220 与 现实洞察 +1！', 'good');
    },
  },

  // 5. SCP-914 Converter + Protocol -> Thaumiel Mega-Anchor (R=380px)
  {
    id: 'refine_914_protocol',
    modes: ['legacy'],
    discoveryLabel: '转化炉锻造 Thaumiel 巨型稳定锚',
    verb: ['study'],
    priority: 93,
    match({ cards }) {
      return cards.some((c) => c.anomalyData?.sprite === 'clockwork') && cards.some((c) => c.kind === 'protocol');
    },
    execute({ cards, verb, api }) {
      const conv = cards.find((c) => c.anomalyData?.sprite === 'clockwork');
      api.spawn(conv, verb.x - 100, verb.y);
      api.spawn({
        kind: 'protocol',
        tier: 'ALEPH',
        name: 'Thaumiel 巨型稳定锚',
        subtitle: '超大半径 380px · 全翼庇护',
        sigil: 'sra',
        protoId: 'mega-sra',
        radius: 380,
        radiusKind: 'blue',
        desc: '经转化炉超精重构的机密级现实稳定锚，半径覆盖半张档案桌！',
        aspects: ['protocol'],
        count: 1,
        stackable: false,
      }, verb.x + 100, verb.y + 80);
      api.log('[914 超精加工] 协议升格为【Thaumiel 巨型稳定锚】（R=380px）！', 'good');
    },
  },

  // 6. Merge Two Clues -> High-Risk Anomaly Transfer Coordinates
  {
    id: 'merge_clues_pouch',
    discoveryLabel: '双密文拼合高危异常转运坐标',
    verb: ['study'],
    priority: 90,
    match({ cards }) {
      return cards.length === 2 && cards.every((c) => c.kind === 'clue');
    },
    execute({ verb, api }) {
      api.spawnPouch('highrisk', verb.x, verb.y + 120);
      api.log('[密文破译] 两份报告拼合出了【高危异常转运坐标】！', 'good');
    },
  },

  // 7. Extract E.G.O from 3/3 Decrypted Anomaly
  {
    id: 'extract_ego',
    discoveryLabel: '榨取异常专属 E.G.O 武装',
    verb: ['study'],
    priority: 85,
    match({ slots }) {
      const a = slots[0].card;
      const b = slots[1]?.card;
      return Boolean(a?.anomalyData?.observation >= 3 && !a.anomalyData.egoExtracted && (!b || b.kind === 'personnel'));
    },
    execute({ slots, verb, api }) {
      const a = slots[0].card;
      const b = slots[1]?.card;
      api.spawn(a, verb.x - 100, verb.y);
      if (b) api.spawn(b, verb.x + 100, verb.y);
      api.spawn({
        kind: 'ego',
        tier: a.tier,
        name: `E.G.O · ${a.anomalyData.ego}`,
        subtitle: `提取自 ${a.anomalyData.code}`,
        sigil: 'ego',
        desc: `从 ${a.name} 榨取的异常武装：投入【作业】可令能源翻倍，投入【突破危机】可强力镇压。`,
        aspects: ['ego', 'suppression'],
        count: 1,
        stackable: false,
      }, verb.x, verb.y + 125);
      a.anomalyData.egoExtracted = true;
      api.log(`[E.G.O 提取] 专属武装【${a.anomalyData.ego}】已实体化落在桌面！`, 'good');
    },
  },

  // 8. Stairwell 404 + Any Anomaly -> Abyss Forbidden Codex
  {
    id: 'cross_stairwell_abyss',
    discoveryLabel: '404 阶梯深渊打捞密文',
    verb: ['study'],
    priority: 80,
    match({ cards }) {
      return cards.length === 2 && cards.every((c) => c.kind === 'anomaly') && cards.some((c) => c.anomalyData?.sprite === 'stairwell');
    },
    execute({ cards, verb, api }) {
      api.spawn(cards[0], verb.x - 105, verb.y);
      api.spawn(cards[1], verb.x + 105, verb.y);
      api.spawnClue('深渊禁忌密文', '404 阶梯底端回收记录', 'ALEPH', verb.x, verb.y + 125);
      api.log('[404 深渊打捞] 从无尽阶梯底端回收了【深渊禁忌密文】！', 'good');
    },
  },

  // 9. Mimic + Cabinet Zero -> Cognitohazard Fragment Codex
  {
    id: 'cross_mimic_cabinet',
    discoveryLabel: '拟态体 × 零号档案柜认知共振',
    verb: ['study'],
    priority: 79,
    match({ cards }) {
      const sp = cards.map((c) => c.anomalyData?.sprite);
      return sp.includes('mimic') && sp.includes('cabinet');
    },
    execute({ cards, verb, api }) {
      api.spawn(cards[0], verb.x - 105, verb.y);
      api.spawn(cards[1], verb.x + 105, verb.y);
      api.spawnClue('逆模因残页密文', '认知夹缝析出记录', 'WAW', verb.x, verb.y + 125);
      api.log('[认知共振] 拟态体与零号档案柜碰撞析出了【逆模因残页密文】！', 'good');
    },
  },

  // 10. Embers + Fairytale Cross-Test -> Massive Research Windfall + Immediate Breach!
  {
    id: 'cross_embers_fairytale',
    discoveryLabel: '过载余烬 × 童话圣像熔毁实验',
    verb: ['study'],
    priority: 78,
    match({ cards }) {
      return cards.length === 2 && cards.every((c) => c.kind === 'anomaly') &&
        cards.some((c) => c.anomalyData?.weather === 'embers') &&
        cards.some((c) => c.anomalyData?.realm === 'fairytale');
    },
    execute({ cards, verb, api }) {
      const first = api.spawn(cards[0], verb.x - 105, verb.y);
      api.spawn(cards[1], verb.x + 105, verb.y);
      api.addFunds(190);
      api.addInsight('reality', 1);
      api.log('[熔毁实验] 危险交叉实验换回紧急科研数据 +₵190 与 现实洞察 +1，但引发了收容突破！', 'warn');
      api.triggerBreach(first, '交叉实验熔毁');
    },
  },

  // 11. GoI Sell High-Risk WAW/ALEPH Anomaly -> ₵240 + MTF
  {
    id: 'goi_sell_keter',
    discoveryLabel: '向外部组织转交高危异常',
    verb: ['talk'],
    priority: 90,
    match({ cards }) {
      const c = cards[0];
      return Boolean(c?.kind === 'anomaly' && (c.tier === 'WAW' || c.tier === 'ALEPH'));
    },
    execute({ cards, verb, api }) {
      const envoy = cards[0];
      api.consumeTarget?.(envoy);
      api.addFunds(240);
      api.spawnMtf(verb.x + 110, verb.y + 100, 'MTF 雇佣特遣队');
      api.log(`[黑市交割] 已将高危异常 ${envoy.name} 移交外部组织，换回 +₵240 预算与 MTF 增援！`, 'good');
    },
  },

  // 12. GoI Trade Clue/Codex -> MTF Reinforcement
  {
    id: 'goi_codex_summon',
    discoveryLabel: '以禁忌密文征召特遣队',
    verb: ['talk'],
    priority: 85,
    match({ cards }) {
      return Boolean(cards[0]?.kind === 'clue');
    },
    execute({ verb, api }) {
      api.spawnMtf(verb.x + 90, verb.y + 120, 'MTF 九尾狐增援');
      api.log('[特遣征召] 密文换取了 1 支【MTF 九尾狐增援】空降桌面！', 'good');
    },
  },
];

export function registerRecipe(rule) {
  RECIPE_REGISTRY.push(rule);
  RECIPE_REGISTRY.sort((a, b) => (b.priority || 0) - (a.priority || 0));
}

export function getTotalRecipeCount(mode = 'legacy') {
  // Include 3 inline modifier discoveries only when the active mode supports them.
  const active = RECIPE_REGISTRY.filter((rule) => !rule.modes || rule.modes.includes(mode));
  return active.length + 3;
}

export function getRecipeDiscoveryIds(mode = 'legacy') {
  return [
    ...RECIPE_REGISTRY.filter((rule) => !rule.modes || rule.modes.includes(mode)).map((rule) => rule.id),
    'work_with_ego',
    'work_safe_amnestics',
    'work_mnestics_antimeme',
  ];
}

export function matchAndExecuteRecipe(verb, api, { mode = 'legacy' } = {}) {
  const cards = verb.slots.map((s) => s.card).filter(Boolean);
  const sorted = [...RECIPE_REGISTRY].sort((a, b) => (b.priority || 0) - (a.priority || 0));
  for (const rule of sorted) {
    const verbs = Array.isArray(rule.verb) ? rule.verb : [rule.verb];
    if (!verbs.includes(verb.kind) || (rule.modes && !rule.modes.includes(mode))) continue;
    if (rule.match({ cards, slots: verb.slots, verb })) {
      api.recordDiscovery(rule.id, rule.discoveryLabel);
      rule.execute({ cards, slots: verb.slots, verb, api });
      return true;
    }
  }
  return false;
}

function isReactiveStudySample(card, mode = 'legacy') {
  if (!card) return false;
  if (card.kind === 'clue') return true;
  if (card.protoId === 'amnestics') return true;
  if (mode === 'legacy' && (card.kind === 'fear' || card.kind === 'protocol' || card.stackKey === 'dclass')) return true;
  if (card.kind === 'anomaly') {
    const ad = card.anomalyData || {};
    if (ad.sprite === 'clockwork' || ad.sprite === 'stairwell' || ad.sprite === 'mimic' || ad.sprite === 'cabinet') return true;
    if (ad.weather === 'embers' || ad.realm === 'fairytale') return true;
  }
  return false;
}

export function diagnoseStudyAttempt(slots = [], { mode = 'pa' } = {}) {
  const cards = (Array.isArray(slots) ? slots : []).map((s) => s?.card).filter(Boolean);
  if (cards.length === 0) {
    return {
      code: 'empty',
      tone: 'info',
      message: '请先选择至少 1 项样本再执行交叉研究。',
    };
  }
  if (cards.length === 1 && cards[0].kind === 'anomaly') {
    const ad = cards[0].anomalyData || {};
    const obs = Math.max(0, Math.floor(Number(ad.observation || 0)));
    if (obs < 3) {
      return {
        code: 'incomplete_observation',
        tone: 'warn',
        message: `该异常档案尚未完全解密（当前 ${obs}/3），样本特性不足以稳定提取；请继续派特工巡检揭开黑条。`,
      };
    }
    if (ad.egoExtracted) {
      return {
        code: 'ego_already_extracted',
        tone: 'info',
        message: '该异常的专属 E.G.O 已提取完毕；如需探索交叉反应，请搭配样本 B。',
      };
    }
  }
  const hasReactive = cards.some((c) => isReactiveStudySample(c, mode));
  if (cards.length === 1 && hasReactive) {
    return {
      code: 'needs_partner',
      tone: 'info',
      message: '样本 A 检测到微弱共振波段，似乎需要搭配另一项介质（异常 / 协议 / 密文）触发反应。',
    };
  }
  if (cards.length === 2 && hasReactive) {
    return {
      code: 'partial_resonance',
      tone: 'info',
      message: '检测到单侧异常波段，但两项样本未能耦合；可尝试更换另一类介质组合。',
    };
  }
  return {
    code: 'no_resonance',
    tone: 'info',
    message: '当前样本组合未检测到可耦合的异常波段（未消耗任何样本或资源）。',
  };
}

export function getRandomProtocol() {
  return PROTOCOLS[Math.floor(Math.random() * PROTOCOLS.length)];
}
