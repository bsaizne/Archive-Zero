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
      subtitle: `${firstAnom.code} · ${firstAnom.scpClass}`,
      aspects: ['anomaly'],
      radius: null,
      radiusKind: 'gold',
      count: 1,
      stackable: false,
      x: 248,
      y: 234,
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
      subtitle: '高级收容员 · 洞察/镇压',
      sigil: 'personnel',
      desc: '经验丰富的站点收容特工。拖入收容室即可自动循环作业产电产钱；理智偏低时送入心理休养室轮休。',
      aspects: ['personnel', 'suppression'],
      san: 100,
      maxSan: 100,
      count: 1,
      stackable: false,
      x: 560,
      y: 694,
      decayMax: null,
      decayLeft: null,
    },
    {
      id: 'card-dclass',
      kind: 'personnel',
      tier: 'ZAYIN',
      name: 'D 级消耗人员',
      subtitle: '高危探雷 · 可堆叠',
      sigil: 'personnel',
      desc: '廉价消耗型实验人员。可驻守收容室自动产电或无惧风险试探高危怪，理智较低但招募成本极低。',
      aspects: ['personnel'],
      san: 60,
      maxSan: 60,
      count: 2,
      stackable: true,
      stackKey: 'dclass',
      x: 704,
      y: 694,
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
      subtitle: '可装入收容室 · 减压稳态',
      sigil: 'sra',
      desc: PROTOCOLS[0].desc + '（可拖入收容室改装槽大幅减缓掉稳与理智损耗，或在桌面 260px 内提供庇护。）',
      aspects: ['protocol'],
      radius: 260,
      radiusKind: 'blue',
      count: 1,
      stackable: true,
      stackKey: 'proto-sra',
      protoId: 'sra',
      x: 848,
      y: 694,
      decayMax: null,
      decayLeft: null,
    },
    {
      id: 'card-proto-amn',
      kind: 'protocol',
      tier: 'TETH',
      name: PROTOCOLS[3].name,
      subtitle: 'SCP 记忆清洗 / 应急镇压',
      sigil: 'amnestics',
      desc: PROTOCOLS[3].desc + '（可直接拖入突破危机中应急压制，或投入研究台尝试隐藏配方。）',
      aspects: ['protocol', 'suppression'],
      count: 1,
      stackable: true,
      stackKey: 'proto-amnestics',
      protoId: 'amnestics',
      x: 992,
      y: 694,
      decayMax: null,
      decayLeft: null,
    },
    {
      id: 'card-energy-1',
      kind: 'energy',
      tier: 'WAW',
      name: 'PE-能源箱',
      subtitle: '站点核心能源 · 购包/征收',
      sigil: 'energy',
      energyValue: 1,
      desc: '核心站点能源：用于支付顶栏周期征收，或在顶部实体卡包架进货抽新异常与武装补给袋。',
      aspects: ['energy'],
      count: 2,
      stackable: true,
      stackKey: 'energy',
      x: 1136,
      y: 694,
      decayMax: null,
      decayLeft: null,
    },
    {
      id: 'card-pouch-1',
      kind: 'pouch',
      tier: 'TETH',
      packId: 'standard',
      name: '标准收容档案袋',
      subtitle: '双击立即撕开 · 扩充收容',
      sigil: 'pouch',
      desc: '双击（或点击检视按钮）即可亲手撕开，获得 1 只新怪物关入空闲收容室 + 1 份收容协议。',
      aspects: ['pouch'],
      count: 1,
      stackable: true,
      stackKey: 'pouch-standard',
      x: 560,
      y: 502,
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
      x: 716,
      y: 502,
      duration: 8,
      elapsed: 0,
      status: 'idle',
      desc: '纯密教自由实验台：将收容室移出的怪物、线索、污染、协议或人员投入——不同相性组合将触发 16 项未公开交叉实验、914 精炼与 E.G.O 提取。',
      slots: [
        { key: 'a', label: '样本 A', req: ['anomaly', 'clue', 'fear', 'protocol', 'energy'], optional: false, card: null },
        { key: 'b', label: '样本 B / 媒介', req: ['anomaly', 'personnel', 'clue', 'protocol', 'energy', 'fear'], optional: true, card: null },
      ],
      outputs: [],
    },
    {
      id: 'verb-talk',
      kind: 'talk',
      name: '组织交涉',
      en: 'TALK · GoI',
      sigil: 'talk',
      x: 896,
      y: 502,
      duration: 6,
      elapsed: 0,
      status: 'idle',
      desc: '与总部及同行组织交易：出售多余能源换取高额运营经费 ₵、甩卖管不住的高危怪物，或用线索/人员换取奇点与支援。',
      slots: [
        { key: 'envoy', label: '特使 / 能源 / 异常', req: ['personnel', 'energy', 'anomaly', 'clue'], optional: false, card: null },
      ],
      outputs: [],
    },
  ];
}

export function getPackPoolClone() {
  return structuredClone(PACK_POOL);
}
