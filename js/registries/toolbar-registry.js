/* SITE-09 3-Level Bottom Toolbar Registry (Primary Category -> Subcategory -> Tool Items).
   Pure DOM-free declarative taxonomy for Prison-Architect style build/facility/staff/protocol menus. */

export const TOOLBAR_CATEGORIES = [
  {
    id: 'select',
    label: '选择',
    sigil: 'center',
    subcategories: [],
  },
  {
    id: 'build',
    label: '建造',
    sigil: 'bulkhead',
    subcategories: [
      {
        id: 'structure',
        label: '结构墙地',
        tools: [
          { id: 'wall',      label: '混凝土墙',   cost: 10, desc: '围合收容室 / 功能房 / 气闸防线' },
          { id: 'demolish',  label: '开挖/拆墙',  cost: 5,  desc: '开挖基岩或拆除墙门为地板' },
          { id: 'isolation', label: '铅壁隔离地', cost: 20, desc: '防模因铅壁地板，过半数覆盖即隔离' },
        ],
      },
      {
        id: 'doors',
        label: '门禁闸口',
        tools: [
          { id: 'door_std',    label: '普通安保门', cost: 25, desc: '普通滑轨门 · 90 HP' },
          { id: 'door_blast',  label: '重型防爆门', cost: 60, desc: '重型防爆门 · 260 HP · 响应封锁' },
          { id: 'door_remote', label: '远程电控闸', cost: 90, desc: '远程电控闸 · 380 HP · 耗电 15，断电失锁' },
        ],
      },
      {
        id: 'zones',
        label: '房间划区',
        tools: [
          { id: 'zone_cell',     label: '收容室', cost: 0, dot: '#8a694c', desc: '划定带门封闭房间为收容室（4–30 格）' },
          { id: 'zone_power',    label: '发电室', cost: 0, dot: '#b37a24', desc: '发电室 · 布置发电机与电容' },
          { id: 'zone_security', label: '安保室', cost: 0, dot: '#2f6599', desc: '安保室 · 坐岗开启全站自动出警' },
          { id: 'zone_research', label: '研究室', cost: 0, dot: '#6648a3', desc: '研究室 · 坐岗产出领域洞察' },
          { id: 'zone_medical',  label: '休养室', cost: 0, dot: '#2d7d60', desc: '休养室 · 病床 SAN 恢复 +30%' },
          { id: 'zone_armory',   label: '军械室', cost: 0, dot: '#8f392e', desc: '军械室 · 自动配发库存 E.G.O' },
        ],
      },
    ],
  },
  {
    id: 'objects',
    label: '设施',
    sigil: 'energy',
    subcategories: [
      {
        id: 'power',
        label: '电力管网',
        autoUtilities: true,
        tools: [
          { id: 'cable',         label: '供电电缆',     cost: 5,   desc: '电缆 · 输送电力至设备' },
          { id: 'obj_generator', label: '站点主发电机', cost: 120, desc: '主发电机 · +100 供电容量' },
          { id: 'obj_capacitor', label: '电网电容 +45', cost: 55,  desc: '电容 · +45 供电容量' },
        ],
      },
      {
        id: 'security',
        label: '收容与安保',
        tools: [
          { id: 'obj_sra',      label: '斯克兰顿锚',   cost: 75, reqTech: 'R1', desc: 'R=5.8 休谟稳态力场 · 耗电 25' },
          { id: 'obj_faraday',  label: '法拉第屏蔽笼', cost: 70, reqTech: 'M1', desc: 'R=5.2 模因屏蔽场 · 耗电 25' },
          { id: 'obj_camera',    label: 'CCTV 摄像头',  cost: 45, autoSurveillance: true, desc: 'CCTV · 耗电 10 · 覆盖区镇压增伤' },
          { id: 'obj_security',  label: '安保监控台',   cost: 90, reqTech: 'C1', autoSurveillance: true, desc: '监控台 · 耗电 20 · +30% 镇压，坐岗自动出警' },
          { id: 'obj_damper',    label: '声学阻尼器',   cost: 55, desc: 'R=3.8 认知阻尼 · 耗电 15 · 减巡检 SAN' },
          { id: 'obj_cryo_vent', label: '低温抑焰喷淋', cost: 65, desc: 'R=3.8 低温阻燃 · 耗电 15 · 中和余烬/圣光' },
        ],
      },
      {
        id: 'station',
        label: '站点设备',
        tools: [
          { id: 'obj_bed',           label: '心理休养床',   cost: 80, desc: '休养床 · 自动回 SAN（休养室 +30%）' },
          { id: 'obj_research_desk', label: '研究分析终端', cost: 85, desc: '研究终端 · 耗电 20 · 坐岗产出洞察' },
          { id: 'obj_armory_rack',   label: '军械装备架',   cost: 75, desc: '军械架 · 自动配发 E.G.O' },
        ],
      },
    ],
  },
  {
    id: 'staff',
    label: '编制',
    sigil: 'personnel',
    subcategories: [
      {
        id: 'recruit',
        label: '人员征召',
        tools: [
          { id: 'hire_engineer', label: '站点工程师 ×1', cost: 70,  action: 'hire', desc: '工程师 · 自动执行施工队列' },
          { id: 'hire_dclass',   label: 'D 级人员 ×1',   cost: 25,  action: 'hire', desc: 'D 级 · 高风险巡检/牵制；外出须押解' },
          { id: 'hire_agent',    label: '站点特工 ×1',   cost: 95,  reqTech: 'C1', action: 'hire', desc: '特工 · 巡检 / 坐岗 / 穿戴 E.G.O' },
          { id: 'hire_mtf',      label: 'MTF 九尾狐',    cost: 165, reqTech: 'C3', action: 'hire', desc: 'MTF · 全站响应暴动与突袭' },
        ],
      },
      {
        id: 'orders',
        label: '执勤调度',
        tools: [
          { id: 'patrol',            label: '巡逻路线',      cost: 0, desc: '巡逻 · 2–8 路径点闭环' },
          { id: 'toggle_deployment', label: '区域部署 [D]', cost: 0, action: 'deployment', desc: '部署视图 [D] · 左键 +1 / 右键 -1' },
        ],
      },
    ],
  },
  {
    id: 'protocols',
    label: '协议',
    sigil: 'protocol',
    subcategories: [
      {
        id: 'tactics',
        label: '战术消耗',
        tools: [
          { id: 'use_amnestics', label: 'A级记忆删除剂', cost: 55, reqTech: 'M2', isInv: 'amnestics', desc: '记忆删除剂 · 回稳/满 SAN/压制突破' },
          { id: 'use_mnestics',  label: 'W级显影脉冲',   cost: 65, reqTech: 'M2', isInv: 'mnestics',  desc: '点地图任意处发射全站显影声呐波，照出隐身逆模因并抗遗忘' },
          { id: 'use_ego',       label: '穿戴 E.G.O',    cost: 0,  reqTech: 'C2', isInv: 'egos',      desc: '点击地图上的站点特工为其穿戴已提取的 E.G.O 武装' },
        ],
      },
    ],
  },
];

export function getCategoryDef(catId) {
  return TOOLBAR_CATEGORIES.find((cat) => cat.id === catId) || null;
}

export function getSubcategoryDef(catId, subId = null) {
  const cat = getCategoryDef(catId);
  if (!cat || !cat.subcategories.length) return null;
  if (subId) {
    const matched = cat.subcategories.find((sub) => sub.id === subId);
    if (matched) return matched;
  }
  return cat.subcategories[0];
}

export function getToolsForSubcategory(catId, subId = null) {
  return getSubcategoryDef(catId, subId)?.tools || [];
}

export function getAllToolbarTools() {
  const tools = [];
  TOOLBAR_CATEGORIES.forEach((cat) => {
    cat.subcategories.forEach((sub) => {
      sub.tools.forEach((tool) => {
        tools.push({ catId: cat.id, subId: sub.id, ...tool });
      });
    });
  });
  return tools;
}

export function findToolLocation(toolId) {
  for (const cat of TOOLBAR_CATEGORIES) {
    for (const sub of cat.subcategories) {
      const tool = sub.tools.find((item) => item.id === toolId);
      if (tool) return { catId: cat.id, subId: sub.id, tool };
    }
  }
  return null;
}

export function createInitialSubcategoryState() {
  const map = {};
  TOOLBAR_CATEGORIES.forEach((cat) => {
    if (cat.subcategories.length > 0) map[cat.id] = cat.subcategories[0].id;
  });
  return map;
}
