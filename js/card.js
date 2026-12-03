/* 1:2 3D Linen Archival Card DOM Builder & Interactive Pointer Tilt */

import { WEATHERS, REALMS, PROTOCOLS } from './data.js';
import { renderStyledDiorama } from './pixel-art.js';
import { sigil } from './sigils.js';
import { getAnomalyCardView } from './anomaly-research.js';

const AXES = ['本能', '洞察', '沟通', '压迫', '灵视', '异变'];

function buildRadarSVG(anomaly) {
  const cx = 120;
  const cy = 76;
  const maxR = 48;
  const revealedRatio = Math.min(1, 0.35 + anomaly.observation * 0.22);

  const pointAt = (i, radius) => {
    const angle = -Math.PI / 2 + (i * Math.PI * 2) / 6;
    return [cx + Math.cos(angle) * radius, cy + Math.sin(angle) * radius];
  };

  let grids = '';
  [0.25, 0.5, 0.75, 1].forEach((scale, idx) => {
    const pts = AXES.map((_, i) => pointAt(i, maxR * scale).join(',')).join(' ');
    grids += `<polygon points="${pts}" fill="none" stroke="rgba(34,27,37,${idx === 3 ? 0.22 : 0.11})" stroke-width="${idx === 3 ? 1.1 : 0.8}" />`;
  });

  let spokes = '';
  let labels = '';
  const dataPts = [];
  let dots = '';

  AXES.forEach((axis, i) => {
    const [ex, ey] = pointAt(i, maxR);
    spokes += `<line x1="${cx}" y1="${cy}" x2="${ex}" y2="${ey}" stroke="rgba(34,27,37,0.13)" stroke-width="0.9" />`;

    const storedVal = anomaly.stats[axis];
    const rawVal = storedVal ?? 50;
    const isUnknown = storedVal === null || (anomaly.observation === 0 && i % 2 === 1);
    const norm = isUnknown ? 0.32 : Math.min(1, rawVal / 150) * revealedRatio + 0.12;
    const [dx, dy] = pointAt(i, maxR * Math.min(1, norm));
    dataPts.push(`${dx.toFixed(1)},${dy.toFixed(1)}`);

    const high = rawVal >= 100 && !isUnknown;
    dots += `<circle cx="${dx.toFixed(1)}" cy="${dy.toFixed(1)}" r="${high ? 3.2 : 2.3}" fill="${high ? 'var(--rd)' : '#7d5220'}" stroke="#fff" stroke-width="0.8" />`;

    const [lx, ly] = pointAt(i, maxR + 17);
    const valStr = isUnknown ? '??' : String(rawVal);
    labels += `
      <text x="${lx.toFixed(1)}" y="${(ly - 2).toFixed(1)}" text-anchor="middle" font-size="9.5" fill="rgba(34,27,37,0.68)" font-weight="600">${axis}</text>
      <text x="${lx.toFixed(1)}" y="${(ly + 9).toFixed(1)}" text-anchor="middle" font-size="10.5" fill="${high ? 'var(--rd)' : '#221b25'}" font-weight="800" font-family="JetBrains Mono, monospace">${valStr}</text>
    `;
  });

  const dashed = anomaly.observation === 0 ? 'stroke-dasharray="4 3"' : '';
  return `
    <svg class="card-radar-svg" viewBox="0 0 240 152" role="img" aria-label="六维特性雷达图；未研究轴显示为未知">
      ${grids}
      ${spokes}
      <polygon points="${dataPts.join(' ')}" fill="rgba(150, 103, 44, 0.20)" stroke="#7d5220" stroke-width="1.5" ${dashed} />
      ${dots}
      ${labels}
    </svg>
  `;
}

export function createFullCardElement(anomaly, tick = 0, workingAgent = null, artStyle = 'styleA') {
  anomaly = getAnomalyCardView(anomaly);
  const stage = document.createElement('div');
  stage.className = 'archival-card-stage';
  stage.dataset.tier = anomaly.tier;

  const weatherObj = WEATHERS[anomaly.breached ? 'embers' : anomaly.weather] || WEATHERS.clear;
  const realmObj = REALMS[anomaly.realm] || REALMS.object;
  const isLenticular = anomaly.tier !== 'ZAYIN';
  const maxStability = Math.max(1, Number(anomaly.maxStability) || 1);
  const stabPct = Math.max(0, Math.min(100, (Number(anomaly.stability) || 0) / maxStability * 100));

  const rulesHtml = anomaly.rules
    .map((r) =>
      r.revealed
        ? `<div class="dossier-rule">• ${r.text}</div>`
        : `<div class="dossier-rule">• <span class="redacted-bar">████████</span></div>`
    )
    .join('');

  const protocolHtml = (anomaly.protocols || [])
    .map((pid) => {
      const p = PROTOCOLS.find((x) => x.id === pid);
      return p ? `<span class="gloss-pill protocol-tag">${sigil(p.icon)} ${p.short}</span>` : '';
    })
    .join('');

  const talentHtml = (anomaly.talents || [])
    .slice(0, 2)
    .map((t) => `<span class="gloss-pill" data-tier="${t.tier}">${t.label}</span>`)
    .join('');

  const egoReady = anomaly.observation >= 3;

  stage.innerHTML = `
    <div class="archival-card ${anomaly.breached ? 'is-breached' : ''}">
      <div class="edge e3"></div>
      <div class="edge e2"></div>
      <div class="edge e1"></div>
      <div class="card-face">
        <div class="card-inner">
          <div class="card-portrait ${isLenticular ? 'lenticular' : ''}">
            <canvas class="full-diorama-canvas" width="96" height="52"></canvas>
            <div class="portrait-serial">${anomaly.serial}</div>
            <div class="portrait-weather">${sigil(weatherObj.icon)} ${anomaly.breached ? '突破警报' : weatherObj.short}</div>
          </div>

          <div class="card-head">
            <div class="card-title-row">
              <span class="tier-chip">${anomaly.tier}</span>
              <h2 class="card-name">${anomaly.name}</h2>
              <span class="card-score" title="单次作业基础产能">+${anomaly.energyYield}</span>
            </div>
            <div class="card-meta">
              <span>${anomaly.code} · ${anomaly.scpClass}</span>
              <span>${realmObj.label}</span>
            </div>
          </div>

          <div class="card-status-block">
            <div class="card-status-cols">
              <div>
                <div class="stat-k">稳定计数</div>
                <div class="stat-v" style="color:${anomaly.breached ? '#b5322e' : 'inherit'}">${anomaly.stability} / ${anomaly.maxStability}</div>
              </div>
              <div>
                <div class="stat-k">档案解密</div>
                <div class="stat-v">${anomaly.observation} / 3</div>
              </div>
              <div>
                <div class="stat-k">休谟指数</div>
                <div class="stat-v">${anomaly.hume.toFixed(2)} Hm</div>
              </div>
            </div>
            <div class="stability-track">
              <div class="stability-fill" style="width:${stabPct}%"></div>
              <div class="stability-dot" style="left:${stabPct}%"></div>
            </div>
          </div>

          <div class="card-dossier">
            <div class="dossier-label">
              <span>特殊收容记录</span>
              <span>${anomaly.type}</span>
            </div>
            <div class="dossier-quote">${anomaly.quote}</div>
            ${rulesHtml}
          </div>

          <div class="card-radar-wrap">
            ${buildRadarSVG(anomaly)}
          </div>

          <div class="card-footer-pills">
            ${protocolHtml}
            ${talentHtml}
            ${egoReady ? `<span class="gloss-pill ego-tag">${sigil('ego')} E.G.O: ${anomaly.ego}</span>` : ''}
          </div>
        </div>
      </div>
      <div class="card-back" aria-hidden="true">
        <div class="card-back-inner">
          <div class="cb-kicker">SITE-09 // CLASSIFIED</div>
          <div class="cb-seal">
            <div class="cb-ring-outer"></div>
            <div class="cb-ring-inner"></div>
            <div class="cb-sigil">${sigil('archive')}</div>
          </div>
          <div class="cb-tier-tag">${anomaly.tier}</div>
          <div class="cb-foot">ARCHIVE ZERO DOSSIER</div>
        </div>
      </div>
    </div>
  `;

  // Render initial curated pixel diorama frame
  const canvas = stage.querySelector('.full-diorama-canvas');
  renderStyledDiorama(canvas, anomaly, tick, artStyle);

  // Interactive 3D tilt, glare, and lenticular strip tracking
  const cardEl = stage.querySelector('.archival-card');
  stage.addEventListener('pointermove', (e) => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || cardEl.classList.contains('is-revealing')) return;
    const rect = stage.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width; // 0..1
    const ny = (e.clientY - rect.top) / rect.height; // 0..1
    const ry = (nx - 0.5) * 24;
    const rx = (0.5 - ny) * 18;
    cardEl.classList.add('is-interacting');
    cardEl.style.setProperty('--rx', `${rx.toFixed(2)}deg`);
    cardEl.style.setProperty('--ry', `${ry.toFixed(2)}deg`);
    cardEl.style.setProperty('--mx', `${(nx * 100).toFixed(1)}%`);
    cardEl.style.setProperty('--lt', `${((nx - 0.5) * 12).toFixed(1)}px`);
  });

  stage.addEventListener('pointerleave', () => {
    cardEl.classList.remove('is-interacting');
    cardEl.style.removeProperty('--rx');
    cardEl.style.removeProperty('--ry');
  });

  return stage;
}
