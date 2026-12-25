import { save, PLANETS, JUMP_GATE, SKIRMISH_MARKER, WORLD_RADIUS, MARKERS } from './state.js';
import { AudioSys } from './audio.js';
import { visit } from './visits.js';

const TAU = Math.PI * 2;
const wrapAngle = (angle) => ((angle + Math.PI) % TAU + TAU) % TAU - Math.PI;
const distance = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);
const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));

function play(method, ...args) {
  if (typeof AudioSys?.[method] === 'function') AudioSys[method](...args);
}

function ensureRuntime(g) {
  const r = g.r;
  if (!r.battle) r.battle = { active: false, enemies: [], targetId: null, lasers: [], sparks: [], pendingResult: null };
  const b = r.battle;
  b.enemies ||= [];
  b.lasers ||= [];
  b.sparks ||= [];
  if (!Array.isArray(r.escortsRuntime)) r.escortsRuntime = [];
  if (r._engineSaveTimer == null) r._engineSaveTimer = 0;
  if (r._flagshipFireCd == null) r._flagshipFireCd = 0;
  return b;
}

export function sync(g) {
  ensureRuntime(g);
  const count = Math.max(0, (g.s.fleet?.length || 1) - 1);
  const escorts = g.r.escortsRuntime;
  while (escorts.length < count) {
    escorts.push({ x: g.s.x - 42, y: g.s.y + 42, vx: 0, vy: 0, angle: g.s.angle, fireCd: 0.3 });
  }
  escorts.length = count;
}

export function spawn(g, nearPlayer = false) {
  const b = ensureRuntime(g);
  if (b.active || b.pendingResult) return false;
  b.active = true;
  b.lasers.length = 0;
  b.enemies = [0, 1].map((idx) => {
    const ang = (idx === 0 ? -0.6 : 0.6) + Math.random() * 0.4;
    const d = nearPlayer ? 230 : 260;
    return {
      id: `raider_${idx}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      name: idx === 0 ? 'Ash-Fang Raider' : 'Ash-Fang Striker',
      x: g.s.x + Math.cos(ang) * d, y: g.s.y + Math.sin(ang) * d,
      vx: 0, vy: 0, angle: ang + Math.PI, hull: 65, maxHull: 65,
      fireCd: 0.8 + idx * 0.4
    };
  });
  b.targetId = b.enemies[0].id;
  play('playHit');
  g.toast?.('2 Raider craft inbound! Tap an enemy to target.');
  return true;
}

export function retreat(g) {
  const b = ensureRuntime(g);
  b.active = false;
  b.enemies = [];
  b.targetId = null;
  b.lasers = [];
  const d = distance(g.s.x, g.s.y, SKIRMISH_MARKER.x, SKIRMISH_MARKER.y) || 1;
  if (d < 150) {
    g.s.x = SKIRMISH_MARKER.x + (g.s.x - SKIRMISH_MARKER.x) / d * 185;
    g.s.y = SKIRMISH_MARKER.y + (g.s.y - SKIRMISH_MARKER.y) / d * 185;
  }
  g.toast?.('Disengaged from skirmish.');
}

export function target(g, clientX, clientY) {
  const b = ensureRuntime(g);
  if (!b.active || !b.enemies.length) return false;
  const x = g.s.x + clientX - window.innerWidth / 2;
  const y = g.s.y + clientY - window.innerHeight / 2;
  let best = null;
  let bestD = 44;
  for (const enemy of b.enemies) {
    const d = distance(x, y, enemy.x, enemy.y);
    if (d < bestD) { bestD = d; best = enemy; }
  }
  if (!best) return false;
  b.targetId = best.id;
  g.toast?.(`Target locked: ${best.name}`);
  return true;
}

function fireLaser(b, x, y, tx, ty, color, damage, team, targetId = null) {
  const angle = Math.atan2(ty - y, tx - x);
  b.lasers.push({ x, y, vx: Math.cos(angle) * 560, vy: Math.sin(angle) * 560, color, dmg: damage, team, targetId, life: 0.75 });
}

function sparks(b, x, y, color) {
  for (let i = 0; i < 6; i++) {
    const a = Math.random() * TAU;
    const speed = 40 + Math.random() * 90;
    b.sparks.push({ x, y, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, color, life: 0.28 });
  }
}

function updateBattle(g, dt, b) {
  const s = g.s;
  let targetEnemy = b.enemies.find((e) => e.id === b.targetId) || b.enemies[0];
  if (targetEnemy) b.targetId = targetEnemy.id;

  g.r._flagshipFireCd = Math.max(0, g.r._flagshipFireCd - dt);
  const fireRequested = !!g.input.fire;
  if (fireRequested) g.input.fire = false;
  if (targetEnemy && fireRequested && g.r._flagshipFireCd <= 0) {
    const d = distance(targetEnemy.x, targetEnemy.y, s.x, s.y);
    if (d < 360) {
      g.r._flagshipFireCd = 0.42;
      fireLaser(b, s.x, s.y, targetEnemy.x, targetEnemy.y, '#38bdf8', s.fleet?.[0]?.guns ?? 14, 'player', targetEnemy.id);
      play('playLaser');
    }
  }

  g.r.escortsRuntime.forEach((esc, idx) => {
    esc.fireCd -= dt;
    if (targetEnemy && esc.fireCd <= 0 && distance(targetEnemy.x, targetEnemy.y, esc.x, esc.y) < 340) {
      esc.fireCd = 0.58;
      fireLaser(b, esc.x, esc.y, targetEnemy.x, targetEnemy.y, '#2dd4bf', s.fleet?.[idx + 1]?.guns ?? 10, 'player', targetEnemy.id);
    }
  });

  for (const enemy of b.enemies) {
    const dx = s.x - enemy.x;
    const dy = s.y - enemy.y;
    const d = Math.hypot(dx, dy) || 1;
    enemy.angle = Math.atan2(dy, dx);
    const orbitSpeed = d > 170 ? 115 : -35;
    enemy.x += (dx / d * orbitSpeed - dy / d * 65) * dt;
    enemy.y += (dy / d * orbitSpeed + dx / d * 65) * dt;
    enemy.fireCd -= dt;
    if (enemy.fireCd <= 0 && d < 320) {
      enemy.fireCd = 1.25;
      fireLaser(b, enemy.x, enemy.y, s.x, s.y, '#f43f5e', 8, 'enemy');
    }
  }

  for (let i = b.lasers.length - 1; i >= 0; i--) {
    const laser = b.lasers[i];
    laser.x += laser.vx * dt;
    laser.y += laser.vy * dt;
    laser.life -= dt;
    let hit = false;
    if (laser.team === 'player') {
      const candidates = laser.targetId ? b.enemies.filter((e) => e.id === laser.targetId) : b.enemies;
      for (const enemy of candidates) {
        if (distance(enemy.x, enemy.y, laser.x, laser.y) < 22) {
          enemy.hull -= laser.dmg;
          hit = true;
          sparks(b, laser.x, laser.y, laser.color);
          play('playHit');
          break;
        }
      }
    } else if (distance(s.x, s.y, laser.x, laser.y) < 20) {
      if (s.shield > 0) s.shield = Math.max(0, s.shield - laser.dmg);
      else s.hull = Math.max(10, s.hull - laser.dmg * 0.7);
      hit = true;
      sparks(b, laser.x, laser.y, '#fb7185');
    }
    if (hit || laser.life <= 0) b.lasers.splice(i, 1);
  }

  b.enemies = b.enemies.filter((enemy) => enemy.hull > 0);
  if (b.enemies.length === 0) finishVictory(g, b);
}

function finishVictory(g, b) {
  if (b.pendingResult) return;
  b.active = false;
  b.lasers.length = 0;
  const rewardCr = 85 + (g.s.flags?.bounty ? 40 : 0);
  const rewardGl = 25;
  g.s.credits += rewardCr;
  g.s.glory += rewardGl;
  g.s.skirmishesWon = (g.s.skirmishesWon || 0) + 1;
  if (g.s.flags?.bounty) {
    g.s.flags.bounty = false;
    g.s.log?.push?.('Bounty collected after the Ash-Fang skirmish.');
  }
  b.pendingResult = { rewardCr, rewardGl };
  play('playChime');
  const title = document.getElementById('resultTitle');
  const prose = document.getElementById('resultProse');
  if (title) title.textContent = 'Skirmish Victory';
  if (prose) prose.innerHTML = `Both Ash-Fang raiders break apart in bright plasma arcs. The Vela Reach charter office wires your bounty immediately.<br><span class="delta-tag">+${rewardCr} Credits · +${rewardGl} Glory</span>`;
  save(g.s);
  g.open?.('Result');
}

export function step(g, dt) {
  const b = ensureRuntime(g);
  const s = g.s;
  dt = clamp(Number(dt) || 0, 0, 0.04);
  if (g.modal) {
    play('setEngine', 0);
    return;
  }
  sync(g);

  const input = g.input || {};
  const keysTurn = clamp(input.turn || 0, -1, 1);
  const stickMag = Math.min(1, Math.hypot(input.x || 0, input.y || 0));
  let thrust = clamp(input.thrust || 0, -0.45, 1);
  if (stickMag > 0.1) {
    const desired = Math.atan2(input.y, input.x);
    s.angle += clamp(wrapAngle(desired - s.angle), -Math.PI * dt, Math.PI * dt);
    thrust = Math.max(thrust, clamp((stickMag - 0.1) / 0.75, 0, 1));
  }
  s.angle += keysTurn * Math.PI * dt;
  const accel = 190;
  const maxSpeed = 245;
  s.vx += Math.cos(s.angle) * accel * thrust * dt;
  s.vy += Math.sin(s.angle) * accel * thrust * dt;
  const drag = Math.pow(0.45, dt);
  s.vx *= drag;
  s.vy *= drag;
  const speed = Math.hypot(s.vx, s.vy);
  if (speed > maxSpeed) { s.vx *= maxSpeed / speed; s.vy *= maxSpeed / speed; }
  s.x += s.vx * dt;
  s.y += s.vy * dt;
  const fromOrigin = Math.hypot(s.x, s.y);
  if (fromOrigin > WORLD_RADIUS) {
    const push = (fromOrigin - WORLD_RADIUS) * 2.2 * dt;
    s.vx -= s.x / fromOrigin * push;
    s.vy -= s.y / fromOrigin * push;
  }

  play('setEngine', Math.abs(thrust));
  if (!b.active && s.shield < s.maxShield) s.shield = Math.min(s.maxShield, s.shield + 4 * dt);
  for (const ast of g.r.asteroids || []) {
    ast.x += ast.vx * dt; ast.y += ast.vy * dt; ast.rot += ast.vrot * dt;
    if (ast.x > WORLD_RADIUS) ast.x = -WORLD_RADIUS;
    if (ast.x < -WORLD_RADIUS) ast.x = WORLD_RADIUS;
    if (ast.y > WORLD_RADIUS) ast.y = -WORLD_RADIUS;
    if (ast.y < -WORLD_RADIUS) ast.y = WORLD_RADIUS;
  }

  g.r.nearPlanet = PLANETS.find((p) => distance(s.x, s.y, p.x, p.y) < p.r + 56) || null;
  g.r.nearSkirmish = distance(s.x, s.y, SKIRMISH_MARKER.x, SKIRMISH_MARKER.y) < 110;
  if (g.r.nearSkirmish && !b.active && !b.pendingResult) spawn(g, true);
  if (JUMP_GATE && distance(s.x, s.y, JUMP_GATE.x, JUMP_GATE.y) < JUMP_GATE.r + 56) g.r.nearGate = JUMP_GATE;
  else g.r.nearGate = null;

  for (const marker of MARKERS || []) {
    if (distance(s.x, s.y, marker.x, marker.y) < 72) {
      s.flags ||= {};
      s.flags.markers ||= {};
      if (!s.flags.markers[marker.id] && !b.active) {
        s.flags.markers[marker.id] = true;
        visit(g, marker.id);
      }
    }
  }

  g.r.escortsRuntime.forEach((esc, idx) => {
    const offX = s.formation === 'line' ? -(idx + 1) * 56 : -48 - Math.floor(idx / 2) * 32;
    const offY = s.formation === 'line' ? 0 : (idx % 2 === 0 ? 1 : -1) * 48;
    const cos = Math.cos(s.angle), sin = Math.sin(s.angle);
    const tx = s.x + offX * cos - offY * sin;
    const ty = s.y + offX * sin + offY * cos;
    esc.x += (tx - esc.x) * Math.min(1, 3.8 * dt);
    esc.y += (ty - esc.y) * Math.min(1, 3.8 * dt);
    esc.angle += wrapAngle(s.angle - esc.angle) * Math.min(1, 6 * dt);
  });

  if (b.active) updateBattle(g, dt, b);
  for (let i = b.sparks.length - 1; i >= 0; i--) {
    const spark = b.sparks[i];
    spark.x += spark.vx * dt; spark.y += spark.vy * dt; spark.life -= dt;
    if (spark.life <= 0) b.sparks.splice(i, 1);
  }
  g.r._engineSaveTimer += dt;
  if (g.r._engineSaveTimer >= 2.5) { g.r._engineSaveTimer = 0; save(s); }
}
