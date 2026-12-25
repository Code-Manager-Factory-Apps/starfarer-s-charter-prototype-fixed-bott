import { PLANETS, JUMP_GATE, SKIRMISH_MARKER, MARKERS } from './state.js';

const canvas = document.getElementById('gameCanvas');
const ctx = canvas ? canvas.getContext('2d') : null;
const scannerCanvas = document.getElementById('scannerCanvas');
const sctx = scannerCanvas ? scannerCanvas.getContext('2d') : null;

let viewW = window.innerWidth;
let viewH = window.innerHeight;
let dpr = Math.min(window.devicePixelRatio || 1, 2);

const MARKER_STYLES = {
  distress: { color: '#fb923c', labelColor: '#fed7aa', scannerColor: '#fb923c' },
  trader: { color: '#34d399', labelColor: '#a7f3d0', scannerColor: '#34d399' },
  derelict: { color: '#38bdf8', labelColor: '#bae6fd', scannerColor: '#38bdf8' }
};

/**
 * Synchronize main canvas backing buffer and CSS viewport dimensions.
 */
function resize() {
  viewW = window.innerWidth;
  viewH = window.innerHeight;
  dpr = Math.min(window.devicePixelRatio || 1, 2);
  if (!canvas) return;
  canvas.width = Math.floor(viewW * dpr);
  canvas.height = Math.floor(viewH * dpr);
}

window.addEventListener('resize', resize);
resize();

/**
 * Check whether an event marker has already been resolved.
 * @param {object} s - Persistent game state.
 * @param {string} id - Marker id.
 * @returns {boolean}
 */
function isMarkerResolved(s, id) {
  return Boolean(s && s.progress && s.progress[id] > 0);
}

/**
 * Draw a fighter silhouette with hull, cockpit, and thrust-reactive plume.
 */
function drawFighter(x, y, angle, fill, trim, scale = 1, thrust = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(scale, scale);

  // Thruster glow scales with active thrust
  const t = Math.max(0, Math.min(1, thrust));
  if (t > 0.04) {
    const flameLen = 16 + t * 12 + Math.random() * (2 + t * 4);
    ctx.fillStyle = `rgba(56, 189, 248, ${0.35 + t * 0.45})`;
    ctx.beginPath();
    ctx.moveTo(-11, -4.5);
    ctx.lineTo(-flameLen, 0);
    ctx.lineTo(-11, 4.5);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = 'rgba(224, 242, 254, 0.8)';
    ctx.beginPath();
    ctx.moveTo(-11, -2);
    ctx.lineTo(-(12 + t * 8), 0);
    ctx.lineTo(-11, 2);
    ctx.closePath();
    ctx.fill();
  } else {
    // Subtle idle pilot glow
    ctx.fillStyle = 'rgba(56, 189, 248, 0.28)';
    ctx.beginPath();
    ctx.moveTo(-11, -3);
    ctx.lineTo(-15 - Math.random() * 2, 0);
    ctx.lineTo(-11, 3);
    ctx.closePath();
    ctx.fill();
  }

  // Hull
  ctx.fillStyle = fill;
  ctx.strokeStyle = trim;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(18, 0);
  ctx.lineTo(-10, -12);
  ctx.lineTo(-6, 0);
  ctx.lineTo(-10, 12);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Cockpit
  ctx.fillStyle = '#e0f2fe';
  ctx.beginPath();
  ctx.ellipse(4, 0, 5, 2.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/**
 * Draw a distinct procedural signal for an unresolved space event marker.
 */
function drawEventMarker(m, now) {
  const style = MARKER_STYLES[m.id] || {
    color: '#e2e8f0',
    labelColor: '#f1f5f9',
    scannerColor: '#e2e8f0'
  };
  const pulse = 0.5 + 0.5 * Math.sin(now * 0.0045 + m.x * 0.01);

  ctx.save();
  ctx.translate(m.x, m.y);

  // Expanding signal ring
  ctx.strokeStyle = style.color;
  ctx.globalAlpha = 0.25 + 0.45 * (1 - pulse);
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(0, 0, 14 + pulse * 14, 0, Math.PI * 2);
  ctx.stroke();
  ctx.globalAlpha = 1;

  if (m.id === 'distress') {
    // Rotating SOS diamond beacon
    ctx.save();
    ctx.rotate(now * 0.0012);
    ctx.strokeStyle = style.color;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(0, -12);
    ctx.lineTo(12, 0);
    ctx.lineTo(0, 12);
    ctx.lineTo(-12, 0);
    ctx.closePath();
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = pulse > 0.45 ? '#fb923c' : '#fef3c7';
    ctx.beginPath();
    ctx.arc(0, 0, 3.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (m.id === 'trader') {
    // Paired hail brackets & green transponder core
    ctx.strokeStyle = style.color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 11, -0.75, 0.75);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, 11, Math.PI - 0.75, Math.PI + 0.75);
    ctx.stroke();

    ctx.fillStyle = style.color;
    ctx.beginPath();
    ctx.moveTo(6, 0);
    ctx.lineTo(-4, -5);
    ctx.lineTo(-4, 5);
    ctx.closePath();
    ctx.fill();
  } else if (m.id === 'derelict') {
    // Drifting broken hull & salvage ping
    ctx.save();
    ctx.rotate(0.45 + Math.sin(now * 0.0006) * 0.15);
    ctx.fillStyle = 'rgba(56, 189, 248, 0.18)';
    ctx.strokeStyle = style.color;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-10, -5);
    ctx.lineTo(8, -7);
    ctx.lineTo(11, 2);
    ctx.lineTo(-2, 7);
    ctx.lineTo(-11, 3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = '#bae6fd';
    ctx.beginPath();
    ctx.arc(0, 0, 2.5, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.strokeStyle = style.color;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(0, 0, 11, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.fillStyle = style.labelColor;
  ctx.font = '700 11px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(m.name, 0, 32);
  ctx.restore();
}

/**
 * Render the circular 96x96 sector scanner in the top-right HUD.
 */
function renderScanner(s, r, now) {
  if (!sctx) return;
  sctx.clearRect(0, 0, 96, 96);
  const cx = 48;
  const cy = 48;
  const rad = 44;
  const range = 1100;

  // Mid-range ring
  sctx.strokeStyle = 'rgba(45, 212, 191, 0.22)';
  sctx.lineWidth = 1;
  sctx.beginPath();
  sctx.arc(cx, cy, 22, 0, Math.PI * 2);
  sctx.stroke();

  function plot(wx, wy, color, size) {
    let dx = ((wx - s.x) / range) * rad;
    let dy = ((wy - s.y) / range) * rad;
    const d = Math.hypot(dx, dy);
    if (d > rad - 3) {
      dx = (dx / d) * (rad - 3);
      dy = (dy / d) * (rad - 3);
    }
    sctx.fillStyle = color;
    sctx.beginPath();
    sctx.arc(cx + dx, cy + dy, size, 0, Math.PI * 2);
    sctx.fill();
  }

  for (const p of PLANETS) plot(p.x, p.y, p.color, 3.2);
  plot(JUMP_GATE.x, JUMP_GATE.y, '#a78bfa', 2.8);
  plot(SKIRMISH_MARKER.x, SKIRMISH_MARKER.y, '#f43f5e', 2.8);

  // Unused event markers (vanish once resolved)
  const pulseSize = 2.4 + 0.5 * Math.sin(now * 0.006);
  for (const m of MARKERS || []) {
    if (isMarkerResolved(s, m.id)) continue;
    const style = MARKER_STYLES[m.id];
    plot(m.x, m.y, style ? style.scannerColor : '#e2e8f0', pulseSize);
  }

  const enemies = (r.battle && r.battle.enemies) || [];
  for (const en of enemies) plot(en.x, en.y, '#fb7185', 2.5);
  for (const esc of r.escortsRuntime || []) plot(esc.x, esc.y, '#5eead4', 2);

  // Player center dot
  sctx.fillStyle = '#fff';
  sctx.beginPath();
  sctx.arc(cx, cy, 2.5, 0, Math.PI * 2);
  sctx.fill();
}

/**
 * Draw the complete space scene and sector scanner for the current frame.
 * @param {object} g - Shared game context { s, r, input, modal, ... }.
 */
export function draw(g) {
  if (!ctx || !g || !g.s || !g.r) return;
  if (viewW !== window.innerWidth || viewH !== window.innerHeight) {
    resize();
  }

  const { s, r } = g;
  const now = performance.now();

  ctx.save();
  ctx.scale(dpr, dpr);

  // Deep space background
  ctx.fillStyle = '#050811';
  ctx.fillRect(0, 0, viewW, viewH);

  // Subtle nebula glow
  const neb = ctx.createRadialGradient(
    viewW * 0.35,
    viewH * 0.3,
    20,
    viewW * 0.35,
    viewH * 0.3,
    viewW * 0.9
  );
  neb.addColorStop(0, 'rgba(14, 116, 144, 0.14)');
  neb.addColorStop(1, 'rgba(5, 8, 17, 0)');
  ctx.fillStyle = neb;
  ctx.fillRect(0, 0, viewW, viewH);

  const camX = s.x - viewW / 2;
  const camY = s.y - viewH / 2;

  // Parallax stars
  for (const st of r.stars || []) {
    const sx = ((st.x - s.x * st.depth) % (viewW + 200) + (viewW + 200)) % (viewW + 200) - 100;
    const sy = ((st.y - s.y * st.depth) % (viewH + 200) + (viewH + 200)) % (viewH + 200) - 100;
    ctx.fillStyle = `rgba(226, 238, 255, ${st.alpha})`;
    ctx.fillRect(sx, sy, st.size, st.size);
  }

  ctx.save();
  ctx.translate(-camX, -camY);

  // Jump Gate
  ctx.save();
  ctx.translate(JUMP_GATE.x, JUMP_GATE.y);
  ctx.strokeStyle = 'rgba(167, 139, 250, 0.75)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(0, 0, JUMP_GATE.r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = 'rgba(139, 92, 246, 0.16)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(196, 181, 253, 0.35)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(0, 0, JUMP_GATE.r - 8, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#c4b5fd';
  ctx.font = '700 11px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(JUMP_GATE.name, 0, JUMP_GATE.r + 16);
  ctx.restore();

  // Skirmish Marker
  ctx.save();
  ctx.translate(SKIRMISH_MARKER.x, SKIRMISH_MARKER.y);
  const pulse = 1 + Math.sin(now * 0.005) * 0.08;
  ctx.strokeStyle = 'rgba(244, 63, 94, 0.8)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, SKIRMISH_MARKER.r * pulse, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#fda4af';
  ctx.font = '700 11px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('⚔ ' + SKIRMISH_MARKER.name, 0, SKIRMISH_MARKER.r + 16);
  ctx.restore();

  // Unused space event markers
  for (const m of MARKERS || []) {
    if (isMarkerResolved(s, m.id)) continue;
    drawEventMarker(m, now);
  }

  // Planets
  for (const p of PLANETS) {
    ctx.save();
    ctx.translate(p.x, p.y);
    const grad = ctx.createRadialGradient(-p.r * 0.3, -p.r * 0.3, p.r * 0.15, 0, 0, p.r);
    grad.addColorStop(0, p.ring);
    grad.addColorStop(1, p.color);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, p.r, 0, Math.PI * 2);
    ctx.fill();

    // Orbit ring
    const isNear = r.nearPlanet && r.nearPlanet.id === p.id;
    ctx.strokeStyle = isNear ? 'rgba(255, 255, 255, 0.38)' : 'rgba(255, 255, 255, 0.16)';
    ctx.lineWidth = isNear ? 2 : 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, p.r + 18, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(p.name, 0, p.r + 32);
    ctx.restore();
  }

  // Asteroids
  for (const ast of r.asteroids || []) {
    ctx.save();
    ctx.translate(ast.x, ast.y);
    ctx.rotate(ast.rot);
    ctx.fillStyle = '#334155';
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ast.pts.forEach((pt, idx) => (idx === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y)));
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Escorts
  for (const esc of r.escortsRuntime || []) {
    const escThrust = Math.min(1, Math.hypot(esc.vx || 0, esc.vy || 0) / 160);
    drawFighter(esc.x, esc.y, esc.angle, '#0d9488', '#5eead4', 0.78, escThrust);
  }

  // Flagship
  drawFighter(s.x, s.y, s.angle, '#0284c7', '#7dd3fc', 1, r.thrust || 0);

  // Enemies
  const battle = r.battle || { enemies: [], targetId: null, lasers: [], sparks: [] };
  for (const en of battle.enemies || []) {
    if (en.id === battle.targetId) {
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(en.x, en.y, 24, 0, Math.PI * 2);
      ctx.stroke();
    }
    drawFighter(en.x, en.y, en.angle, '#be123c', '#fda4af', 0.92, 0.65);

    // Enemy hull bar
    const bw = 38;
    const pct = Math.max(0, en.hull / en.maxHull);
    ctx.fillStyle = 'rgba(0,0,0,0.65)';
    ctx.fillRect(en.x - bw / 2, en.y - 28, bw, 5);
    ctx.fillStyle = '#f43f5e';
    ctx.fillRect(en.x - bw / 2, en.y - 28, bw * pct, 5);
  }

  // Lasers
  for (const l of battle.lasers || []) {
    ctx.strokeStyle = l.color;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(l.x, l.y);
    ctx.lineTo(l.x - l.vx * 0.03, l.y - l.vy * 0.03);
    ctx.stroke();
  }

  // Sparks
  for (const sp of battle.sparks || []) {
    ctx.fillStyle = sp.color;
    ctx.globalAlpha = Math.max(0, sp.life * 3);
    ctx.fillRect(sp.x - 1.5, sp.y - 1.5, 3, 3);
    ctx.globalAlpha = 1;
  }

  ctx.restore();
  ctx.restore();

  renderScanner(s, r, now);
}
