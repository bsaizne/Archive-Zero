/* Archive Zero Interactive Layout Demo — Layout 1 (Archival Desk) & Layout 3 (Blueprint Facility) */

import { INITIAL_ANOMALIES, PACK_POOL, INITIAL_AGENTS, PROTOCOLS, WEATHERS } from './data.js';
import { renderDiorama } from './diorama.js';
import { renderFoilPack } from './pack.js';
import { createFullCardElement } from './card.js';
import { sound } from './audio.js';

const WEATHER_ORDER = ['clear', 'dusk', 'rain', 'aurora', 'embers'];

const state = {
  layout: 'blueprint', // 'desk' | 'blueprint'
  day: 4,
  energy: 46,
  kpi: 120,
  hume: 0.92,
  tick: 0,
  // 6 bays total: bays 0..3 populated initially, bays 4..5 empty for newly drawn packs!
  bays: [
    structuredClone(INITIAL_ANOMALIES[0]),
    structuredClone(INITIAL_ANOMALIES[1]),
    structuredClone(INITIAL_ANOMALIES[2]),
    structuredClone(INITIAL_ANOMALIES[3]),
    null,
    null,
  ],
  packQueue: structuredClone(PACK_POOL),
  agents: structuredClone(INITIAL_AGENTS),
  armed: null, // { type: 'agent'|'protocol', id }
  inspectBayIndex: null,
  crossTest: [null, null], // bay indices
  elevatorFloor: 0,
  drawnCard: null,
  logs: [
    { time: '08:00', text: '欢迎进入 ARCHIVE ZERO 双布局原型。顶栏可随时无缝切换【方案 1 档案书桌】与【方案 3 设施蓝图】！', type: 'good' },
    { time: '08:12', text: 'B1F 控制翼稳定，#A-042 苍翠灵鹿祭司正在向邻格释放以太极光。', type: 'info' },
  ],
};

// DOM Refs
const $ = (id) => document.getElementById(id);
const layoutDeskRoot = $('layoutDeskRoot');
const layoutBlueprintRoot = $('layoutBlueprintRoot');
const eventLogEl = $('eventLog');

// Map bayIndex -> mini canvas DOM for continuous animation loop
let bayCanvases = new Map();
let corridorCanvases = [];
let activeInspectorCanvas = null;

function nowTime() {
  const m = 15 + (state.day * 7 + state.logs.length * 4) % 45;
  return `0${Math.min(9, 8 + Math.floor(state.logs.length / 8))}:${String(m).padStart(2, '0')}`;
}

function addLog(text, type = 'info') {
  state.logs.unshift({ time: nowTime(), text, type });
  if (state.logs.length > 24) state.logs.pop();
  renderLogs();
}

function renderLogs() {
  eventLogEl.innerHTML = state.logs
    .map((l) => `<div class="log-entry ${l.type}"><time>[${l.time}]</time>${l.text}</div>`)
    .join('');
}

function updateTopMetrics() {
  $('dayCount').textContent = String(state.day).padStart(2, '0');
  $('kpiText').textContent = `${state.energy}/${state.kpi}`;
  $('kpiBar').style.width = `${Math.min(100, (state.energy / state.kpi) * 100)}%`;

  // Recompute average site Hume
  const active = state.bays.filter(Boolean);
  const avgHume = active.reduce((acc, a) => acc + (a.breached ? a.hume * 0.65 : a.hume), 0) / Math.max(1, active.length);
  state.hume = Math.max(0.12, Math.min(1.15, avgHume));
  $('humeText').textContent = `${state.hume.toFixed(2)} Hm`;

  const hasBreach = active.some((a) => a.breached);
  document.body.classList.toggle('breach-active', hasBreach);
  document.body.classList.toggle('hume-warp', state.hume < 0.78);

  const btnBreach = $('btnBreach');
  btnBreach.classList.toggle('active', hasBreach);
  btnBreach.textContent = hasBreach ? '✔ 镇压全部突破' : '🚨 模拟突破';

  $('packRemainingText').textContent = `余 ${state.packQueue.length} 袋`;
}

function renderArmedBanner() {
  const banner = $('armedBanner');
  if (!state.armed) {
    banner.classList.remove('visible');
    return;
  }
  banner.classList.add('visible');
  if (state.armed.type === 'agent') {
    const ag = state.agents.find((a) => a.id === state.armed.id);
    $('armedText').textContent = `已选定人员【${ag.name}】— 请点击任意异常收容卡派驻作业或镇压突破`;
  } else {
    const pr = PROTOCOLS.find((p) => p.id === state.armed.id);
    $('armedText').textContent = `已选定收容协议【${pr.icon} ${pr.name}】— 请点击任意异常卡贴上协议`;
  }
}

function setArmed(armed) {
  state.armed = armed;
  renderArmedBanner();
  renderDock();
  renderActiveLayout();
}

/* =========================================================
   LAYOUT 1: WARM ARCHIVAL DESK RENDERER
   ========================================================= */
function renderDeskLayout() {
  bayCanvases.clear();
  layoutDeskRoot.innerHTML = '';

  const coords = ['A-1', 'A-2', 'A-3', 'B-1', 'B-2', 'B-3'];
  state.bays.forEach((anomaly, idx) => {
    const slot = document.createElement('div');
    slot.className = 'desk-slot' + (anomaly ? '' : ' empty-slot');

    if (!anomaly) {
      slot.innerHTML = `
        <span class="desk-cell-coord">格 ${coords[idx]}</span>
        <div style="font-size:22px; opacity:0.65;">＋</div>
        <div style="font-size:12.5px; font-weight:700;">空收容档案格</div>
        <div style="font-size:11px;">点击撕开新机密档案袋填入</div>
      `;
      slot.addEventListener('click', () => openPackModal());
      layoutDeskRoot.appendChild(slot);
      return;
    }

    const weatherObj = WEATHERS[anomaly.breached ? 'embers' : anomaly.weather] || WEATHERS.clear;
    const stabPct = (anomaly.stability / anomaly.maxStability) * 100;
    const firstRule = anomaly.rules.find((r) => r.revealed)?.text || '████████ [数据删除 · 待派员解密]';

    const protosHtml = anomaly.protocols
      .map((pid) => {
        const p = PROTOCOLS.find((x) => x.id === pid);
        return p ? `<span class="proto-badge">${p.icon} ${p.short}</span>` : '';
      })
      .join('');

    const card = document.createElement('div');
    card.className = `mini-card ${anomaly.breached ? 'is-breached' : ''} ${state.armed ? 'arm-target' : ''} ${anomaly.metaTrait === 'antimeme' && !anomaly.breached ? 'is-antimeme' : ''}`;
    card.dataset.tier = anomaly.tier;
    card.innerHTML = `
      <span class="desk-cell-coord">格 ${coords[idx]}</span>
      <div class="mini-card-inner">
        <div class="mini-monitor">
          <canvas width="84" height="44"></canvas>
          <span class="mini-monitor-tag">${anomaly.code}</span>
          <span class="mini-weather-pill">${weatherObj.icon} ${anomaly.breached ? '突破' : weatherObj.short}</span>
        </div>
        <div class="mini-head">
          <span class="mini-tier">${anomaly.tier}</span>
          <span class="mini-name">${anomaly.name}</span>
          <span class="mini-yield">+${anomaly.energyYield}</span>
        </div>
        <div class="mini-rule-line">${firstRule}</div>
        <div class="mini-bar-row">
          <span>稳定 ${anomaly.stability}/${anomaly.maxStability}</span>
          <div class="mini-stab-track"><i style="width:${stabPct}%"></i></div>
          <span>解密 ${anomaly.observation}/3</span>
        </div>
        <div class="mini-stamps">
          <div class="mini-proto-list">${protosHtml || '<span style="font-size:10px;color:var(--muted)">无收容贴纸</span>'}</div>
          ${anomaly.breached ? '<span class="breach-stamp">收容突破</span>' : ''}
        </div>
      </div>
    `;

    const canvas = card.querySelector('canvas');
    bayCanvases.set(idx, canvas);
    renderDiorama(canvas, anomaly, state.tick, getWorkingAgentForBay(idx));

    card.addEventListener('click', () => handleBayClick(idx));
    slot.appendChild(card);
    layoutDeskRoot.appendChild(slot);
  });
}

/* =========================================================
   LAYOUT 3: BLUEPRINT FACILITY CROSS-SECTION RENDERER
   ========================================================= */
function buildBlueprintBay(bayIdx, label) {
  const anomaly = state.bays[bayIdx];
  if (!anomaly) {
    const empty = document.createElement('div');
    empty.className = 'bp-bay empty-bay';
    empty.innerHTML = `
      <span style="font-family:var(--mono);font-size:10px;opacity:0.7;">${label}</span>
      <div style="font-size:20px;">＋</div>
      <div>未启封收容间</div>
      <div style="font-size:10.5px;font-weight:500;opacity:0.8;">点击撕包进驻</div>
    `;
    empty.addEventListener('click', () => openPackModal());
    return empty;
  }

  const weatherObj = WEATHERS[anomaly.breached ? 'embers' : anomaly.weather] || WEATHERS.clear;
  const stabPct = (anomaly.stability / anomaly.maxStability) * 100;
  const protosHtml = anomaly.protocols
    .map((pid) => {
      const p = PROTOCOLS.find((x) => x.id === pid);
      return p ? `<span class="proto-badge">${p.icon}</span>` : '';
    })
    .join('');

  const bay = document.createElement('div');
  bay.className = `bp-bay ${anomaly.breached ? 'is-breached' : ''} ${state.armed ? 'arm-target' : ''}`;
  bay.dataset.tier = anomaly.tier;
  bay.innerHTML = `
    <div class="bp-bay-inner">
      <div class="mini-monitor">
        <canvas width="84" height="44"></canvas>
        <span class="mini-monitor-tag">${label} · ${anomaly.code}</span>
        <span class="mini-weather-pill">${weatherObj.icon} ${anomaly.breached ? '突破' : weatherObj.short}</span>
      </div>
      <div class="mini-head">
        <span class="mini-tier">${anomaly.tier}</span>
        <span class="mini-name" style="font-size:12.5px;">${anomaly.name}</span>
        <span class="mini-yield" style="font-size:11px;">+${anomaly.energyYield}</span>
      </div>
      <div class="mini-bar-row" style="font-size:10px;">
        <span>稳定 ${anomaly.stability}/${anomaly.maxStability}</span>
        <div class="mini-stab-track"><i style="width:${stabPct}%"></i></div>
      </div>
      <div class="mini-stamps">
        <div class="mini-proto-list">
          ${protosHtml || '<span style="font-size:9.5px;color:var(--muted)">解密 ' + anomaly.observation + '/3</span>'}
        </div>
        ${anomaly.breached ? '<span class="breach-stamp">突破!</span>' : '<span style="font-size:9.5px;color:var(--blueprint-blue);font-weight:700;">查看1:2档案 ↗</span>'}
      </div>
    </div>
  `;

  const canvas = bay.querySelector('canvas');
  bayCanvases.set(bayIdx, canvas);
  renderDiorama(canvas, anomaly, state.tick, getWorkingAgentForBay(bayIdx));
  bay.addEventListener('click', () => handleBayClick(bayIdx));
  return bay;
}

function renderBlueprintLayout() {
  bayCanvases.clear();
  corridorCanvases = [];
  layoutBlueprintRoot.innerHTML = '';

  const ruler = document.createElement('div');
  ruler.className = 'blueprint-ruler';
  ruler.innerHTML = '<span>ELEV -12M · B1F</span><span>ELEV -28M · B2F</span><span>ELEV -44M · B3F</span>';
  layoutBlueprintRoot.appendChild(ruler);

  const shaft = document.createElement('div');
  shaft.className = 'elevator-shaft';
  const cabTop = state.elevatorFloor === 0 ? 48 : state.elevatorFloor === 1 ? 245 : 420;
  shaft.innerHTML = `<div class="elevator-cab" id="elevatorCab" style="top:${cabTop}px;">E-01</div>`;
  layoutBlueprintRoot.appendChild(shaft);

  const floors = [
    { idx: 0, code: 'B1F · -12m', name: '地下一层 · 控制与观测翼 (CONTROL WING)', left: 0, right: 1, leftLabel: 'B1-L', rightLabel: 'B1-R' },
    { idx: 1, code: 'B2F · -28m', name: '地下二层 · 高危隔离翼 (CONTAINMENT WING)', left: 2, right: 3, leftLabel: 'B2-L', rightLabel: 'B2-R' },
    { idx: 2, code: 'B3F · -44m', name: '地下三层 · 扩建收容翼 (EXPANSION WING)', left: 4, right: 5, leftLabel: 'B3-L', rightLabel: 'B3-R' },
  ];

  floors.forEach((fl) => {
    // Show Floor 3 only if at least one slot on floor 3 is filled OR user wants to expand
    const hasFloor3 = state.bays[4] || state.bays[5];
    if (fl.idx === 2 && !hasFloor3) {
      // Compact expansion teaser bar so two main floors stay spacious on 1280x800
      const teaser = document.createElement('div');
      teaser.style.cssText = 'position:relative;z-index:2;margin-top:8px;padding:7px 12px;border:1.5px dashed rgba(47,90,140,0.34);border-radius:8px;display:flex;align-items:center;justify-content:space-between;font-size:11.5px;color:var(--blueprint-blue);background:rgba(47,90,140,0.04);cursor:pointer;';
      teaser.innerHTML = `<span><strong>B3F · -44m</strong> 扩建收容翼（2 个预留收容室）— 撕开新收容袋将自动向下扩建楼层</span><span style="font-weight:800;">📦 立即撕包扩建 ↗</span>`;
      teaser.addEventListener('click', () => openPackModal());
      layoutBlueprintRoot.appendChild(teaser);
      return;
    }

    const floorEl = document.createElement('div');
    floorEl.className = 'bp-floor';

    const leftAnom = state.bays[fl.left];
    const rightAnom = state.bays[fl.right];
    const floorBreached = Boolean((leftAnom && leftAnom.breached) || (rightAnom && rightAnom.breached));

    floorEl.innerHTML = `
      <div class="bp-floor-bar">
        <div>${fl.code} <span class="wing-sub">${fl.name}</span></div>
        <div style="color:${floorBreached ? 'var(--stamp-red)' : 'var(--blueprint-blue)'};">
          ${floorBreached ? '▲ 走廊二级收容突破警报' : '● 走廊气压与休谟正常'}
        </div>
      </div>
    `;

    const grid = document.createElement('div');
    grid.className = 'bp-floor-grid';

    grid.appendChild(buildBlueprintBay(fl.left, fl.leftLabel));

    const corrWrap = document.createElement('div');
    corrWrap.className = 'bp-corridor-wrap';
    corrWrap.innerHTML = `
      <div class="bp-corridor-frame ${floorBreached ? 'alarm-corridor' : ''}">
        <canvas class="bp-corridor-canvas" width="220" height="84"></canvas>
        <span class="corridor-label">${fl.idx === 0 ? '中央休息大厅 // HALL-01' : fl.idx === 1 ? '中枢隔离通道 // HALL-02' : '深层通道 // HALL-03'}</span>
        ${floorBreached ? '<span class="corridor-alarm-badge">🚨 异常体侵入走廊</span>' : ''}
      </div>
    `;
    const corrCanvas = corrWrap.querySelector('canvas');
    corridorCanvases.push({ canvas: corrCanvas, floorIdx: fl.idx, leftBay: fl.left, rightBay: fl.right });
    grid.appendChild(corrWrap);

    grid.appendChild(buildBlueprintBay(fl.right, fl.rightLabel));
    floorEl.appendChild(grid);
    layoutBlueprintRoot.appendChild(floorEl);
  });

  renderCorridors();
}

/* Live Pixel Corridor Animation for Layout 3 (Walking Agents + Escaped Breaching Anomaly!) */
function renderCorridors() {
  corridorCanvases.forEach(({ canvas, floorIdx, leftBay, rightBay }) => {
    const ctx = canvas.getContext('2d');
    const W = canvas.width;
    const H = canvas.height;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, W, H);

    // Architectural drafting floor & doorway lines
    ctx.fillStyle = 'rgba(47, 90, 140, 0.14)';
    ctx.fillRect(0, H - 18, W, 2);
    ctx.fillStyle = 'rgba(47, 90, 140, 0.06)';
    ctx.fillRect(0, H - 16, W, 16);

    // Left & Right airlock doors connecting to containment bays
    [0, W - 8].forEach((dx) => {
      ctx.fillStyle = '#334c6b';
      ctx.fillRect(dx, H - 46, 8, 28);
      ctx.fillStyle = '#8db4db';
      ctx.fillRect(dx + 2, H - 42, 4, 8);
    });

    // Center elevator doors
    const ex = Math.floor(W / 2 - 12);
    ctx.fillStyle = 'rgba(34, 27, 37, 0.14)';
    ctx.fillRect(ex, H - 46, 24, 28);
    ctx.strokeStyle = 'rgba(47, 90, 140, 0.45)';
    ctx.lineWidth = 1;
    ctx.strokeRect(ex + 0.5, H - 45.5, 23, 27);
    ctx.beginPath();
    ctx.moveTo(W / 2, H - 46);
    ctx.lineTo(W / 2, H - 18);
    ctx.stroke();

    // Small pixel terminal desk in lounge
    ctx.fillStyle = '#5c4d42';
    ctx.fillRect(36, H - 28, 16, 10);
    ctx.fillStyle = '#58d5e8';
    ctx.fillRect(39, H - 32, 8, 5);

    // Draw breaching pixel anomaly roaming the corridor!
    [leftBay, rightBay].forEach((bIdx, side) => {
      const anom = state.bays[bIdx];
      if (!anom || !anom.breached) return;
      const roamX = Math.floor(W * 0.5 + Math.sin(state.tick * 0.08 + side * 2) * (W * 0.28));
      const ry = H - 36 + Math.round(Math.sin(state.tick * 0.35) * 2);

      // Red warning aura under anomaly
      ctx.fillStyle = (Math.floor(state.tick / 4) % 2 === 0) ? 'rgba(220,38,38,0.45)' : 'rgba(220,38,38,0.2)';
      ctx.fillRect(roamX - 10, H - 21, 20, 4);

      // Escaped entity sprite
      ctx.fillStyle = '#24121b';
      ctx.fillRect(roamX - 6, ry, 12, 14);
      ctx.fillStyle = '#ff3b4e';
      ctx.fillRect(roamX - 4, ry + 3, 3, 2);
      ctx.fillRect(roamX + 1, ry + 3, 3, 2);
      ctx.fillStyle = '#ffd666';
      ctx.fillRect(roamX - 2, ry - 5, 4, 3); // alert icon
    });

    // Draw Agents on this floor walking / working / intercepting
    state.agents.forEach((ag, i) => {
      if (ag.floor !== floorIdx) return;
      const speed = ag.state === 'suppressing' ? 0.14 : 0.05;
      const basePos = ag.targetBay !== null
        ? (ag.targetBay % 2 === 0 ? 18 : W - 26)
        : Math.floor(26 + ((ag.x * 1.6 + Math.sin(state.tick * speed + i * 2.1) * 34) % (W - 56)));
      const ax = Math.max(12, Math.min(W - 18, basePos));
      const stepBob = Math.floor(state.tick / 4 + i) % 2;
      const ay = H - 32 + stepBob;

      // Shadow
      ctx.fillStyle = 'rgba(34, 27, 37, 0.25)';
      ctx.fillRect(ax - 1, H - 19, 8, 2);
      // Head
      ctx.fillStyle = '#f2d9c2';
      ctx.fillRect(ax + 1, ay, 5, 5);
      ctx.fillStyle = '#221b25';
      ctx.fillRect(ax + 1, ay, 5, 2);
      // Body
      ctx.fillStyle = ag.color;
      ctx.fillRect(ax, ay + 5, 7, 7);
      // Tiny legs
      ctx.fillStyle = '#221b25';
      ctx.fillRect(ax + 1, ay + 12, 2, 2);
      ctx.fillRect(ax + 4, ay + 12, 2, 2);

      // Tiny weapon / clipboard icon
      if (ag.kind === 'mtf' || ag.state === 'suppressing') {
        ctx.fillStyle = '#221b25';
        ctx.fillRect(ax + 6, ay + 6, 5, 2);
        ctx.fillStyle = '#53f3ff';
        ctx.fillRect(ax + 10, ay + 6, 2, 1);
      }
    });
  });
}

function getWorkingAgentForBay(bayIdx) {
  return state.agents.find((a) => a.targetBay === bayIdx) || null;
}

function renderActiveLayout() {
  const isDesk = state.layout === 'desk';
  $('btnLayout1').classList.toggle('active', isDesk);
  $('btnLayout3').classList.toggle('active', !isDesk);

  layoutDeskRoot.style.display = isDesk ? 'grid' : 'none';
  layoutBlueprintRoot.style.display = isDesk ? 'none' : 'flex';

  if (isDesk) {
    $('stageTitle').textContent = '方案 1 · 暖白方格纸档案书桌';
    $('stageTag').textContent = 'ARCHIVAL DESK · 3×2 GRID';
    $('stageHint').textContent = '卡片即桌面主体，直观对比稀有度与邻格天气；点击任意卡抽出完整 1:2 3D 档案';
    renderDeskLayout();
  } else {
    $('stageTitle').textContent = '方案 3 · 地下收容设施工程蓝图';
    $('stageTag').textContent = 'SITE-09 BLUEPRINT CROSS-SECTION';
    $('stageHint').textContent = '在方格纸蓝图上管理多层收容翼，特工与突破异常体会在走廊/电梯间实时活动';
    renderBlueprintLayout();
  }
}

/* =========================================================
   DOCK, CROSS-TEST & INTERACTIONS
   ========================================================= */
function renderDock() {
  const agentDock = $('agentDock');
  agentDock.innerHTML = state.agents
    .map((ag) => {
      const armed = state.armed && state.armed.type === 'agent' && state.armed.id === ag.id;
      const pct = Math.round((ag.san / ag.maxSan) * 100);
      return `
        <div class="agent-chip ${armed ? 'armed' : ''}" data-agent="${ag.id}">
          <div class="agent-top">
            <span class="agent-dot" style="background:${ag.color}"></span>
            <span class="agent-name">${ag.name}</span>
          </div>
          <div class="agent-sub">${ag.role} · ${ag.specialty}</div>
          <div class="agent-san-bar"><i style="width:${pct}%"></i></div>
        </div>
      `;
    })
    .join('');

  agentDock.querySelectorAll('.agent-chip').forEach((el) => {
    el.addEventListener('click', () => {
      sound.playClick();
      const id = el.dataset.agent;
      if (state.armed?.type === 'agent' && state.armed.id === id) {
        setArmed(null);
      } else {
        setArmed({ type: 'agent', id });
      }
    });
  });

  const protoDock = $('protocolDock');
  protoDock.innerHTML = PROTOCOLS.map((p) => {
    const armed = state.armed && state.armed.type === 'protocol' && state.armed.id === p.id;
    return `
      <div class="proto-chip ${armed ? 'armed' : ''}" data-proto="${p.id}">
        <strong>${p.icon} ${p.short}</strong>
        <span>${p.desc.slice(0, 18)}…</span>
      </div>
    `;
  }).join('');

  protoDock.querySelectorAll('.proto-chip').forEach((el) => {
    el.addEventListener('click', () => {
      sound.playClick();
      const id = el.dataset.proto;
      if (state.armed?.type === 'protocol' && state.armed.id === id) {
        setArmed(null);
      } else {
        setArmed({ type: 'protocol', id });
      }
    });
  });
}

function renderCrossTestSlots() {
  [0, 1].forEach((slotIdx) => {
    const el = $(`ctSlot${slotIdx}`);
    const bayIdx = state.crossTest[slotIdx];
    const anom = bayIdx !== null ? state.bays[bayIdx] : null;
    if (anom) {
      el.classList.add('filled');
      el.innerHTML = `<span>${anom.code}</span><small style="color:var(--bronze)">${anom.name}</small>`;
    } else {
      el.classList.remove('filled');
      el.innerHTML = `槽位 ${slotIdx === 0 ? 'A' : 'B'}<br /><small>点击自动装入</small>`;
    }
  });
}

function handleBayClick(bayIdx) {
  const anom = state.bays[bayIdx];
  if (!anom) return;

  // If an agent or protocol is armed, apply it directly!
  if (state.armed) {
    if (state.armed.type === 'agent') {
      dispatchAgentToBay(state.armed.id, bayIdx);
    } else if (state.armed.type === 'protocol') {
      applyProtocolToBay(state.armed.id, bayIdx);
    }
    setArmed(null);
    return;
  }

  // Otherwise open Full 1:2 3D Archival Card Inspector
  sound.playClick();
  openInspector(bayIdx);
}

function dispatchAgentToBay(agentId, bayIdx) {
  const ag = state.agents.find((a) => a.id === agentId);
  const anom = state.bays[bayIdx];
  if (!ag || !anom) return;

  // Move agent to that floor (and move elevator!)
  const targetFloor = Math.floor(bayIdx / 2);
  ag.floor = targetFloor;
  ag.targetBay = bayIdx;
  state.elevatorFloor = targetFloor;

  if (anom.breached) {
    // Suppress containment breach!
    anom.breached = false;
    anom.stability = Math.max(2, Math.ceil(anom.maxStability * 0.7));
    ag.state = 'suppressing';
    ag.san = Math.max(15, ag.san - (ag.kind === 'mtf' ? 6 : 16));
    sound.playStamp();
    addLog(`【镇压成功】${ag.name} 深入通道强行镇压了 ${anom.code} ${anom.name}，收容室重新闭锁！`, 'good');
  } else {
    // Perform observation work & unlock black bars!
    ag.state = 'working';
    const yieldGain = anom.energyYield;
    state.energy += yieldGain;
    const nextHidden = anom.rules.find((r) => !r.revealed);
    if (nextHidden) {
      nextHidden.revealed = true;
      anom.observation = Math.min(3, anom.observation + 1);
      sound.playUnlock();
      addLog(`【档案解密】${ag.name} 完成 ${anom.code} 作业，产出 +${yieldGain} 能源，成功揭开 1 条 [数据删除] 禁忌！`, 'good');
    } else {
      sound.playStamp();
      addLog(`【常规作业】${ag.name} 对 ${anom.code} ${anom.name} 完成维护，稳定产出 +${yieldGain} 能源。`, 'info');
    }
    ag.san = Math.max(10, ag.san - (ag.kind === 'dclass' ? 14 : 6));
  }

  updateTopMetrics();
  renderDock();
  renderActiveLayout();
}

function applyProtocolToBay(protoId, bayIdx) {
  const anom = state.bays[bayIdx];
  const proto = PROTOCOLS.find((p) => p.id === protoId);
  if (!anom || !proto) return;

  sound.playStamp();
  if (protoId === 'amnestics') {
    anom.stability = Math.min(anom.maxStability, anom.stability + 1);
    if (anom.breached) anom.breached = false;
    state.agents.forEach((a) => (a.san = Math.min(a.maxSan, a.san + 15)));
    addLog(`【A级记忆删除】已对 ${anom.code} 实施记忆重置，稳定度恢复且全体人员理智 +15。`, 'good');
  } else {
    if (!anom.protocols.includes(protoId)) {
      anom.protocols.push(protoId);
      anom.hume = Math.min(1.08, anom.hume + 0.14);
      addLog(`【定制收容】已将【${proto.icon} ${proto.name}】贴附于 ${anom.code} ${anom.name} 档案卡。`, 'good');
    } else {
      addLog(`${anom.code} 已部署【${proto.name}】，无需重复贴附。`, 'info');
    }
  }

  updateTopMetrics();
  renderActiveLayout();
}

/* =========================================================
   FULL 1:2 3D CARD INSPECTOR MODAL
   ========================================================= */
function openInspector(bayIdx) {
  state.inspectBayIndex = bayIdx;
  const anom = state.bays[bayIdx];
  if (!anom) return;

  const mount = $('inspectorCardMount');
  mount.innerHTML = '';
  const cardStage = createFullCardElement(anom, state.tick, getWorkingAgentForBay(bayIdx));
  activeInspectorCanvas = cardStage.querySelector('.full-diorama-canvas');
  mount.appendChild(cardStage);

  $('inspTitle').textContent = `${anom.code} · ${anom.name}（${anom.tier} / ${anom.scpClass}）`;
  $('inspDesc').textContent = `所属位面：${anom.type}。拖动鼠标可感受 1:2 实体卡 3 层厚度、亚麻纸纹与 R+ 光栅视差；点击下方按钮可直接试验黑条解密、天气切换或 E.G.O 提取。`;

  const wRow = $('inspWeatherRow');
  wRow.innerHTML = WEATHER_ORDER.map((wid) => {
    const w = WEATHERS[wid];
    return `<button class="w-pill ${anom.weather === wid ? 'active' : ''}" data-wid="${wid}">${w.icon} ${w.label}</button>`;
  }).join('');

  wRow.querySelectorAll('.w-pill').forEach((btn) => {
    btn.addEventListener('click', () => {
      sound.playClick();
      anom.weather = btn.dataset.wid;
      openInspector(bayIdx);
      renderActiveLayout();
    });
  });

  $('btnInspEgo').textContent = anom.observation >= 3
    ? `★ 提取 E.G.O：${anom.ego}`
    : `★ 需解密 3/3 才可提取 E.G.O (${anom.observation}/3)`;

  $('inspectorModal').classList.add('open');
}

function closeInspector() {
  $('inspectorModal').classList.remove('open');
  state.inspectBayIndex = null;
  activeInspectorCanvas = null;
}

/* =========================================================
   TACTILE FOIL BOOSTER PACK TEARING MODAL
   ========================================================= */
let tearValue = 0;
let isTearing = false;

function openPackModal() {
  sound.playClick();
  tearValue = 0;
  state.drawnCard = null;
  const nextAnom = state.packQueue[0] || structuredClone(PACK_POOL[Math.floor(Math.random() * PACK_POOL.length)]);

  $('packModalTitle').textContent = state.packQueue.length
    ? '启封新机密收容档案袋'
    : '启封额外随机位面收容袋';
  $('heroPackCanvas').style.display = 'block';
  $('packRevealedCardMount').style.display = 'none';
  $('packRevealedCardMount').innerHTML = '';
  $('tearControls').style.display = 'flex';
  $('packPostActions').style.display = 'none';
  $('tearProgress').style.width = '0%';
  $('packBurst').classList.remove('boom');

  const theme = nextAnom.realm === 'cyber' ? 'cyber' : nextAnom.realm === 'arcane' ? 'arcane' : nextAnom.tier === 'WAW' ? 'keter' : 'classified';
  renderFoilPack($('heroPackCanvas'), { theme, tear: 0, title: '机密收容档案袋' });
  $('packModal').classList.add('open');
}

function triggerPackRipComplete() {
  if (state.drawnCard) return;
  sound.playFoilRip();

  // Animate tear flying off
  let t = tearValue;
  const ripAnim = setInterval(() => {
    t += 0.16;
    renderFoilPack($('heroPackCanvas'), { tear: Math.min(1, t), title: '机密收容档案袋' });
    if (t >= 1) {
      clearInterval(ripAnim);
      revealDrawnCard();
    }
  }, 24);
}

function revealDrawnCard() {
  const drawn = state.packQueue.length
    ? state.packQueue.shift()
    : structuredClone(PACK_POOL[Math.floor(Math.random() * PACK_POOL.length)]);
  // Ensure unique uid if redrawn
  if (state.bays.some((b) => b && b.uid === drawn.uid)) {
    drawn.uid = drawn.uid + '-' + Math.floor(Math.random() * 900 + 100);
  }
  state.drawnCard = drawn;

  $('packBurst').classList.add('boom');
  sound.playReveal(drawn.tier);

  $('heroPackCanvas').style.display = 'none';
  $('tearControls').style.display = 'none';

  const mount = $('packRevealedCardMount');
  mount.innerHTML = '';
  const cardEl = createFullCardElement(drawn, state.tick, null);
  cardEl.style.width = '206px';
  mount.appendChild(cardEl);
  mount.style.display = 'block';
  $('packModalTitle').textContent = `启封完成：${drawn.code} ${drawn.name} [${drawn.tier}]`;

  const hasEmptyBay = state.bays.some((b) => b === null);
  $('btnAcceptDrawn').style.display = hasEmptyBay ? 'inline-flex' : 'none';
  $('packPostActions').style.display = 'flex';

  updateTopMetrics();
}

function closePackModal() {
  $('packModal').classList.remove('open');
  state.drawnCard = null;
}

/* =========================================================
   GLOBAL DEMO CONTROLS (BREACH, WEATHER, NEXT TURN, CROSSTEST)
   ========================================================= */
function toggleDemoBreach() {
  const activeIndices = state.bays.map((b, i) => (b ? i : -1)).filter((i) => i >= 0);
  const anyBreached = activeIndices.some((i) => state.bays[i].breached);

  if (anyBreached) {
    activeIndices.forEach((i) => {
      if (state.bays[i].breached) {
        state.bays[i].breached = false;
        state.bays[i].stability = Math.max(2, state.bays[i].stability);
      }
    });
    state.agents.forEach((a) => (a.state = 'idle'));
    sound.playStamp();
    addLog('【全站镇压完成】机动特遣队已重新封锁所有异常体，休谟水平恢复平稳。', 'good');
  } else {
    // Breach #A-109 or #A-204 for maximum drama in both layouts!
    const targetIdx = state.bays[2] ? 2 : activeIndices[0];
    const anom = state.bays[targetIdx];
    anom.breached = true;
    anom.stability = 0;
    state.elevatorFloor = Math.floor(targetIdx / 2);
    // Rush MTF to that floor
    const mtf = state.agents.find((a) => a.kind === 'mtf');
    if (mtf) {
      mtf.floor = Math.floor(targetIdx / 2);
      mtf.state = 'suppressing';
    }
    sound.playAlarm();
    addLog(`【🚨 收容突破！】${anom.code} ${anom.name} 稳定度归零并冲入走廊！在「方案 3 蓝图」中可直击走廊警报与追踪拦截！`, 'warn');
  }

  updateTopMetrics();
  renderActiveLayout();
}

function cycleGlobalWeather() {
  sound.playClick();
  const cur = state.bays[0]?.weather || 'clear';
  const nextW = WEATHER_ORDER[(WEATHER_ORDER.indexOf(cur) + 1) % WEATHER_ORDER.length];
  state.bays.forEach((b, idx) => {
    if (!b) return;
    b.weather = WEATHER_ORDER[(WEATHER_ORDER.indexOf(nextW) + idx) % WEATHER_ORDER.length];
  });
  addLog(`【氛围切换】已刷新各收容室动态天气光影（当前主调：${WEATHERS[nextW].label}）。`, 'info');
  renderActiveLayout();
}

function advanceTurn() {
  sound.playStamp();
  state.day += 1;

  // Weather contagion demo: #A-042 spreads aurora to neighbor; embers clashes with arcane!
  let gained = 0;
  state.bays.forEach((anom, idx) => {
    if (!anom) return;
    if (anom.breached) {
      state.energy = Math.max(0, state.energy - 12);
      return;
    }
    gained += Math.round(anom.energyYield * 0.4);
    if (anom.metaTrait === 'weather-spread') {
      const neighbor = state.bays[idx - 1] || state.bays[idx + 1];
      if (neighbor && !neighbor.protocols.includes('faraday')) {
        neighbor.weather = anom.weather;
      }
    }
  });

  state.energy += gained;
  state.agents.forEach((a) => {
    a.targetBay = null;
    if (a.state !== 'suppressing') a.state = 'idle';
  });

  addLog(`【时段推进 → DAY ${String(state.day).padStart(2, '0')}】各稳定收容室自动产出 +${gained} 能源，相邻异常已结算一次天气蔓延。`, 'good');
  updateTopMetrics();
  renderActiveLayout();
}

function runCrossTest() {
  // Auto-populate if empty so demo is 1-click fun
  if (state.crossTest[0] === null) state.crossTest[0] = 1;
  if (state.crossTest[1] === null) state.crossTest[1] = 2;
  renderCrossTestSlots();

  const a = state.bays[state.crossTest[0]];
  const b = state.bays[state.crossTest[1]];
  if (!a || !b) return;

  sound.playUnlock();
  state.energy += 26;
  const comboMsg = `【交叉实验报告】${a.name} × ${b.name} 发生跨位面共振！产出 +26 异常能源，并互相同步了【${WEATHERS[a.weather].label}】天气。`;
  b.weather = a.weather;
  addLog(comboMsg, 'good');
  updateTopMetrics();
  renderActiveLayout();
}

/* =========================================================
   BOOT & EVENT WIRING
   ========================================================= */
function bindEvents() {
  $('btnLayout1').addEventListener('click', () => {
    sound.playClick();
    state.layout = 'desk';
    renderActiveLayout();
  });

  $('btnLayout3').addEventListener('click', () => {
    sound.playClick();
    state.layout = 'blueprint';
    renderActiveLayout();
  });

  $('btnOpenPack').addEventListener('click', openPackModal);
  $('sidePackBtn').addEventListener('click', openPackModal);
  $('btnBreach').addEventListener('click', toggleDemoBreach);
  $('btnCycleWeather').addEventListener('click', cycleGlobalWeather);
  $('btnNextTurn').addEventListener('click', advanceTurn);
  $('btnCancelArm').addEventListener('click', () => setArmed(null));

  // Cross-test slot quick cycling
  [0, 1].forEach((slotIdx) => {
    $(`ctSlot${slotIdx}`).addEventListener('click', () => {
      sound.playClick();
      const filled = state.bays.map((b, i) => (b ? i : -1)).filter((i) => i >= 0);
      if (!filled.length) return;
      const cur = state.crossTest[slotIdx];
      const pos = filled.indexOf(cur);
      state.crossTest[slotIdx] = filled[(pos + 1) % filled.length];
      renderCrossTestSlots();
    });
  });
  $('btnRunCrossTest').addEventListener('click', runCrossTest);

  // Inspector controls
  $('btnCloseInspector').addEventListener('click', closeInspector);
  $('inspectorModal').addEventListener('click', (e) => {
    if (e.target === $('inspectorModal')) closeInspector();
  });

  $('btnInspWork').addEventListener('click', () => {
    if (state.inspectBayIndex === null) return;
    dispatchAgentToBay(state.agents[0].id, state.inspectBayIndex);
    openInspector(state.inspectBayIndex);
  });

  $('btnInspToggleBreach').addEventListener('click', () => {
    if (state.inspectBayIndex === null) return;
    const anom = state.bays[state.inspectBayIndex];
    anom.breached = !anom.breached;
    anom.stability = anom.breached ? 0 : anom.maxStability;
    if (anom.breached) sound.playAlarm();
    else sound.playStamp();
    updateTopMetrics();
    renderActiveLayout();
    openInspector(state.inspectBayIndex);
  });

  $('btnInspAssignCT').addEventListener('click', () => {
    if (state.inspectBayIndex === null) return;
    const idx = state.inspectBayIndex;
    if (state.crossTest[0] === null || state.crossTest[0] === idx) state.crossTest[0] = idx;
    else state.crossTest[1] = idx;
    renderCrossTestSlots();
    sound.playClick();
    addLog(`已将 ${state.bays[idx].code} 登记至交叉实验舱。`, 'info');
  });

  $('btnInspEgo').addEventListener('click', () => {
    if (state.inspectBayIndex === null) return;
    const anom = state.bays[state.inspectBayIndex];
    if (anom.observation < 3) {
      sound.playClick();
      addLog(`${anom.code} 档案解密不足（${anom.observation}/3），请先派员实验揭开全部黑条！`, 'warn');
      return;
    }
    sound.playReveal('WAW');
    state.agents[1].ego = anom.ego;
    addLog(`【★ E.G.O 提取成功】已从 ${anom.code} 榨取专属装备【${anom.ego}】并配发给特工苏明微！`, 'good');
    renderDock();
  });

  // Pack modal interactions (click OR drag right to tear!)
  $('btnClosePack').addEventListener('click', closePackModal);
  $('btnCloseAfterDraw').addEventListener('click', closePackModal);
  $('heroPackCanvas').addEventListener('click', triggerPackRipComplete);

  const tearTrack = $('tearTrack');
  tearTrack.addEventListener('pointerdown', (e) => {
    isTearing = true;
    tearTrack.setPointerCapture(e.pointerId);
    const rect = tearTrack.getBoundingClientRect();
    tearValue = Math.max(0.08, Math.min(1, (e.clientX - rect.left) / rect.width));
    $('tearProgress').style.width = `${tearValue * 100}%`;
    renderFoilPack($('heroPackCanvas'), { tear: tearValue * 0.45, title: '机密收容档案袋' });
  });

  tearTrack.addEventListener('pointermove', (e) => {
    if (!isTearing) return;
    const rect = tearTrack.getBoundingClientRect();
    tearValue = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    $('tearProgress').style.width = `${tearValue * 100}%`;
    renderFoilPack($('heroPackCanvas'), { tear: tearValue * 0.55, title: '机密收容档案袋' });
    if (tearValue > 0.78) {
      isTearing = false;
      triggerPackRipComplete();
    }
  });

  tearTrack.addEventListener('pointerup', () => {
    if (!isTearing) return;
    isTearing = false;
    // Allow quick tap on track to tear cleanly too
    triggerPackRipComplete();
  });

  $('btnAcceptDrawn').addEventListener('click', () => {
    if (!state.drawnCard) return;
    const emptyIdx = state.bays.findIndex((b) => b === null);
    if (emptyIdx >= 0) {
      state.bays[emptyIdx] = state.drawnCard;
      sound.playStamp();
      addLog(`【新异常入驻】已将 ${state.drawnCard.code} ${state.drawnCard.name} 收容至第 ${emptyIdx + 1} 号位！`, 'good');
      closePackModal();
      updateTopMetrics();
      renderActiveLayout();
    }
  });

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      setArmed(null);
      closeInspector();
      closePackModal();
    }
  });
}

function init() {
  renderFoilPack($('sidePackCanvas'), { theme: 'classified', tear: 0, title: '机密档案袋' });
  bindEvents();
  updateTopMetrics();
  renderLogs();
  renderDock();
  renderCrossTestSlots();
  renderActiveLayout();

  // Crisp 12 FPS pixel-art animation loop for all dioramas & blueprint corridors
  setInterval(() => {
    state.tick += 1;
    bayCanvases.forEach((canvas, bayIdx) => {
      const anom = state.bays[bayIdx];
      if (anom) renderDiorama(canvas, anom, state.tick, getWorkingAgentForBay(bayIdx));
    });
    if (activeInspectorCanvas && state.inspectBayIndex !== null) {
      const anom = state.bays[state.inspectBayIndex];
      if (anom) renderDiorama(activeInspectorCanvas, anom, state.tick, getWorkingAgentForBay(state.inspectBayIndex));
    }
    if (state.layout === 'blueprint') {
      renderCorridors();
    }
  }, 85);
}

init();
