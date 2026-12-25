const DEAD_ZONE = 0.10;
const FULL_ZONE = 0.85;
const TAP_SLOP_PX = 10;

let padEl = null;
let nubEl = null;
let btnFireEl = null;
let btnLandEl = null;
let canvasEl = null;

let padPointerId = null;
let firePointerId = null;
let canvasTap = null;

let firePointerHeld = false;
let fireKeyHeld = false;
let firePumpRaf = 0;

const pressedKeys = new Set();

function updateKeyAxes(g) {
  const has = (...names) => names.some((n) => pressedKeys.has(n));
  g.input.turn = (has('d', 'arrowright') ? 1 : 0) - (has('a', 'arrowleft') ? 1 : 0);
  g.input.thrust = (has('w', 'arrowup') ? 1 : 0) - (has('s', 'arrowdown') ? 1 : 0);
}

function setNubOffset(nx, ny) {
  if (!nubEl) return;
  nubEl.style.setProperty('--nx', `${nx.toFixed(1)}px`);
  nubEl.style.setProperty('--ny', `${ny.toFixed(1)}px`);
}

function updatePadFromClient(g, clientX, clientY) {
  if (!padEl) return;
  const rect = padEl.getBoundingClientRect();
  const padRadius = rect.width / 2;
  if (padRadius <= 0) return;

  const cx = rect.left + padRadius;
  const cy = rect.top + rect.height / 2;
  const dx = clientX - cx;
  const dy = clientY - cy;
  const dist = Math.hypot(dx, dy);

  const nubRadius = (nubEl ? nubEl.offsetWidth : 44) / 2;
  const maxVisual = Math.max(1, padRadius - nubRadius);
  const visualScale = dist > maxVisual ? maxVisual / dist : 1;
  setNubOffset(dx * visualScale, dy * visualScale);

  const ratio = dist / padRadius;
  if (dist === 0 || ratio <= DEAD_ZONE) {
    g.input.x = 0;
    g.input.y = 0;
    return;
  }

  const mag = Math.min(1, (ratio - DEAD_ZONE) / (FULL_ZONE - DEAD_ZONE));
  g.input.x = (dx / dist) * mag;
  g.input.y = (dy / dist) * mag;
}

function clearPad(g) {
  padPointerId = null;
  if (padEl) padEl.classList.remove('active');
  setNubOffset(0, 0);
  g.input.x = 0;
  g.input.y = 0;
}

function ensureFirePump(g) {
  if (firePumpRaf) return;
  const tick = () => {
    firePumpRaf = 0;
    if ((firePointerHeld || fireKeyHeld) && !g.modal) {
      g.input.fire = true;
      firePumpRaf = requestAnimationFrame(tick);
    }
  };
  firePumpRaf = requestAnimationFrame(tick);
}

function releaseFireLatch(g) {
  if (firePointerHeld || fireKeyHeld) return;
  requestAnimationFrame(() => {
    if (!firePointerHeld && !fireKeyHeld) {
      g.input.fire = false;
    }
  });
}

function clearFire(g) {
  firePointerId = null;
  firePointerHeld = false;
  fireKeyHeld = false;
  if (firePumpRaf) {
    cancelAnimationFrame(firePumpRaf);
    firePumpRaf = 0;
  }
  if (btnFireEl) btnFireEl.classList.remove('active');
  g.input.fire = false;
}

export function clear(g) {
  clearPad(g);
  clearFire(g);
  canvasTap = null;
  pressedKeys.clear();
  g.input.turn = 0;
  g.input.thrust = 0;
}

export function bindControls(g) {
  padEl = document.getElementById('pad');
  nubEl = document.getElementById('nub');
  btnFireEl = document.getElementById('btnFire');
  btnLandEl = document.getElementById('btnLand');
  canvasEl = document.getElementById('gameCanvas');

  if (padEl) {
    padEl.addEventListener('pointerdown', (e) => {
      if (g.modal || padPointerId !== null) return;
      e.preventDefault();
      padPointerId = e.pointerId;
      try { padEl.setPointerCapture(e.pointerId); } catch {}
      padEl.classList.add('active');
      updatePadFromClient(g, e.clientX, e.clientY);
    });

    padEl.addEventListener('pointermove', (e) => {
      if (e.pointerId !== padPointerId) return;
      if (g.modal) {
        clearPad(g);
        return;
      }
      e.preventDefault();
      updatePadFromClient(g, e.clientX, e.clientY);
    });

    const onPadEnd = (e) => {
      if (e.pointerId !== padPointerId) return;
      clearPad(g);
    };
    padEl.addEventListener('pointerup', onPadEnd);
    padEl.addEventListener('pointercancel', onPadEnd);
    padEl.addEventListener('lostpointercapture', onPadEnd);
  }

  if (btnFireEl) {
    btnFireEl.addEventListener('pointerdown', (e) => {
      if (g.modal || firePointerId !== null) return;
      e.preventDefault();
      firePointerId = e.pointerId;
      try { btnFireEl.setPointerCapture(e.pointerId); } catch {}
      btnFireEl.classList.add('active');
      firePointerHeld = true;
      g.input.fire = true;
      ensureFirePump(g);
    });

    const onFireEnd = (e) => {
      if (e.pointerId !== firePointerId) return;
      firePointerId = null;
      btnFireEl.classList.remove('active');
      firePointerHeld = false;
      releaseFireLatch(g);
    };
    btnFireEl.addEventListener('pointerup', onFireEnd);
    btnFireEl.addEventListener('pointercancel', onFireEnd);
    btnFireEl.addEventListener('lostpointercapture', onFireEnd);
  }

  if (btnLandEl) {
    btnLandEl.addEventListener('click', () => {
      if (g.modal || btnLandEl.disabled) return;
      g.act('land');
    });
  }

  if (canvasEl) {
    canvasEl.addEventListener('pointerdown', (e) => {
      if (g.modal || canvasTap) return;
      canvasTap = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: false };
    });

    canvasEl.addEventListener('pointermove', (e) => {
      if (!canvasTap || e.pointerId !== canvasTap.id) return;
      if (Math.hypot(e.clientX - canvasTap.x, e.clientY - canvasTap.y) > TAP_SLOP_PX) {
        canvasTap.moved = true;
      }
    });

    canvasEl.addEventListener('pointerup', (e) => {
      if (!canvasTap || e.pointerId !== canvasTap.id) return;
      const tap = canvasTap;
      canvasTap = null;
      if (!tap.moved && !g.modal) {
        g.act('target', [e.clientX, e.clientY]);
      }
    });

    canvasEl.addEventListener('pointercancel', (e) => {
      if (canvasTap && e.pointerId === canvasTap.id) {
        canvasTap = null;
      }
    });
  }

  window.addEventListener('pointerup', (e) => {
    if (e.pointerId === padPointerId) clearPad(g);
    if (e.pointerId === firePointerId) {
      firePointerId = null;
      if (btnFireEl) btnFireEl.classList.remove('active');
      firePointerHeld = false;
      releaseFireLatch(g);
    }
  });

  window.addEventListener('pointercancel', (e) => {
    if (e.pointerId === padPointerId) clearPad(g);
    if (e.pointerId === firePointerId) {
      firePointerId = null;
      if (btnFireEl) btnFireEl.classList.remove('active');
      firePointerHeld = false;
      releaseFireLatch(g);
    }
  });

  window.addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (g.modal) return;

    const k = e.key.toLowerCase();
    if (k === ' ' || e.code === 'Space') {
      e.preventDefault();
      fireKeyHeld = true;
      g.input.fire = true;
      ensureFirePump(g);
      return;
    }

    if (
      k === 'w' || k === 'a' || k === 's' || k === 'd' ||
      k === 'arrowup' || k === 'arrowdown' || k === 'arrowleft' || k === 'arrowright'
    ) {
      if (k.startsWith('arrow')) e.preventDefault();
      pressedKeys.add(k);
      updateKeyAxes(g);
      return;
    }

    if (e.repeat) return;
    if (k === 'e') g.act('land');
    else if (k === 'f') g.act('fleet');
    else if (k === 'b') g.act('battle');
  });

  window.addEventListener('keyup', (e) => {
    const k = e.key.toLowerCase();
    if (k === ' ' || e.code === 'Space') {
      fireKeyHeld = false;
      releaseFireLatch(g);
      return;
    }
    if (pressedKeys.delete(k)) {
      updateKeyAxes(g);
    }
  });

  window.addEventListener('blur', () => clear(g));
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) clear(g);
  });
}
