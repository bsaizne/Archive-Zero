/* Declarative SCP Meta UI Anomalies Registry (v0.4)
   - Memetic UI Corruption (unshielded memetic anomalies corrupt neighbor card text)
   - Antimemetic Fade & Cloaking (T-08-204 fades invisible if untouched for 1 cycle; countered by W-Class Mnestics)
   Add new meta-UI anomaly behaviors here without modifying the core tabletop loop! */

export const MEMETIC_CORRUPTION_PROFILES = {
  mimic: {
    id: 'mimic',
    label: '拟态模因覆写',
    titles: [
      '“经理，开门”',
      '我戴着你的工牌',
      '███门外是我███',
      '请核对我的笑脸',
    ],
    subtitles: [
      '模因覆写 · 立即隔离至 B2',
      '认知危害 · 玻璃后在拍门',
      '[数据删除] · 切勿应答',
    ],
    whispers: [
      '[信号异常] 监控室门外有人在轻声喊你的名字——请确认 B2 隔离门锁。',
      '[档案覆写] 桌面某份卡片的编号似乎变成了上一名阵亡 D 级人员的工号。',
    ],
  },
  redshoes: {
    id: 'redshoes',
    label: '猩红狂舞模因',
    titles: [
      '穿上这双红舞鞋',
      '再跳最后一曲',
      '舞步不可停止',
      '███红绸缠足███',
    ],
    subtitles: [
      '强迫诱惑 · 需法拉第屏蔽',
      '认知污染 · 节拍加速中',
      '[数据删除] · 勿直视鞋带',
    ],
    whispers: [
      '[听觉渗漏] 整层档案室的通风管里传来三拍子华尔兹鼓点。',
      '[模因警示] 有特工报告方格纸上的字迹正在跟着鞋跟一起旋转。',
    ],
  },
  stairwell: {
    id: 'stairwell',
    label: '深渊阶梯模因',
    titles: [
      '向下第 404 级',
      '底部在轻声哭泣',
      '不要回头数台阶',
      '███无尽下坠███',
    ],
    subtitles: [
      '空间模因 · 立即隔离屏蔽',
      '深渊回响 · 坐标失真',
      '[数据删除] · 向下延伸中',
    ],
    whispers: [
      '[声呐异常] 桌面正下方测得 404 级混凝土阶梯回声，源头未屏蔽。',
      '[模因覆写] 档案纸页边缘出现了潮湿的地下水泥印迹。',
    ],
  },
  default: {
    id: 'default',
    label: '模因认知侵蚀',
    titles: [
      '[认知危害]',
      '███数据删除███',
      '不要相信此行字',
    ],
    subtitles: [
      '模因污染 · 请隔离或部署屏蔽笼',
      '档案文本遭未屏蔽模因篡改',
    ],
    whispers: [
      '[模因渗漏] 检测到未屏蔽模因污染，邻近档案印刷字迹正在失真。',
    ],
  },
};

export const ANTIMEME_CONFIG = {
  fadeStartSec: 12,
  cloakAfterCycles: 1,
  mnesticPulseLockCycles: 2,
  mnesticRadius: 260,
  cloakedHumeDrainPerTick: 0.03,
  fadingMask: {
    name: 'T-08-███',
    subtitle: '我们没有第四层铁皮柜',
  },
  cloakedMask: {
    name: '[记忆盲区]',
    subtitle: '需 W级记忆强化剂显影',
  },
};

function hashString(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

export function getMemeticProfile(sourceSprite) {
  return MEMETIC_CORRUPTION_PROFILES[sourceSprite] || MEMETIC_CORRUPTION_PROFILES.default;
}

export function getMemeticCorruptedDisplay(card, sourceSprite, phaseIndex = 0) {
  const profile = getMemeticProfile(sourceSprite);
  const seed = hashString(card.id || card.name || 'card') + phaseIndex;
  return {
    name: profile.titles[seed % profile.titles.length],
    subtitle: profile.subtitles[(seed >> 1) % profile.subtitles.length],
    sourceLabel: profile.label,
  };
}

export function getMemeticWhisper(sourceSprite, index = 0) {
  const profile = getMemeticProfile(sourceSprite);
  return profile.whispers[index % profile.whispers.length];
}

export function ensureAntimemeState(card) {
  if (!card.antimemeState) {
    card.antimemeState = {
      untouchedSec: 0,
      untouchedCycles: 0,
      mnesticLockCycles: 0,
      stage: 'clear',
    };
  }
  return card.antimemeState;
}

export function touchAntimemeCard(card) {
  if (card?.kind !== 'anomaly' || card.anomalyData?.metaTrait !== 'antimeme') return;
  const st = ensureAntimemeState(card);
  st.untouchedSec = 0;
  st.untouchedCycles = 0;
  st.stage = 'clear';
}

export function computeAntimemeStage(card, isMnesticRevealed = false) {
  if (card?.kind !== 'anomaly' || card.anomalyData?.metaTrait !== 'antimeme') return 'clear';
  const st = ensureAntimemeState(card);
  if (isMnesticRevealed || (st.mnesticLockCycles || 0) > 0) {
    return 'clear';
  }
  if ((st.untouchedCycles || 0) >= ANTIMEME_CONFIG.cloakAfterCycles) {
    return 'cloaked';
  }
  if ((st.untouchedSec || 0) >= ANTIMEME_CONFIG.fadeStartSec) {
    return 'fading';
  }
  return 'clear';
}

export function registerMemeticProfile(spriteKey, profile) {
  MEMETIC_CORRUPTION_PROFILES[spriteKey] = profile;
}
