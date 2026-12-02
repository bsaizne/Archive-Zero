/* Cultist Simulator–Style Tabletop Entities: Cards, Aspects, Verbs */

import { INITIAL_ANOMALIES, PACK_POOL, PROTOCOLS } from './data.js';

export const ASPECT_META = {
  anomaly: { label: '异常', cls: 'asp-anomaly' },
  personnel: { label: '人员', cls: 'asp-personnel' },
  energy: { label: '能源', cls: 'asp-energy' },
  protocol: { label: '协议', cls: 'asp-protocol' },
  ego: { label: 'E.G.O', cls: 'asp-energy' },
  pouch: { label: '机密袋', cls: 'asp-anomaly' },
  clue: { label: '线索', cls: 'asp-protocol' },
  danger: { label: '高危', cls: 'asp-danger' },
  suppression: { label: '镇压', cls: 'asp-personnel' },
  memetic: { label: '模因', cls: 'asp-danger' },
  fear: { label: '污染', cls: 'asp-danger' },
};

/* Lean Day 1 Start: 1 Safe Anomaly + 2 Personnel + 1 SRA + 2 Energy + 1 Sealed Standard Pouch
   so pack-opening is immediately the beating heart of progression! */
export function createInitialDeskCards() {
  const firstAnom = INITIAL_ANOMALIES[0];
  const anomalies = [
    {
      id: `card-${firstAnom.uid}`,
      kind: 'anomaly',
      tier: firstAnom.tier,
      level: 1,
      name: firstAnom.name,
      subtitle: `${firstAnom.code} · 现实扭曲`,
      aspects: ['anomaly'],
      radius: null,
      radiusKind: 'gold',
      count: 1,
      stackable: false,
      x: 274,
      y: 232,
      decayMax: null,
      decayLeft: null,
      anomalyData: structuredClone(firstAnom),
    },
  ];

  const personnel = [
    {
      id: 'card-ag-1',
      kind: 'personnel',
      tier: 'TETH',
      name: '特工 · 林恪',
      subtitle: '高级收容员 · 巡检/镇压',
      sigil: 'personnel',
      desc: '直接拖到异常卡上松手即可执行 5s 现场巡检（稳度+1、揭黑条、赚科研奖金与谱系洞察）；也可穿戴 E.G.O 或镇压突破。',
      aspects: ['personnel', 'suppression'],
      san: 100,
      maxSan: 100,
      equippedEgo: null,
      count: 1,
      stackable: false,
      x: 696,
      y: 692,
      decayMax: null,
      decayLeft: null,
    },
    {
      id: 'card-dclass',
      kind: 'personnel',
      tier: 'ZAYIN',
      name: 'D 级消耗人员',
      subtitle: '现场探雷 · 可堆叠',
      sigil: 'personnel',
      desc: '廉价实验人员：可拖到未知异常上试探揭黑条，或应急阻挡低危突破（会牺牲）。',
      aspects: ['personnel'],
      san: 60,
      maxSan: 60,
      equippedEgo: null,
      count: 2,
      stackable: true,
      stackKey: 'dclass',
      x: 842,
      y: 692,
      decayMax: null,
      decayLeft: null,
    },
  ];

  const resources = [
    {
      id: 'card-proto-sra',
      kind: 'protocol',
      tier: 'TETH',
      name: PROTOCOLS[0].name,
      subtitle: '半径 260px · 蓝色稳态力场',
      sigil: 'sra',
      desc: PROTOCOLS[0].desc + '（自由摆放在两三只异常中间，圆规蓝环覆盖的所有异常都将抵御掉稳！）',
      aspects: ['protocol'],
      radius: 260,
      radiusKind: 'blue',
      damaged: false,
      count: 1,
      stackable: true,
      stackKey: 'proto-sra',
      protoId: 'sra',
      x: 472,
      y: 232,
      decayMax: null,
      decayLeft: null,
    },
    {
      id: 'card-proto-amn',
      kind: 'protocol',
      tier: 'TETH',
      name: PROTOCOLS[3].name,
      subtitle: '拖至怪回稳 / 拖至人满SAN',
      sigil: 'amnestics',
      desc: PROTOCOLS[3].desc + '（直接拖到异常身上紧急回稳 +1，拖到低 SAN 特工身上回满理智，或投入突破应急压制。）',
      aspects: ['protocol', 'suppression'],
      count: 1,
      stackable: true,
      stackKey: 'proto-amnestics',
      protoId: 'amnestics',
      x: 988,
      y: 692,
      decayMax: null,
      decayLeft: null,
    },
    {
      id: 'card-pouch-1',
      kind: 'pouch',
      tier: 'TETH',
      packId: 'standard',
      name: '常规收容转运袋',
      subtitle: '双击撕开 · 接管新异常',
      sigil: 'pouch',
      desc: '双击（或点击检视按钮）立即撕开，接管 1 只新异常扩充每周期的 O5 收容津贴 + 1 份收容设备。',
      aspects: ['pouch'],
      count: 1,
      stackable: true,
      stackKey: 'pouch-standard',
      x: 1134,
      y: 692,
      decayMax: null,
      decayLeft: null,
    },
  ];

  return [...anomalies, ...personnel, ...resources];
}

export function createInitialVerbs() {
  return [
    {
      id: 'verb-study',
      kind: 'study',
      name: '交叉研究',
      en: 'STUDY',
      sigil: 'study',
      x: 616,
      y: 502,
      duration: 7,
      elapsed: 0,
      status: 'idle',
      desc: '纯密教自由实验台：投入满解密（3/3）异常可提取 E.G.O 武装；投入异常、线索、污染或协议触发 16 项未公开秘密配方。',
      slots: [
        { key: 'a', label: '样本 A', req: ['anomaly', 'clue', 'fear', 'protocol'], optional: false, card: null },
        { key: 'b', label: '样本 B / 媒介', req: ['anomaly', 'personnel', 'clue', 'protocol', 'fear'], optional: true, card: null },
      ],
      outputs: [],
    },
    {
      id: 'verb-talk',
      kind: 'talk',
      name: 'O5 / GoI 外交',
      en: 'TALK · OPS',
      sigil: 'talk',
      x: 816,
      y: 502,
      duration: 6,
      elapsed: 0,
      status: 'idle',
      desc: '与 O5 总部及同行组织交涉：转交管不住的高危异常换取巨额预算 ₵ 与 MTF 增援，或用线索/人员争取专项拨款。',
      slots: [
        { key: 'envoy', label: '特使 / 异常 / 密文', req: ['personnel', 'anomaly', 'clue'], optional: false, card: null },
      ],
      outputs: [],
    },
  ];
}

export function getPackPoolClone() {
  return structuredClone(PACK_POOL);
}
