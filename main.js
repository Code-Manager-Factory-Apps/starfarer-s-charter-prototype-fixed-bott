import { load, save, reset, runtime } from './state.js';
import { AudioSys } from './audio.js';
import { step, sync, spawn, retreat, target } from './engine.js';
import { draw } from './render.js';
import { bindControls, clear } from './controls.js';
import { bindVisits, visit } from './visits.js';
import { bindPanels, hud } from './panels.js';

const g = {
  s: load(),
  r: runtime(),
  input: { x: 0, y: 0, turn: 0, thrust: 0, fire: false },
  modal: '',
  open(id) {
    const suffixes = ['Intro', 'Menu', 'Planet', 'Fleet', 'Result', 'Log'];
    const next = id || '';
    this.modal = next;
    for (const suffix of suffixes) {
      document.getElementById(`overlay${suffix}`)?.classList.toggle('open', next === suffix);
    }
    this.input.x = 0;
    this.input.y = 0;
    this.input.turn = 0;
    this.input.thrust = 0;
    this.input.fire = false;
    clear(this);
    AudioSys.setEngine(0);
  },
  toast(text) {
    const el = document.getElementById('toast');
    if (!el) return;
    el.textContent = text;
    el.classList.add('show');
    clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => el.classList.remove('show'), 1900);
  },
  act(cmd, arg) {
    if (cmd === 'menu') return this.open(this.modal === 'Menu' ? '' : 'Menu');
    if (cmd === 'fleet') {
      if (!this.modal) this.open('Fleet');
      return;
    }
    if (cmd === 'land') {
      if (this.modal || this.r.battle?.active || !this.r.nearPlanet) return;
      visit(this, this.r.nearPlanet.id);
      return;
    }
    if (cmd === 'battle') {
      if (this.modal || this.r.battle?.active || this.r.battle?.pendingResult) return;
      spawn(this, { x: this.s.x, y: this.s.y });
      return;
    }
    if (cmd === 'retreat') {
      if (this.modal || !this.r.battle?.active) return;
      retreat(this);
      return;
    }
    if (cmd === 'target') {
      if (this.modal || !Array.isArray(arg) || this.r.battle?.pendingResult) return;
      target(this, arg[0], arg[1]);
    }
  }
};

AudioSys.muted = !!g.s.muted;
bindControls(g);
bindVisits(g);
bindPanels(g);
sync(g);
if (g.s.pending?.id) visit(g, g.s.pending.id);
else if (!g.s.seenIntro) g.open('Intro');

const unlockAudio = () => {
  AudioSys.init();
  AudioSys.muted = !!g.s.muted;
  save(g.s);
};
window.addEventListener('pointerdown', unlockAudio, { once: true, passive: true });
window.addEventListener('keydown', unlockAudio, { once: true });

document.getElementById('btnMenu')?.addEventListener('click', () => g.act('menu'));
document.getElementById('btnFleet')?.addEventListener('click', () => g.act('fleet'));
document.getElementById('btnLand')?.addEventListener('click', () => g.act('land'));
document.getElementById('btnStartSkirmish')?.addEventListener('click', () => g.act('battle'));
document.getElementById('btnRetreat')?.addEventListener('click', () => g.act('retreat'));
document.getElementById('btnStartFlight')?.addEventListener('click', () => {
  g.s.seenIntro = true;
  save(g.s);
  g.open('');
});
document.getElementById('btnCloseIntro')?.addEventListener('click', () => g.open(''));
document.getElementById('btnResumeMenu')?.addEventListener('click', () => g.open(''));
document.getElementById('btnMenuResume')?.addEventListener('click', () => g.open(''));
document.getElementById('btnMenuBattle')?.addEventListener('click', () => {
  g.open('');
  g.act('battle');
});
document.getElementById('btnMenuSound')?.addEventListener('click', () => {
  AudioSys.muted = !AudioSys.muted;
  g.s.muted = AudioSys.muted;
  save(g.s);
  hud(g);
});
document.getElementById('btnMenuNewGame')?.addEventListener('click', reset);
document.getElementById('btnLog')?.addEventListener('click', () => g.open('Log'));
document.getElementById('btnCloseLog')?.addEventListener('click', () => g.open(''));
document.getElementById('btnResultContinue')?.addEventListener('click', () => {
  g.r.battle.pendingResult = null;
  g.open('');
  save(g.s);
});
document.getElementById('btnUndock')?.addEventListener('click', () => g.open(''));

document.addEventListener('click', (event) => {
  const canvas = event.target.closest?.('#gameCanvas');
  if (!canvas || !g.r.battle?.active || g.modal) return;
  g.act('target', [event.clientX, event.clientY]);
});

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.04, Math.max(0, (now - last) / 1000));
  last = now;
  if (!g.modal) step(g, dt);
  draw(g);
  hud(g);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
