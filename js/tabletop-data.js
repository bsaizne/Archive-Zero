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
      desc: '经验丰富的站点收容特工，擅长对异常体执行【洞察】与突破镇压。',
      aspects: ['personnel', 'suppression'],
      count: 1,
      stackable: false,
      x: 222,
      y: 684,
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
      desc: '廉价消耗型实验人员。拖入【作业】可无惧风险试探未知异常并揭开黑条；也可投入黄铜四档转化炉试验。',
      aspects: ['personnel'],
      count: 2,
      stackable: true,
      stackKey: 'dclass',
      x: 382,
      y: 684,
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
      subtitle: '半径 260px · 休谟稳定场',
      sigil: 'sra',
      desc: PROTOCOLS[0].desc + '（放在异常体附近 260px 内会自动拉出蓝色庇护连线，并可助作业恢复稳定度。）',
      aspects: ['protocol'],
      radius: 260,
      radiusKind: 'blue',
      count: 1,
      stackable: true,
      stackKey: 'proto-sra',
      protoId: 'sra',
      x: 542,
      y: 684,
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
      desc: PROTOCOLS[3].desc + '（也可直接拖入突破危机中应急压制。）',
      aspects: ['protocol', 'suppression'],
      count: 1,
      stackable: true,
      stackKey: 'proto-amnestics',
      protoId: 'amnestics',
      x: 702,
      y: 684,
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
      desc: '核心站点能源：用于支付顶栏周期递增征收，或拖入顶部实体卡包架购买补给袋与异常收容袋。',
      aspects: ['energy'],
      count: 2,
      stackable: true,
      stackKey: 'energy',
      x: 862,
      y: 684,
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
      desc: '双击（或点击检视）即可亲手撕开，获得 1 只新异常与 1 份定制收容协议。',
      aspects: ['pouch'],
      count: 1,
      stackable: true,
      stackKey: 'pouch-standard',
      x: 1022,
      y: 684,
      decayMax: null,
      decayLeft: null,
    },
  ];

  return [...anomalies, ...personnel, ...resources];
}

export function createInitialVerbs() {
  return [
    {
      id: 'verb-work',
      kind: 'work',
      name: '收容作业',
      en: 'WORK',
      sigil: 'work',
      x: 468,
      y: 502,
      duration: 7,
      elapsed: 0,
      status: 'idle',
      desc: '拖入【异常体】与【人员】，可选附加【协议 / E.G.O】。产出能源并揭开黑条；搭配稳定锚或记忆删除剂可恢复稳定度。',
      slots: [
        { key: 'target', label: '收容对象', req: ['anomaly', 'fear'], optional: false, card: null },
        { key: 'worker', label: '派驻人员 / 药剂', req: ['personnel', 'protocol'], optional: false, card: null },
        { key: 'tool', label: '协议 / E.G.O', req: ['protocol', 'ego'], optional: true, card: null },
      ],
      outputs: [],
    },
    {
      id: 'verb-study',
      kind: 'study',
      name: '交叉研究',
      en: 'STUDY',
      sigil: 'study',
      x: 692,
      y: 502,
      duration: 8,
      elapsed: 0,
      status: 'idle',
      desc: '纯密教自由实验台：任意投入异常、线索、污染、协议或人员——不同相性组合将触发未公开的交叉实验、914 精炼与 E.G.O 提取。',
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
      x: 916,
      y: 502,
      duration: 6,
      elapsed: 0,
      status: 'idle',
      desc: '与外部同行组织暗中交易：投入人员、能源、线索，或甩卖管不住的高危异常换取重金与 MTF 支援。',
      slots: [
        { key: 'envoy', label: '特使 / 筹码 / 异常', req: ['personnel', 'energy', 'anomaly', 'clue'], optional: false, card: null },
      ],
      outputs: [],
    },
  ];
}

export function getPackPoolClone() {
  return structuredClone(PACK_POOL);
}
