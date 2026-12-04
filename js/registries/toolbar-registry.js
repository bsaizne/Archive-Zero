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
          { id: 'wall',      label: '混凝土墙',   cost: 10, desc: '建造厚墙围合新收容室、功能房或气闸防线（支持拖拽连画）' },
          { id: 'demolish',  label: '开挖/拆墙',  cost: 5,  desc: '开挖南部基岩或拆除墙体/门禁铺为混凝土地板（支持拖拽）' },
          { id: 'isolation', label: '铅壁隔离地', cost: 20, desc: '铺设防模因双层铅壁隔离地板，半数以上覆盖即转为隔离室' },
        ],
      },
      {
        id: 'doors',
        label: '门禁闸口',
        tools: [
          { id: 'door_std',    label: '普通安保门', cost: 25, desc: '安装普通滑轨门（90 HP，自动识别水平/垂直朝向）' },
          { id: 'door_blast',  label: '重型防爆门', cost: 60, desc: '安装重型防爆门（260 HP，响应全站紧急封锁 LOCKDOWN）' },
          { id: 'door_remote', label: '远程电控闸', cost: 90, desc: '通电防爆闸（380 HP，耗电 15，断电或过载跳闸会失锁）' },
        ],
      },
      {
        id: 'zones',
        label: '房间划区',
        tools: [
          { id: 'zone_cell',     label: '收容室', cost: 0, dot: '#8a694c', desc: '点击任意带门封闭房间划定为新异常收容室（4–30 格）' },
          { id: 'zone_power',    label: '发电室', cost: 0, dot: '#b37a24', desc: '划定发电室以集中布置站点主发电机与电网电容扩容模块' },
          { id: 'zone_security', label: '安保室', cost: 0, dot: '#2f6599', desc: '划定安保值班室，部署特工坐岗监控台后开启全站自动出警' },
          { id: 'zone_research', label: '研究室', cost: 0, dot: '#6648a3', desc: '划定研究分析室，部署特工坐岗通电研究终端持续产出领域洞察' },
          { id: 'zone_medical',  label: '休养室', cost: 0, dot: '#2d7d60', desc: '划定心理休养室，室内病床 SAN 恢复速度额外提升 +30%' },
          { id: 'zone_armory',   label: '军械室', cost: 0, dot: '#8f392e', desc: '划定军械整备室，自动为驻守与空闲外勤配发库存 E.G.O 武装' },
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
          { id: 'cable',         label: '供电电缆',     cost: 5,   desc: '铺设电缆将发电机电力送往防爆闸、电容与各功能设施（支持拖拽）' },
          { id: 'obj_generator', label: '站点主发电机', cost: 120, desc: '提供 +100 供电容量，独立铺设可拆分电网防单点过载' },
          { id: 'obj_capacitor', label: '电网电容 +45', cost: 55,  desc: '接入电缆网扩容 +45 供电容量，消除高负载过载跳闸' },
        ],
      },
      {
        id: 'security',
        label: '收容与安保',
        tools: [
          { id: 'obj_sra',      label: '斯克兰顿锚',   cost: 75, reqTech: 'R1', desc: 'R=5.8 格休谟稳态力场（耗电 25，显著压低收容压迫）' },
          { id: 'obj_faraday',  label: '法拉第屏蔽笼', cost: 70, reqTech: 'M1', desc: 'R=5.2 格模因屏蔽场（耗电 25，阻断模因脉冲扩散）' },
          { id: 'obj_camera',    label: 'CCTV 摄像头',  cost: 45, autoSurveillance: true, desc: '通电监控覆盖区（耗电 10），覆盖区作战镇压伤害提升' },
          { id: 'obj_security',  label: '安保监控台',   cost: 90, reqTech: 'C1', autoSurveillance: true, desc: '通电（耗电 20）且坐岗时扩大监控范围、+30% 镇压并自动出警' },
          { id: 'obj_damper',    label: '声学阻尼器',   cost: 55, desc: 'R=3.8 格低噪认知阻尼环境（耗电 15，压制模因/声波/实体躁动并减巡检 SAN）' },
          { id: 'obj_cryo_vent', label: '低温抑焰喷淋', cost: 65, desc: 'R=3.8 格低温阻燃环境（耗电 15，中和余烬与圣光失控并压低高热压迫）' },
        ],
      },
      {
        id: 'station',
        label: '站点设备',
        tools: [
          { id: 'obj_bed',           label: '心理休养床',   cost: 80, desc: '供低 SAN 特工自动休养回理智（置于休养室内恢复 +30%）' },
          { id: 'obj_research_desk', label: '研究分析终端', cost: 85, desc: '置于研究室内通电（耗电 20），坐岗产出洞察，点击直达交叉研究' },
          { id: 'obj_armory_rack',   label: '军械装备架',   cost: 75, desc: '置于军械室内，自动为未装备 E.G.O 的特工/MTF 配发库存武装' },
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
          { id: 'hire_engineer', label: '站点工程师 ×1', cost: 70,  action: 'hire', desc: '自动领取施工队列，寻路到场完成墙门、管网与设施建造' },
          { id: 'hire_dclass',   label: 'D 级人员 ×1',   cost: 25,  action: 'hire', desc: '廉价外勤人力，可承担高风险巡检或牵制暴动目标；外出须押解（普通 2 人 / 特殊 3 人）' },
          { id: 'hire_agent',    label: '站点特工 ×1',   cost: 95,  reqTech: 'C1', action: 'hire', desc: '专业收容员，可部署翼区自动巡检、坐岗安保/研究台与穿戴 E.G.O' },
          { id: 'hire_mtf',      label: 'MTF 九尾狐',    cost: 165, reqTech: 'C3', action: 'hire', desc: '重装机动特遣队，自动全站响应越狱暴动与混沌分裂者突袭' },
        ],
      },
      {
        id: 'orders',
        label: '执勤调度',
        tools: [
          { id: 'patrol',            label: '巡逻路线',      cost: 0, desc: '点击 2–8 个可达路径点形成闭环，指派特工或 MTF 循环巡逻' },
          { id: 'toggle_deployment', label: '区域部署 [D]', cost: 0, action: 'deployment', desc: '切换部署视图 [D]：左键点击翼区/气闸/功能室 +1，右键 -1' },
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
          { id: 'use_amnestics', label: 'A级记忆删除剂', cost: 55, reqTech: 'M2', isInv: 'amnestics', desc: '点异常回稳 +1 / 点特工满 SAN / 点突破目标压制进度 +60%' },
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
