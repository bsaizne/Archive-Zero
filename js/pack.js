/* Procedural Foil Booster Pack Canvas Renderer (104:150 aspect ratio) */

export function renderFoilPack(canvas, options = {}) {
  if (!canvas) return;
  const W = 260;
  const H = 375;
  if (canvas.width !== W) canvas.width = W;
  if (canvas.height !== H) canvas.height = H;

  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, W, H);

  const theme = options.theme || 'classified';
  const tear = options.tear || 0; // 0..1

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

  // Helper for serrated crimp teeth
  function drawCrimp(yStart, isTop) {
    ctx.save();
    if (isTop && tear > 0) {
      ctx.translate(tear * 42, -tear * 18);
      ctx.rotate(tear * 0.22);
      ctx.globalAlpha = Math.max(0, 1 - tear * 1.15);
    }
    const teeth = 26;
    const tw = bodyW / teeth;
    ctx.beginPath();
    if (isTop) {
      ctx.moveTo(padX, yStart + crimpH);
      for (let i = 0; i < teeth; i++) {
        ctx.lineTo(padX + i * tw + tw * 0.5, yStart);
        ctx.lineTo(padX + (i + 1) * tw, yStart + 7);
      }
      ctx.lineTo(padX + bodyW, yStart + crimpH);
    } else {
      ctx.moveTo(padX, yStart);
      ctx.lineTo(padX + bodyW, yStart);
      for (let i = teeth - 1; i >= 0; i--) {
        ctx.lineTo(padX + i * tw + tw * 0.5, yStart + crimpH);
        ctx.lineTo(padX + i * tw, yStart + crimpH - 7);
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
    ctx.strokeStyle = 'rgba(255,255,255,0.16)';
    ctx.lineWidth = 1;
    for (let i = 1; i < teeth; i++) {
      const rx = padX + i * tw;
      ctx.beginPath();
      ctx.moveTo(rx, yStart + 5);
      ctx.lineTo(rx, yStart + crimpH - 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  drawCrimp(4, true);
  drawCrimp(H - crimpH - 4, false);

  // Main Foil Body
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(padX, bodyTop, bodyW, bodyH, 6);
  ctx.clip();

  const bodyGrad = ctx.createLinearGradient(padX, bodyTop, padX + bodyW, bodyBottom);
  bodyGrad.addColorStop(0, c1);
  bodyGrad.addColorStop(0.45, c2);
  bodyGrad.addColorStop(1, c3);
  ctx.fillStyle = bodyGrad;
  ctx.fillRect(padX, bodyTop, bodyW, bodyH);

  // Cylindrical specular sheen left & right + upper pillow bulge
  const sheen = ctx.createLinearGradient(padX, 0, padX + bodyW, 0);
  sheen.addColorStop(0, 'rgba(255,255,255,0.22)');
  sheen.addColorStop(0.14, 'rgba(255,255,255,0.03)');
  sheen.addColorStop(0.5, 'rgba(255,255,255,0.09)');
  sheen.addColorStop(0.86, 'rgba(255,255,255,0.02)');
  sheen.addColorStop(1, 'rgba(255,255,255,0.20)');
  ctx.fillStyle = sheen;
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
    ctx.arc(dx, dy, i % 2 === 0 ? 1.5 : 1, 0, Math.PI * 2);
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

  // Central Emblem: SCP-inspired Multiverse Containment Seal
  const cx = W / 2;
  const cy = bodyTop + 132;
  const aura = ctx.createRadialGradient(cx, cy, 8, cx, cy, 62);
  aura.addColorStop(0, 'rgba(246, 230, 189, 0.35)');
  aura.addColorStop(1, 'rgba(246, 230, 189, 0)');
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(cx, cy, 62, 0, Math.PI * 2);
  ctx.fill();

  // Outer containment rings
  ctx.strokeStyle = accent;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(cx, cy, 44, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 1;
  ctx.setLineDash([4, 4]);
  ctx.beginPath();
  ctx.arc(cx, cy, 52, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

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

  // Inner orb
  ctx.fillStyle = '#f6e6bd';
  ctx.beginPath();
  ctx.arc(cx, cy, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = c1;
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
  ctx.fillText(options.title || '机密收容档案袋', cx, bodyTop + 234);

  // Bottom Tier Strip: Z T H W A
  const tiers = [
    { t: 'Z', bg: '#b4ad9f', ink: '#2c261f' },
    { t: 'T', bg: '#5a97f5', ink: '#ffffff' },
    { t: 'H', bg: '#9b6cf0', ink: '#ffffff' },
    { t: 'W', bg: '#f1c253', ink: '#3a2500' },
    { t: 'A', bg: '#ff9fd4', ink: '#2b1c40' },
  ];
  const startX = cx - (tiers.length * 24 - 4) / 2;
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

  // Glowing tear line across top
  ctx.strokeStyle = 'rgba(246, 230, 189, 0.72)';
  ctx.lineWidth = 1.5;
  ctx.setLineDash([5, 4]);
  ctx.beginPath();
  ctx.moveTo(padX + 4, bodyTop + 6);
  ctx.lineTo(padX + bodyW - 4, bodyTop + 6);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.restore();
}
