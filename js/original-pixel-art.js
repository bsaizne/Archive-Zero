const INK = '#1b181d';
const BONE = '#ede6d8';
const BRASS = '#c99a48';
const RED = '#b53432';
const CYAN = '#6dc4c7';

function rect(ctx, x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}
function circle(ctx, x, y, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(Math.round(x), Math.round(y), r, 0, Math.PI * 2);
  ctx.fill();
}
function line(ctx, points, color, width = 1) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  points.forEach(([x, y], index) => index ? ctx.lineTo(Math.round(x), Math.round(y)) : ctx.moveTo(Math.round(x), Math.round(y)));
  ctx.stroke();
}

function drawWirewight(ctx, tick) {
  const points = Array.from({ length: 7 }, (_, i) => [2 + i * 3, 12 + Math.round(Math.sin(tick * 0.25 + i) * 3)]);
  line(ctx, points, INK, 5);
  line(ctx, points, CYAN, 2);
  points.forEach(([x, y], i) => circle(ctx, x, y, i === 6 ? 3 : 2, i === 6 ? BONE : INK));
  line(ctx, [[3, 13], [0, 19], [5, 21]], BRASS, 2);
  rect(ctx, 15, 10, 2, 1, RED);
}
function drawInkmoth(ctx, tick) {
  const flap = 3 + Math.round(Math.abs(Math.sin(tick * 0.35)) * 4);
  ctx.fillStyle = INK;
  ctx.beginPath(); ctx.moveTo(10, 9); ctx.lineTo(10 - flap, 3); ctx.lineTo(1, 15); ctx.lineTo(9, 17); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(10, 9); ctx.lineTo(10 + flap, 3); ctx.lineTo(19, 15); ctx.lineTo(11, 17); ctx.closePath(); ctx.fill();
  circle(ctx, 5, 11, 2, BONE); circle(ctx, 15, 11, 2, BONE);
  rect(ctx, 8, 5, 4, 16, '#39313f'); rect(ctx, 9, 8, 2, 3, RED);
  line(ctx, [[9, 5], [6, 1]], BONE); line(ctx, [[11, 5], [14, 1]], BONE);
}
function drawSaintbell(ctx, tick) {
  rect(ctx, 8, 1, 4, 3, INK);
  ctx.fillStyle = BRASS; ctx.beginPath(); ctx.moveTo(6, 4); ctx.lineTo(14, 4); ctx.lineTo(17, 17); ctx.lineTo(3, 17); ctx.closePath(); ctx.fill();
  rect(ctx, 2, 17, 16, 3, INK); rect(ctx, 5, 15, 10, 2, '#e3be74');
  const swing = Math.round(Math.sin(tick * 0.3) * 3);
  line(ctx, [[10, 8], [10 + swing, 19]], INK, 2); circle(ctx, 10 + swing, 20, 2, RED);
  const ring = 5 + (tick % 6); ctx.strokeStyle = 'rgba(237,230,216,0.55)'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.arc(10, 11, ring, -0.7, 0.7); ctx.stroke();
}
function drawNullOrchard(ctx, tick) {
  rect(ctx, 3, 16, 15, 6, INK); rect(ctx, 5, 17, 11, 2, '#52687a');
  for (let i = 0; i < 4; i += 1) {
    const x = 5 + i * 4, sway = Math.round(Math.sin(tick * 0.2 + i) * 2);
    line(ctx, [[x, 16], [x + sway, 5 + i]], '#52687a', 2);
    circle(ctx, x + sway, 5 + i, 3, BONE); circle(ctx, x + sway, 5 + i, 2, INK);
  }
  if (tick % 4 < 2) rect(ctx, 1, 11, 17, 2, 'rgba(27,24,29,0.75)');
}
function drawRedDocket(ctx, tick) {
  rect(ctx, 4, 2, 13, 19, INK); rect(ctx, 5, 3, 11, 17, BONE);
  rect(ctx, 2, 6, 3, 13, '#b9b1a4'); rect(ctx, 7, 6, 7, 1, INK); rect(ctx, 7, 9, 6, 1, INK);
  const stamp = tick % 8 < 4 ? 0 : 2;
  rect(ctx, 10, 12 + stamp, 5, 4, RED); rect(ctx, 11, 11 + stamp, 3, 1, BONE);
  line(ctx, [[5, 20], [2, 23]], INK, 2); line(ctx, [[16, 20], [18, 23]], INK, 2);
}
function drawCinderSaint(ctx, tick) {
  const halo = 8 + Math.round(Math.sin(tick * 0.25));
  ctx.strokeStyle = BRASS; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(10, 9, halo, 0, Math.PI * 2); ctx.stroke();
  circle(ctx, 10, 8, 5, INK); circle(ctx, 10, 8, 3, BONE);
  ctx.fillStyle = '#5e2f24'; ctx.beginPath(); ctx.moveTo(5, 12); ctx.lineTo(15, 12); ctx.lineTo(17, 22); ctx.lineTo(3, 22); ctx.closePath(); ctx.fill();
  rect(ctx, 7, 14, 6, 5, BONE); rect(ctx, 8, 7, 1, 1, RED); rect(ctx, 11, 7, 1, 1, RED);
  for (let i = 0; i < 5; i += 1) rect(ctx, (i * 5 + tick) % 22, 22 - ((i * 4 + tick) % 20), 1, 1, i % 2 ? BRASS : RED);
}

const DRAWERS = { wirewight: drawWirewight, inkmoth: drawInkmoth, saintbell: drawSaintbell, nullorchard: drawNullOrchard, reddocket: drawRedDocket, cindersaint: drawCinderSaint };

export function drawOriginalAnomalySprite(ctx, sprite, ox = 38, oy = 19, tick = 0) {
  const draw = DRAWERS[sprite];
  if (!draw) return false;
  ctx.save();
  ctx.translate(Math.round(ox), Math.round(oy));
  draw(ctx, tick);
  ctx.restore();
  return true;
}
