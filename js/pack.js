/* Procedural Foil Booster Pack Canvas Renderer (104:150 aspect ratio)
   + Zero-Dependency Risograph Archival Particle & Shockwave FX Engine */

export const TIER_FX_PALETTES = {
  ZAYIN: {
    core: '#f7efd8',
    mid: '#d5c7a3',
    accent: '#9a8a6c',
    ink: '#5c5243',
    sparks: ['#fbf6e8', '#dfd2b5', '#b4ad9f', '#e7c98b'],
    count: 26,
    rays: 0,
    shake: 'none',
  },
  TETH: {
    core: '#e8f3ff',
    mid: '#6ea8ff',
    accent: '#2b5db2',
    ink: '#1d4590',
    sparks: ['#ffffff', '#9dc6ff', '#5a97f5', '#e7c98b'],
    count: 34,
    rays: 6,
    shake: 'none',
  },
  HE: {
    core: '#f4ebff',
    mid: '#b78cff',
    accent: '#6b3fc0',
    ink: '#4f2796',
    sparks: ['#ffffff', '#d8bfff', '#a675f5', '#f1c253'],
    count: 44,
    rays: 10,
    shake: 'light',
  },
  WAW: {
    core: '#fff8d9',
    mid: '#f5c754',
    accent: '#c47b12',
    ink: '#8a5005',
    sparks: ['#ffffff', '#ffe58a', '#f1b93b', '#e67e22', '#fff4cc'],
    count: 58,
    rays: 14,
    shake: 'med',
  },
  ALEPH: {
    core: '#fff0f7',
    mid: '#ff8cc8',
    accent: '#9c64e8',
    ink: '#b5322e',
    sparks: ['#ffffff', '#ffb3d1', '#ffe7a3', '#a8f0d2', '#a9c8ff', '#d99bff', '#e5484d'],
    count: 78,
    rays: 18,
    shake: 'heavy',
  },
  SUPPLY: {
    core: '#f4f7fb',
    mid: '#6c95bf',
    accent: '#2f5a8c',
    ink: '#a7772f',
    sparks: ['#fbf9f4', '#e7c98b', '#7da6d1', '#2f5a8c'],
    count: 30,
    rays: 6,
    shake: 'none',
  },
};

export function renderFoilPack(canvas, options = {}) {
  if (!canvas) return;
  const W = 260;
  const H = 375;
  if (canvas.width !== W) canvas.width = W;
  if (canvas.height !== H) canvas.height = H;

  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, W, H);

  const theme = options.theme || 'classified';
  const tear = Math.max(0, Math.min(1, options.tear || 0)); // 0..1
  const drop = Math.max(0, Math.min(1, options.drop || 0)); // 0..1 post-tear drop-away
  const tiltX = Math.max(-1, Math.min(1, options.tiltX || 0));
  const tiltY = Math.max(-1, Math.min(1, options.tiltY || 0));
  const tier = options.tier || 'TETH';
  const fxPal = TIER_FX_PALETTES[tier] || TIER_FX_PALETTES.TETH;

  const palettes = {
    classified: ['#26213c', '#3c3163', '#1c172d', '#e6c580'],
    standard: ['#1f3347', '#355675', '#152230', '#d8c398'],
    logistics: ['#28332c', '#3f5246', '#1b241e', '#d9c598'],
    keter: ['#42191c', '#6e282d', '#290e10', '#e8be68'],
    blackmarket: ['#2e1f3d', '#4f3569', '#1c1226', '#e6c173'],
  };
  const [c1, c2, c3, accent] = palettes[theme] || palettes.classified;

  const padX = 16;
  const crimpH = 22;
  const bodyTop = crimpH + 6;
  const bodyBottom = H - crimpH - 6;
  const bodyW = W - padX * 2;
  const bodyH = bodyBottom - bodyTop;
  const tearLineY = bodyTop + 7;
  const ripX = padX + bodyW * tear;

  // Tension micro-jitter during active manual tearing
  const jitterAmp = tear > 0.04 && tear < 0.99 && drop === 0 ? Math.min(2.6, tear * 2.8) : 0;
  const jx = jitterAmp ? Math.sin(tear * 95) * jitterAmp : 0;
  const jy = jitterAmp ? Math.cos(tear * 112) * jitterAmp * 0.6 : 0;

  ctx.save();
  ctx.translate(jx, jy + drop * 68);
  if (drop > 0) {
    ctx.globalAlpha = Math.max(0, 1 - drop * 1.35);
  }

  // Helper for serrated crimp teeth
  function drawBottomCrimp(yStart) {
    ctx.save();
    const teeth = 26;
    const tw = bodyW / teeth;
    ctx.beginPath();
    ctx.moveTo(padX, yStart);
    ctx.lineTo(padX + bodyW, yStart);
    for (let i = teeth - 1; i >= 0; i--) {
      ctx.lineTo(padX + i * tw + tw * 0.5, yStart + crimpH);
      ctx.lineTo(padX + i * tw, yStart + crimpH - 7);
    }
    ctx.closePath();

    const grad = ctx.createLinearGradient(padX, yStart, padX + bodyW, yStart);
    grad.addColorStop(0, c3);
    grad.addColorStop(0.25, c2);
    grad.addColorStop(0.5, c1);
    grad.addColorStop(0.75, c2);
    grad.addColorStop(1, c3);
    ctx.fillStyle = grad;
    ctx.fill();

    ctx.strokeStyle = 'rgba(255,255,255,0.16)';
    ctx.lineWidth = 1;
    for (let i = 1; i < teeth; i++) {
      const rx = padX + i * tw;
      ctx.beginPath();
      ctx.moveTo(rx, yStart + 3);
      ctx.lineTo(rx, yStart + crimpH - 5);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawTopCrimpSegment(clipLeft, clipRight, isTornFlap) {
    if (clipRight <= clipLeft + 0.5) return;
    const yStart = 4;
    const teeth = 26;
    const tw = bodyW / teeth;

    ctx.save();
    if (isTornFlap) {
      // Hinge & peel upward-right from the active tear point
      const peelAngle = -0.14 - tear * 0.42 - drop * 0.55;
      const liftY = -tear * 16 - drop * 42;
      const liftX = tear * 18 + drop * 38;
      ctx.translate(ripX, tearLineY);
      ctx.translate(liftX, liftY);
      ctx.rotate(peelAngle);
      ctx.translate(-ripX, -tearLineY);
      ctx.globalAlpha *= Math.max(0, 1 - Math.max(0, tear - 0.72) * 2.2 - drop * 1.4);
    }

    ctx.beginPath();
    ctx.rect(clipLeft - 2, yStart - 4, clipRight - clipLeft + 4, crimpH + 14);
    ctx.clip();

    ctx.beginPath();
    ctx.moveTo(padX, tearLineY);
    ctx.lineTo(padX, yStart + crimpH);
    for (let i = 0; i < teeth; i++) {
      ctx.lineTo(padX + i * tw + tw * 0.5, yStart);
      ctx.lineTo(padX + (i + 1) * tw, yStart + 7);
    }
    ctx.lineTo(padX + bodyW, yStart + crimpH);
    ctx.lineTo(padX + bodyW, tearLineY);
    // Jagged torn bottom edge when peeling
    if (isTornFlap) {
      const segs = 18;
      for (let i = segs; i >= 0; i--) {
        const sx = padX + (bodyW * i) / segs;
        const sy = tearLineY + (i % 2 === 0 ? -1.8 : 2.2);
        ctx.lineTo(sx, sy);
      }
    }
    ctx.closePath();

    const grad = ctx.createLinearGradient(padX, yStart, padX + bodyW, yStart);
    grad.addColorStop(0, c3);
    grad.addColorStop(0.25, c2);
    grad.addColorStop(0.5, c1);
    grad.addColorStop(0.75, c2);
    grad.addColorStop(1, c3);
    ctx.fillStyle = grad;
    ctx.fill();

    // Vertical foil ridges on crimp
    ctx.strokeStyle = 'rgba(255,255,255,0.18)';
    ctx.lineWidth = 1;
    for (let i = 1; i < teeth; i++) {
      const rx = padX + i * tw;
      ctx.beginPath();
      ctx.moveTo(rx, yStart + 5);
      ctx.lineTo(rx, tearLineY - 1);
      ctx.stroke();
    }

    // Metallic inner foil glint along torn underside
    if (isTornFlap && tear > 0.05) {
      ctx.strokeStyle = 'rgba(255,250,235,0.78)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(padX, tearLineY - 0.5);
      ctx.lineTo(ripX, tearLineY - 0.5);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Peek card edge & rarity glow emerging from inside the pouch once torn > 0.14
  if (tear > 0.1) {
    const peekStrength = Math.min(1, (tear - 0.1) / 0.85);
    const slitW = Math.max(8, ripX - padX);

    // Volumetric glow cone spilling upwards out of the torn seam
    ctx.save();
    const coneGrad = ctx.createRadialGradient(
      padX + slitW * 0.52,
      tearLineY,
      2,
      padX + slitW * 0.52,
      tearLineY - 14,
      36 + peekStrength * 64
    );
    coneGrad.addColorStop(0, fxPal.core);
    coneGrad.addColorStop(0.35, fxPal.mid);
    coneGrad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.globalAlpha = Math.min(0.95, peekStrength * 1.05);
    ctx.fillStyle = coneGrad;
    ctx.beginPath();
    ctx.ellipse(padX + slitW * 0.52, tearLineY - 4, slitW * 0.62 + 18, 22 + peekStrength * 28, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Subtle rising archival card rim peeking out of the opening
    if (tear > 0.28) {
      const rise = Math.min(18, (tear - 0.28) * 26);
      ctx.save();
      ctx.beginPath();
      ctx.rect(padX + 10, 0, Math.max(0, ripX - padX - 16), tearLineY + 2);
      ctx.clip();
      ctx.fillStyle = '#f6f1e6';
      ctx.strokeStyle = fxPal.accent;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(padX + 18, tearLineY - rise, bodyW - 36, 26, 6);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }

  drawBottomCrimp(H - crimpH - 4);

  // Main Foil Body (clips below tear line on already-ripped left side)
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(padX, bodyTop, bodyW, bodyH, 6);
  ctx.clip();

  const bodyGrad = ctx.createLinearGradient(
    padX + tiltX * 26,
    bodyTop + tiltY * 18,
    padX + bodyW,
    bodyBottom
  );
  bodyGrad.addColorStop(0, c1);
  bodyGrad.addColorStop(0.45, c2);
  bodyGrad.addColorStop(1, c3);
  ctx.fillStyle = bodyGrad;
  ctx.fillRect(padX, bodyTop, bodyW, bodyH);

  // Cylindrical specular sheen left & right
  const sheen = ctx.createLinearGradient(padX, 0, padX + bodyW, 0);
  sheen.addColorStop(0, 'rgba(255,255,255,0.22)');
  sheen.addColorStop(0.14, 'rgba(255,255,255,0.03)');
  sheen.addColorStop(0.5, 'rgba(255,255,255,0.09)');
  sheen.addColorStop(0.86, 'rgba(255,255,255,0.02)');
  sheen.addColorStop(1, 'rgba(255,255,255,0.20)');
  ctx.fillStyle = sheen;
  ctx.fillRect(padX, bodyTop, bodyW, bodyH);

  // Dynamic diagonal holographic / metallic foil sweep following pointer tilt
  const sweepPos = 0.5 + tiltX * 0.42 + tiltY * 0.16;
  const diag = ctx.createLinearGradient(padX, bodyTop, padX + bodyW, bodyBottom);
  const s0 = Math.max(0, sweepPos - 0.22);
  const s1 = Math.max(0, Math.min(1, sweepPos));
  const s2 = Math.min(1, sweepPos + 0.22);
  diag.addColorStop(s0, 'rgba(255,255,255,0)');
  diag.addColorStop(s1, 'rgba(255,248,225,0.22)');
  diag.addColorStop(s2, 'rgba(255,255,255,0)');
  ctx.fillStyle = diag;
  ctx.fillRect(padX, bodyTop, bodyW, bodyH);

  // Top ridge highlight
  const bulge = ctx.createLinearGradient(0, bodyTop, 0, bodyTop + 56);
  bulge.addColorStop(0, 'rgba(255,255,255,0.34)');
  bulge.addColorStop(0.35, 'rgba(255,255,255,0.04)');
  bulge.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = bulge;
  ctx.fillRect(padX, bodyTop, bodyW, 56);

  // Subtle starfield speckles
  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  const dots = [[42, 74], [208, 88], [58, 224], [198, 212], [75, 118], [184, 145], [46, 260]];
  dots.forEach(([dx, dy], i) => {
    ctx.beginPath();
    ctx.arc(dx + tiltX * 3, dy + tiltY * 2, i % 2 === 0 ? 1.5 : 1, 0, Math.PI * 2);
    ctx.fill();
  });

  // Top-right "1 FILE" pill badge
  ctx.fillStyle = 'rgba(246, 241, 230, 0.92)';
  ctx.beginPath();
  ctx.roundRect(padX + bodyW - 76, bodyTop + 14, 62, 22, 11);
  ctx.fill();
  ctx.fillStyle = '#221b25';
  ctx.font = '700 11px Inter, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('1 份档案', padX + bodyW - 45, bodyTop + 29);

  // Central Emblem: SCP-inspired Multiverse Containment Seal (subtle parallax)
  const cx = W / 2 + tiltX * 4;
  const cy = bodyTop + 132 + tiltY * 3;
  const aura = ctx.createRadialGradient(cx, cy, 8, cx, cy, 62 + tear * 18);
  aura.addColorStop(0, tear > 0.2 ? fxPal.mid : 'rgba(246, 230, 189, 0.35)');
  aura.addColorStop(1, 'rgba(246, 230, 189, 0)');
  ctx.save();
  ctx.globalAlpha = tear > 0.2 ? 0.35 + tear * 0.45 : 1;
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(cx, cy, 62 + tear * 18, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Outer containment rings
  ctx.strokeStyle = accent;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(cx, cy, 44, 0, Math.PI * 2);
  ctx.stroke();

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(tear * 1.4);
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 1;
  ctx.setLineDash([4, 4]);
  ctx.beginPath();
  ctx.arc(0, 0, 52, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();

  // 3 inward arrows (containment motif)
  ctx.fillStyle = accent;
  for (let i = 0; i < 3; i++) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate((i * Math.PI * 2) / 3 - Math.PI / 2);
    ctx.beginPath();
    ctx.moveTo(0, -14);
    ctx.lineTo(-7, -27);
    ctx.lineTo(7, -27);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Inner orb (pulses with rarity hue as pack opens)
  ctx.fillStyle = tear > 0.25 ? fxPal.core : '#f6e6bd';
  ctx.beginPath();
  ctx.arc(cx, cy, 9 + tear * 2.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = tear > 0.35 ? fxPal.accent : c1;
  ctx.beginPath();
  ctx.arc(cx, cy, 4.5, 0, Math.PI * 2);
  ctx.fill();

  // Pack Title Pill
  ctx.fillStyle = 'rgba(14, 11, 22, 0.56)';
  ctx.beginPath();
  ctx.roundRect(padX + 26, bodyTop + 212, bodyW - 52, 34, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(230, 197, 128, 0.35)';
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.fillStyle = '#f8f2e4';
  ctx.font = '700 14px Inter, "PingFang SC", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(options.title || '机密收容档案袋', W / 2, bodyTop + 234);

  // Bottom Tier Strip: Z T H W A
  const tiers = [
    { t: 'Z', bg: '#b4ad9f', ink: '#2c261f' },
    { t: 'T', bg: '#5a97f5', ink: '#ffffff' },
    { t: 'H', bg: '#9b6cf0', ink: '#ffffff' },
    { t: 'W', bg: '#f1c253', ink: '#3a2500' },
    { t: 'A', bg: '#ff9fd4', ink: '#2b1c40' },
  ];
  const startX = W / 2 - (tiers.length * 24 - 4) / 2;
  tiers.forEach((item, idx) => {
    const bx = startX + idx * 24;
    const by = bodyBottom - 36;
    ctx.fillStyle = item.bg;
    ctx.beginPath();
    ctx.roundRect(bx, by, 20, 16, 4);
    ctx.fill();
    ctx.fillStyle = item.ink;
    ctx.font = '700 10px JetBrains Mono, monospace';
    ctx.fillText(item.t, bx + 10, by + 11.5);
  });

  // Unripped perforated tear line (right of ripX)
  if (tear < 0.99) {
    ctx.strokeStyle = 'rgba(246, 230, 189, 0.78)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.moveTo(Math.max(padX + 4, ripX), tearLineY);
    ctx.lineTo(padX + bodyW - 4, tearLineY);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // Glowing ripped seam light-slit (left of ripX)
  if (tear > 0.02) {
    const seamGlow = ctx.createLinearGradient(0, tearLineY - 5, 0, tearLineY + 14);
    seamGlow.addColorStop(0, fxPal.core);
    seamGlow.addColorStop(0.4, fxPal.mid);
    seamGlow.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = seamGlow;
    ctx.fillRect(padX, tearLineY - 3, Math.max(0, ripX - padX), 18);

    // Bright razor core slit
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.6;
    ctx.shadowColor = fxPal.mid;
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.moveTo(padX + 2, tearLineY);
    ctx.lineTo(ripX, tearLineY);
    ctx.stroke();
    ctx.shadowBlur = 0;

    // Hot spark flare right at the active tear point
    if (tear < 0.99) {
      const flare = ctx.createRadialGradient(ripX, tearLineY, 1, ripX, tearLineY, 14);
      flare.addColorStop(0, '#ffffff');
      flare.addColorStop(0.4, fxPal.mid);
      flare.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = flare;
      ctx.beginPath();
      ctx.arc(ripX, tearLineY, 14, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore(); // end main body clip

  // Draw top crimp split into unripped right segment + peeling left flap
  drawTopCrimpSegment(ripX, padX + bodyW + 4, false);
  if (tear > 0.01) {
    drawTopCrimpSegment(padX - 4, ripX, true);
  }

  ctx.restore();
}

/* =========================================================
   RISOGRAPH ARCHIVAL PACK REVEAL PARTICLE & SHOCKWAVE ENGINE
   ========================================================= */
export class PackRevealFX {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas ? canvas.getContext('2d') : null;
    this.particles = [];
    this.rings = [];
    this.slash = null;
    this.rays = null;
    this.motes = [];
    this.rafId = null;
    this.lastTime = 0;
    this.viewW = 460;
    this.viewH = 520;
    this.dpr = 1;
  }

  syncViewport() {
    if (!this.canvas || !this.ctx) return;
    const isBrowser = typeof window !== 'undefined' && window.innerWidth > 0;
    const w = isBrowser ? window.innerWidth : (this.canvas.width || 460);
    const h = isBrowser ? window.innerHeight : (this.canvas.height || 520);
    const dpr = isBrowser ? Math.min(2, window.devicePixelRatio || 1) : 1;
    this.viewW = w;
    this.viewH = h;
    this.dpr = dpr;
    const bw = Math.round(w * dpr);
    const bh = Math.round(h * dpr);
    if (this.canvas.width !== bw) this.canvas.width = bw;
    if (this.canvas.height !== bh) this.canvas.height = bh;
    if (typeof this.ctx.setTransform === 'function') {
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
  }

  ensureLoop() {
    if (!this.canvas || !this.ctx) return;
    if (this.rafId) return;
    this.lastTime = performance.now();
    const step = (now) => {
      const dt = Math.min(0.04, Math.max(0.004, (now - this.lastTime) / 1000));
      this.lastTime = now;
      this.update(dt);
      this.draw();
      if (this.isActive()) {
        this.rafId = requestAnimationFrame(step);
      } else {
        this.rafId = null;
      }
    };
    this.rafId = requestAnimationFrame(step);
  }

  isActive() {
    return (
      this.particles.length > 0 ||
      this.rings.length > 0 ||
      this.motes.length > 0 ||
      this.slash !== null ||
      this.rays !== null
    );
  }

  clear() {
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.particles = [];
    this.rings = [];
    this.motes = [];
    this.slash = null;
    this.rays = null;
    if (this.ctx && this.canvas) {
      this.ctx.clearRect(0, 0, this.viewW || this.canvas.width, this.viewH || this.canvas.height);
    }
  }

  emitTearSparks(progress, tier = 'TETH', anchorRect = null) {
    if (!this.canvas) return;
    this.syncViewport();
    const pal = TIER_FX_PALETTES[tier] || TIER_FX_PALETTES.TETH;
    const W = this.viewW;
    const H = this.viewH;
    let x = W * 0.5 - 95 + 190 * progress;
    let y = H * 0.5 - 110;
    if (anchorRect && anchorRect.width > 0 && anchorRect.height > 0) {
      const padRatio = 16 / 260;
      const seamRatio = 35 / 375;
      const leftEdge = anchorRect.left + anchorRect.width * padRatio;
      const innerW = anchorRect.width * (1 - padRatio * 2);
      x = leftEdge + innerW * progress;
      y = anchorRect.top + anchorRect.height * seamRatio;
    }

    const count = 3 + Math.floor(progress * 3);
    for (let i = 0; i < count; i++) {
      const angle = -Math.PI * 0.85 + Math.random() * Math.PI * 0.7;
      const speed = 55 + Math.random() * 145;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed + 24,
        vy: Math.sin(angle) * speed - 20,
        size: 2 + Math.random() * 3.2,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 12,
        life: 0,
        maxLife: 0.28 + Math.random() * 0.28,
        color: pal.sparks[Math.floor(Math.random() * pal.sparks.length)],
        shape: i % 2 === 0 ? 'spark' : 'foil',
        gravity: 280,
        drag: 0.94,
      });
    }
    this.ensureLoop();
  }

  burst(tier = 'TETH', anchorRect = null) {
    if (!this.canvas) return;
    this.syncViewport();
    const pal = TIER_FX_PALETTES[tier] || TIER_FX_PALETTES.TETH;
    const W = this.viewW;
    const H = this.viewH;
    const isCompact = W < 600;
    const scale = isCompact ? 0.78 : 1;
    const cx = anchorRect && anchorRect.width > 0 ? anchorRect.left + anchorRect.width * 0.5 : W * 0.5;
    const cy = anchorRect && anchorRect.height > 0 ? anchorRect.top + anchorRect.height * 0.48 : H * 0.48;
    const seamY = anchorRect && anchorRect.height > 0 ? anchorRect.top + anchorRect.height * (35 / 375) : cy - 108 * scale;

    // 1. Horizontal rip-slash light arc across top seam
    this.slash = {
      x: cx,
      y: seamY,
      maxW: Math.min(W * 0.9, 440 * scale),
      life: 0,
      maxLife: 0.34,
      core: pal.core,
      mid: pal.mid,
    };

    // 2. Concentric Risograph Blueprint Compass Rings
    this.rings.push({
      x: cx,
      y: cy,
      r: 18 * scale,
      maxR: (tier === 'ALEPH' ? 235 : tier === 'WAW' ? 215 : 185) * scale,
      lineWidth: tier === 'ALEPH' || tier === 'WAW' ? 4 : 2.6,
      dashed: false,
      color: pal.mid,
      life: 0,
      maxLife: 0.62,
      rot: 0,
      vrot: 0,
    });
    this.rings.push({
      x: cx,
      y: cy,
      r: 28 * scale,
      maxR: (tier === 'ALEPH' ? 255 : 210) * scale,
      lineWidth: 1.6,
      dashed: true,
      color: pal.accent,
      life: 0,
      maxLife: 0.85,
      rot: 0,
      vrot: 1.1,
    });
    if (tier === 'WAW' || tier === 'ALEPH') {
      this.rings.push({
        x: cx,
        y: cy,
        r: 10 * scale,
        maxR: 160 * scale,
        lineWidth: 2.2,
        dashed: false,
        color: pal.core,
        life: 0,
        maxLife: 0.46,
        rot: 0,
        vrot: 0,
      });
    }

    // 3. Radial drafting rays for TETH+
    if (pal.rays > 0) {
      this.rays = {
        x: cx,
        y: cy,
        count: pal.rays,
        maxLen: (tier === 'ALEPH' ? 245 : tier === 'WAW' ? 220 : 175) * scale,
        color: pal.mid,
        core: pal.core,
        life: 0,
        maxLife: tier === 'ALEPH' ? 0.92 : 0.72,
        rot: Math.random() * Math.PI,
      };
    }

    // 4. Foil shards, Risograph ink diamonds, and 4-point star sparkles
    for (let i = 0; i < pal.count; i++) {
      const angle = (Math.PI * 2 * i) / pal.count + (Math.random() - 0.5) * 0.35;
      const speed = (130 + Math.random() * (tier === 'ALEPH' ? 340 : tier === 'WAW' ? 280 : 220)) * scale;
      const rRoll = Math.random();
      const shape = rRoll < 0.34 ? 'star' : rRoll < 0.72 ? 'foil' : 'diamond';
      this.particles.push({
        x: cx + (Math.random() - 0.5) * 26 * scale,
        y: cy + (Math.random() - 0.5) * 32 * scale,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 48 * scale,
        size: shape === 'star' ? 4 + Math.random() * 5.5 : 3 + Math.random() * 5,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 14,
        life: 0,
        maxLife: 0.55 + Math.random() * 0.65,
        color: pal.sparks[Math.floor(Math.random() * pal.sparks.length)],
        shape,
        gravity: shape === 'foil' ? 220 : 75,
        drag: 0.93,
      });
    }

    // 5. Lingering ambient motes for HE / WAW / ALEPH
    this.motes = [];
    const moteCount = tier === 'ALEPH' ? 22 : tier === 'WAW' ? 14 : tier === 'HE' ? 8 : 0;
    for (let i = 0; i < moteCount; i++) {
      this.motes.push({
        x: cx + (Math.random() - 0.5) * 240 * scale,
        y: cy + (Math.random() - 0.5) * 280 * scale,
        vy: -14 - Math.random() * 22,
        vx: (Math.random() - 0.5) * 10,
        phase: Math.random() * Math.PI * 2,
        size: 1.8 + Math.random() * 2.6,
        color: pal.sparks[Math.floor(Math.random() * pal.sparks.length)],
        life: 0,
        maxLife: 4.5 + Math.random() * 3.5,
      });
    }

    this.ensureLoop();
  }

  update(dt) {
    if (this.slash) {
      this.slash.life += dt;
      if (this.slash.life >= this.slash.maxLife) this.slash = null;
    }

    if (this.rays) {
      this.rays.life += dt;
      this.rays.rot += dt * 0.35;
      if (this.rays.life >= this.rays.maxLife) this.rays = null;
    }

    for (let i = this.rings.length - 1; i >= 0; i--) {
      const r = this.rings[i];
      r.life += dt;
      r.rot += r.vrot * dt;
      if (r.life >= r.maxLife) this.rings.splice(i, 1);
    }

    const dragPow = Math.pow(0.93, dt * 60);
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.particles.splice(i, 1);
        continue;
      }
      p.vx *= dragPow;
      p.vy = p.vy * dragPow + p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.vrot * dt;
    }

    for (let i = this.motes.length - 1; i >= 0; i--) {
      const m = this.motes[i];
      m.life += dt;
      if (m.life >= m.maxLife) {
        this.motes.splice(i, 1);
        continue;
      }
      m.x += (m.vx + Math.sin(m.life * 2.4 + m.phase) * 12) * dt;
      m.y += m.vy * dt;
    }
  }

  draw() {
    if (!this.ctx || !this.canvas) return;
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.viewW || this.canvas.width, this.viewH || this.canvas.height);

    // Radial drafting rays
    if (this.rays) {
      const { x, y, count, maxLen, color, core, life, maxLife, rot } = this.rays;
      const t = life / maxLife;
      const easeOut = 1 - Math.pow(1 - Math.min(1, t * 2.2), 3);
      const alpha = t < 0.25 ? t / 0.25 : Math.max(0, 1 - (t - 0.25) / 0.75);
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);
      ctx.globalAlpha = alpha * 0.55;
      for (let i = 0; i < count; i++) {
        const a = (Math.PI * 2 * i) / count;
        const len = maxLen * easeOut * (i % 2 === 0 ? 1 : 0.72);
        const grad = ctx.createLinearGradient(0, 0, Math.cos(a) * len, Math.sin(a) * len);
        grad.addColorStop(0, core);
        grad.addColorStop(0.5, color);
        grad.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(a - 0.055) * len, Math.sin(a - 0.055) * len);
        ctx.lineTo(Math.cos(a + 0.055) * len, Math.sin(a + 0.055) * len);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }

    // Concentric compass shockwave rings
    this.rings.forEach((r) => {
      const t = r.life / r.maxLife;
      const ease = 1 - Math.pow(1 - t, 3);
      const radius = r.r + (r.maxR - r.r) * ease;
      const alpha = Math.max(0, (1 - t) * 0.92);
      ctx.save();
      ctx.translate(r.x, r.y);
      ctx.rotate(r.rot);
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = r.color;
      ctx.lineWidth = r.lineWidth * (1 - t * 0.55);
      if (r.dashed) ctx.setLineDash([7, 6]);
      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    });

    // Horizontal rip-slash light arc
    if (this.slash) {
      const { x, y, maxW, life, maxLife, core, mid } = this.slash;
      const t = life / maxLife;
      const w = maxW * (0.25 + 0.75 * (1 - Math.pow(1 - t, 3)));
      const h = (1 - t) * 14 + 1.5;
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - t);
      const grad = ctx.createLinearGradient(x - w * 0.5, y, x + w * 0.5, y);
      grad.addColorStop(0, 'rgba(255,255,255,0)');
      grad.addColorStop(0.2, mid);
      grad.addColorStop(0.5, core);
      grad.addColorStop(0.8, mid);
      grad.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(x, y, w * 0.5, h, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Particles
    this.particles.forEach((p) => {
      const t = p.life / p.maxLife;
      const alpha = t < 0.12 ? t / 0.12 : Math.max(0, 1 - Math.pow((t - 0.12) / 0.88, 1.5));
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;

      if (p.shape === 'star') {
        const s = p.size * (1 - t * 0.35);
        ctx.beginPath();
        for (let i = 0; i < 8; i++) {
          const rad = i % 2 === 0 ? s : s * 0.32;
          const a = (i * Math.PI) / 4;
          if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
          else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
        }
        ctx.closePath();
        ctx.fill();
      } else if (p.shape === 'diamond') {
        const s = p.size;
        ctx.beginPath();
        ctx.moveTo(0, -s);
        ctx.lineTo(s * 0.65, 0);
        ctx.lineTo(0, s);
        ctx.lineTo(-s * 0.65, 0);
        ctx.closePath();
        ctx.fill();
      } else {
        // Metallic foil confetti ribbon with 3D tumble squash
        const w = p.size * 1.4;
        const h = p.size * (0.45 + 0.55 * Math.abs(Math.cos(p.rot * 1.6)));
        ctx.fillRect(-w * 0.5, -h * 0.5, w, h);
      }
      ctx.restore();
    });

    // Ambient floating motes
    this.motes.forEach((m) => {
      const t = m.life / m.maxLife;
      const fade = t < 0.15 ? t / 0.15 : t > 0.7 ? Math.max(0, (1 - t) / 0.3) : 1;
      const twinkle = 0.55 + 0.45 * Math.sin(m.life * 5 + m.phase);
      ctx.save();
      ctx.globalAlpha = fade * twinkle * 0.8;
      ctx.fillStyle = m.color;
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });
  }
}
