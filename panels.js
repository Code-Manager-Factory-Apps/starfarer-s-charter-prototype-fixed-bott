import { save } from './state.js';
import { AudioSys } from './audio.js';

const byId = (id) => document.getElementById(id);

function setText(id, value) {
  const el = byId(id);
  if (el) el.textContent = String(value);
}

function setBar(id, value, max) {
  const el = byId(id);
  if (!el) return;
  const pct = max > 0 ? Math.max(0, Math.min(100, (value / max) * 100)) : 0;
  el.style.width = `${pct}%`;
}

function renderFleet(g) {
  const list = byId('fleetList');
  if (!list) return;
  list.replaceChildren();
  const ships = Array.isArray(g.s.fleet) ? g.s.fleet : [];
  ships.forEach((ship, index) => {
    const row = document.createElement('div');
    row.className = 'card';
    const head = document.createElement('div');
    head.className = 'card-row';
    const name = document.createElement('strong');
    name.textContent = ship.name || `Escort ${index + 1}`;
    const role = document.createElement('span');
    role.className = 'panel-sub';
    role.textContent = ship.role || (index === 0 ? 'Flagship' : 'Escort');
    head.append(name, role);
    const stats = document.createElement('div');
    stats.style.cssText = 'font-size:12px;color:var(--muted);margin-top:7px';
    const hull = Math.max(0, Number(ship.hull) || 0);
    const maxHull = Math.max(1, Number(ship.maxHull) || 1);
    stats.textContent = `Hull ${hull}/${maxHull}  ·  Firepower ${Number(ship.guns) || 0}`;
    row.append(head, stats);
    list.append(row);
  });
  if (!ships.length) {
    const empty = document.createElement('div');
    empty.className = 'card';
    empty.textContent = 'No ships are currently assigned to your charter.';
    list.append(empty);
  }
  const line = byId('btnFormLine');
  const wedge = byId('btnFormWedge');
  line?.classList.toggle('active', g.s.formation === 'line');
  wedge?.classList.toggle('active', g.s.formation !== 'line');
  setText('fleetHeaderTitle', `Fleet ${ships.length}/3`);
}

function renderLog(g) {
  const list = byId('logList');
  if (!list) return;
  list.replaceChildren();
  const entries = Array.isArray(g.s.log) ? g.s.log : [];
  if (!entries.length) {
    const empty = document.createElement('div');
    empty.className = 'card';
    empty.style.cssText = 'color:var(--muted);line-height:1.55';
    empty.textContent = 'Your log is quiet for now. Promises, favors, contracts, and discoveries will be recorded here.';
    list.append(empty);
    return;
  }
  entries.slice().reverse().forEach((entry) => {
    const card = document.createElement('div');
    card.className = 'card';
    card.style.cssText = 'line-height:1.5;color:#d5e2f7';
    card.textContent = entry;
    list.append(card);
  });
}

function bindClick(id, handler) {
  byId(id)?.addEventListener('click', handler);
}

export function bindPanels(g) {
  bindClick('btnCloseFleet', () => g.open(''));
  bindClick('btnFormLine', () => {
    g.s.formation = 'line';
    save(g.s);
    renderFleet(g);
  });
  bindClick('btnFormWedge', () => {
    g.s.formation = 'wedge';
    save(g.s);
    renderFleet(g);
  });
  bindClick('btnFleet', () => renderFleet(g));
  bindClick('btnMenuHowTo', () => g.open('Intro'));
  bindClick('btnCloseIntro', () => {
    g.s.seenIntro = true;
    save(g.s);
  });
  bindClick('btnLog', () => renderLog(g));
}

export function hud(g) {
  const s = g.s;
  const fleetSize = Array.isArray(s.fleet) ? s.fleet.length : 0;
  setText('hudCredits', Math.floor(s.credits));
  setText('hudGlory', Math.floor(s.glory));
  setText('hudFleetCount', `Fleet ${fleetSize}/3`);
  setText('fleetHeaderTitle', `Fleet ${fleetSize}/3`);

  const hull = Math.max(0, Math.floor(s.hull));
  const shield = Math.max(0, Math.floor(s.shield));
  setText('hudHullNum', hull);
  setText('hudShieldNum', shield);
  setBar('hudHullBar', hull, s.maxHull);
  setBar('hudShieldBar', shield, s.maxShield);
  const speed = Math.hypot(Number(s.vx) || 0, Number(s.vy) || 0);
  setText('hudSpeed', Math.round(speed));

  const battle = g.r.battle;
  const fighting = Boolean(battle?.active);
  const resultPending = Boolean(battle?.pendingResult);
  const land = byId('btnLand');
  if (land) {
    const canLand = Boolean(g.r.nearPlanet) && !fighting && !resultPending && !g.modal;
    land.disabled = !canLand;
    land.setAttribute('aria-label', canLand ? `Land at ${g.r.nearPlanet.name}` : 'Land, approach a planet');
    land.title = canLand ? `Land at ${g.r.nearPlanet.name}` : fighting ? 'Landing unavailable during combat' : 'Approach a planet to land';
  }

  const banner = byId('battleBanner');
  banner?.classList.toggle('active', fighting);
  const enemies = battle?.enemies?.length || 0;
  setText('battleStatusText', fighting ? `⚔ Skirmish: ${enemies} Raider${enemies === 1 ? '' : 's'}` : 'Skirmish clear');
  const engage = byId('btnStartSkirmish');
  if (engage) engage.style.display = !g.modal && !fighting && !resultPending && Boolean(g.r.nearSkirmish) ? '' : 'none';

  const target = battle?.enemies?.find((enemy) => enemy.id === battle.targetId);
  const targetInfo = byId('hudTargetInfo');
  if (targetInfo) targetInfo.textContent = target ? `LOCK ${target.name || 'Raider'} · ${Math.max(0, Math.ceil(target.hull))} HULL` : fighting ? 'Tap raider to target' : 'Stick / WASD';
  const sound = byId('btnMenuSound');
  if (sound) sound.textContent = `Sound: ${AudioSys.muted ? 'OFF' : 'ON'}`;
}
