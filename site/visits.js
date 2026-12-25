import { save, PLANETS, MARKERS } from './state.js';
import { AudioSys } from './audio.js';
import { sync } from './engine.js';
import { cards, desk } from './stories.js';

const REMEMBERED_PROSE = {
  kepler: 'The port remembers you. Dockhands wave your cutter into Berth 4 without a second glance, and the charter contract desk is open for new postings.',
  tinkers: "The port remembers you. Gantry crews clear a berth for Kestrel-7; the drydock welders and scout slips are ready whenever you have coin.",
  vespera: 'The port remembers you. The ice-moon watch crew pours a mug of bitter chicory tea and stamps your charter log.'
};

function getMeta(id) {
  if (id === 'desk') return { title: 'Kepler Contract Desk', subtitle: 'Orbital Port · Contract Board' };
  const planet = PLANETS.find((p) => p.id === id);
  if (planet) return { title: planet.name, subtitle: planet.type };
  const marker = MARKERS.find((m) => m.id === id);
  if (marker) return { title: marker.name, subtitle: 'Sector Encounter' };
  return { title: id, subtitle: 'Sector Event' };
}

function isPlanet(id) {
  return PLANETS.some((p) => p.id === id);
}

function ensureServicesBox() {
  let el = document.getElementById('planetServices');
  if (el) return el;
  const actions = document.getElementById('planetActions');
  if (!actions || !actions.parentElement) return null;
  el = document.createElement('div');
  el.id = 'planetServices';
  actions.insertAdjacentElement('afterend', el);
  return el;
}

function createDeltaPill(amount, unit) {
  const pill = document.createElement('span');
  const sign = amount > 0 ? '+' : '';
  pill.className = `delta-pill ${amount > 0 ? 'delta-pos' : amount < 0 ? 'delta-neg' : ''}`;
  pill.textContent = `${sign}${amount} ${unit}`;
  return pill;
}

function renderReplyBox(replyBox, text, credits, glory) {
  if (!replyBox) return;
  replyBox.style.display = 'block';
  replyBox.innerHTML = '';

  const lines = String(text || '').split('\n').filter(Boolean);
  if (lines.length > 0) {
    const p = document.createElement('div');
    p.textContent = lines[0];
    replyBox.appendChild(p);
  }
  if (lines.length > 1) {
    const fx = document.createElement('div');
    fx.className = 'visit-effects';
    fx.textContent = lines.slice(1).join(' · ');
    replyBox.appendChild(fx);
  }

  const deltas = document.createElement('div');
  deltas.className = 'visit-deltas';
  if (credits) deltas.appendChild(createDeltaPill(credits, 'Credits'));
  if (glory) deltas.appendChild(createDeltaPill(glory, 'Glory'));
  if (!credits && !glory) {
    const neutral = document.createElement('span');
    neutral.className = 'delta-pill';
    neutral.textContent = 'No stat change';
    deltas.appendChild(neutral);
  }
  replyBox.appendChild(deltas);
}

function describeExtraEffects(choice, prevFlags) {
  const notes = [];
  const f = choice.flags;
  if (f && typeof f === 'object') {
    if (f.discount) notes.push('Yard scout price reduced to 100 cr');
    if (f.gun && !prevFlags?._gunApplied) notes.push('Flagship firepower +4');
    if (f.contract === 'bounty') notes.push('Contract active: Raider Bounty (+40 cr on victory)');
    else if (f.contract === 'courier') notes.push('Contract active: Vespera Courier (+35 cr on docking)');
    else if (f.contract === '' && prevFlags?.contract) notes.push('Active contract cleared');
    const named = Object.keys(f).filter((k) => k !== 'discount' && k !== 'gun' && k !== 'contract' && f[k]);
    if (named.length) notes.push(`Remembered: ${named.join(', ')}`);
  }
  if (choice.log) notes.push('Recorded in Captain\'s Log');
  return notes;
}

function applyChoice(g, id, choice) {
  const s = g.s;
  const dCr = Number(choice.credits) || 0;
  const dGl = Number(choice.glory) || 0;
  const prevFlags = { ...(s.flags || {}) };

  s.credits = (s.credits || 0) + dCr;
  s.glory = (s.glory || 0) + dGl;

  s.flags ||= {};
  if (choice.flags && typeof choice.flags === 'object') {
    Object.assign(s.flags, choice.flags);
  }
  if (s.flags.gun && !s.flags._gunApplied) {
    s.flags._gunApplied = true;
    const flagship = s.fleet?.find((ship) => ship.id === 'flagship') || s.fleet?.[0];
    if (flagship) flagship.guns = (flagship.guns || 14) + 4;
  }

  if (choice.log) {
    s.log ||= [];
    s.log.push(choice.log);
  }

  if (id !== 'desk') {
    s.progress ||= {};
    s.progress[id] = (s.progress[id] || 0) + 1;
  }

  const extras = describeExtraEffects(choice, prevFlags);
  const fullText = extras.length ? `${choice.text || ''}\n${extras.join('\n')}` : (choice.text || '');

  s.pending = {
    id,
    text: fullText,
    credits: dCr,
    glory: dGl
  };

  save(s);
  AudioSys.playChime?.();
  visit(g, id);
}

function continueVisit(g) {
  const pending = g.s.pending;
  if (!pending) return;
  const id = pending.id;
  g.s.pending = null;
  const btnUndock = document.getElementById('btnUndock');
  if (btnUndock) btnUndock.disabled = false;
  save(g.s);

  if (isPlanet(id)) {
    const list = cards(id, g.s) || [];
    const idx = g.s.progress?.[id] || 0;
    if (idx < list.length) {
      visit(g, id);
      return;
    }
  }
  g.open('');
}

function renderServices(g, id, servicesBox, replyBox, hasActiveCard) {
  if (!servicesBox) return;
  servicesBox.innerHTML = '';

  if (id === 'kepler' && !hasActiveCard) {
    const title = document.createElement('div');
    title.className = 'services-title';
    title.textContent = 'Port Services';
    servicesBox.appendChild(title);

    const deskBtn = document.createElement('button');
    deskBtn.className = 'btn btn-primary';
    deskBtn.textContent = 'Open Contract Desk';
    deskBtn.addEventListener('click', () => visit(g, 'desk'));
    servicesBox.appendChild(deskBtn);
    return;
  }

  if (id !== 'tinkers') return;

  const s = g.s;
  const title = document.createElement('div');
  title.className = 'services-title';
  title.textContent = 'Shipyard & Drydock';
  servicesBox.appendChild(title);

  const fleetCount = s.fleet?.length || 1;
  const atMax = fleetCount >= 3;
  const price = s.flags?.discount ? 100 : 120;
  const canAfford = (s.credits || 0) >= price;

  const card = document.createElement('div');
  card.className = 'card';

  const row = document.createElement('div');
  row.className = 'card-row';

  const left = document.createElement('div');
  const nameEl = document.createElement('div');
  nameEl.style.fontWeight = '800';
  nameEl.style.fontSize = '14px';
  nameEl.textContent = 'Scout Escort Hull';
  const subEl = document.createElement('div');
  subEl.className = 'service-sub';
  subEl.textContent = 'Hull 70 · Twin Pulse Guns 10 · Flies beside you';
  left.appendChild(nameEl);
  left.appendChild(subEl);

  const right = document.createElement('div');
  const priceEl = document.createElement('div');
  priceEl.className = 'service-price';
  priceEl.textContent = `${price} cr`;
  const fleetEl = document.createElement('div');
  fleetEl.className = 'service-fleet';
  fleetEl.textContent = `Fleet ${fleetCount}/3`;
  right.appendChild(priceEl);
  right.appendChild(fleetEl);

  row.appendChild(left);
  row.appendChild(right);
  card.appendChild(row);

  const buyBtn = document.createElement('button');
  buyBtn.className = 'btn btn-amber';
  buyBtn.style.width = '100%';
  buyBtn.style.marginTop = '10px';

  if (atMax) {
    buyBtn.textContent = 'Fleet 3/3 — Max escort capacity reached';
    buyBtn.disabled = true;
  } else if (!canAfford) {
    buyBtn.textContent = `Buy scout ship — ${price} credits (Need ${price - (s.credits || 0)} more)`;
    buyBtn.disabled = true;
  } else {
    buyBtn.textContent = `Buy scout ship — ${price} credits`;
    buyBtn.addEventListener('click', () => {
      s.credits -= price;
      const num = s.fleet.length;
      const shipName = num === 1 ? 'Wren-2 Escort' : 'Finch-3 Escort';
      s.fleet.push({
        id: `escort_${Date.now()}`,
        name: shipName,
        role: 'Scout Wingman',
        hull: 70,
        maxHull: 70,
        guns: 10
      });
      sync(g);
      AudioSys.playChime?.();
      save(s);
      renderReplyBox(
        replyBox,
        `Gantry clamps release! Your new escort ${shipName} undocks and falls into formation.\nFleet ${s.fleet.length}/3`,
        -price,
        0
      );
      renderServices(g, id, servicesBox, replyBox, hasActiveCard);
    });
  }
  card.appendChild(buyBtn);
  servicesBox.appendChild(card);

  const damaged = (s.hull || 0) < (s.maxHull || 100);
  const repBtn = document.createElement('button');
  repBtn.className = 'btn';
  if (!damaged) {
    repBtn.textContent = 'Flagship Hull Integrity 100%';
    repBtn.disabled = true;
  } else if ((s.credits || 0) < 20) {
    repBtn.textContent = `Repair Flagship Hull — 20 credits (Need ${20 - (s.credits || 0)} more)`;
    repBtn.disabled = true;
  } else {
    repBtn.textContent = 'Repair Flagship Hull — 20 credits';
    repBtn.addEventListener('click', () => {
      s.credits -= 20;
      s.hull = s.maxHull;
      s.shield = s.maxShield;
      AudioSys.playChime?.();
      save(s);
      renderReplyBox(
        replyBox,
        'Drydock welders seal every micro-fracture and recharge your shield capacitors.\nHull & Shields Restored',
        -20,
        0
      );
      renderServices(g, id, servicesBox, replyBox, hasActiveCard);
    });
  }
  servicesBox.appendChild(repBtn);
}

/** Bind keyboard shortcuts for pending visit results. */
export function bindVisits(g) {
  window.addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey || e.repeat) return;
    if (g.modal !== 'Planet' || !g.s.pending) return;
    if (e.key === ' ' || e.code === 'Space') {
      e.preventDefault();
      continueVisit(g);
    }
  });
}

/** Open the Planet/Encounter/Desk overlay for a visit ID or pending result. */
export function visit(g, id) {
  const s = g.s;
  const activeId = s.pending?.id || id;
  const meta = getMeta(activeId);

  const typeEl = document.getElementById('planetType');
  const nameEl = document.getElementById('planetName');
  const proseEl = document.getElementById('planetProse');
  const replyBox = document.getElementById('planetReply');
  const actionsBox = document.getElementById('planetActions');
  const btnUndock = document.getElementById('btnUndock');
  const servicesBox = ensureServicesBox();

  if (typeEl) typeEl.textContent = meta.subtitle;
  if (nameEl) nameEl.textContent = meta.title;
  if (actionsBox) actionsBox.innerHTML = '';

  AudioSys.init?.();
  if (!s.pending) AudioSys.playChime?.();

  g.open('Planet');

  if (s.pending) {
    if (btnUndock) btnUndock.disabled = true;
    if (proseEl) proseEl.textContent = '';
    if (servicesBox) servicesBox.innerHTML = '';
    renderReplyBox(replyBox, s.pending.text, s.pending.credits, s.pending.glory);

    if (actionsBox) {
      const contBtn = document.createElement('button');
      contBtn.id = 'btnVisitContinue';
      contBtn.className = 'btn btn-primary';
      contBtn.textContent = 'Continue';
      contBtn.addEventListener('click', () => continueVisit(g));
      actionsBox.appendChild(contBtn);
    }
    return;
  }

  if (btnUndock) btnUndock.disabled = false;
  if (replyBox) {
    replyBox.style.display = 'none';
    replyBox.innerHTML = '';
  }

  if (activeId === 'vespera' && s.flags?.contract === 'courier') {
    s.flags.contract = '';
    s.credits = (s.credits || 0) + 35;
    s.log ||= [];
    s.log.push('Courier delivered at Vespera Outpost (+35 Credits).');
    save(s);
    g.toast?.('Courier delivered: +35 Credits');
    renderReplyBox(
      replyBox,
      "Vespera's watch officer breaks the Kepler Reach courier seal and wires your delivery fee.",
      35,
      0
    );
  }

  let card = null;
  let badgeText = '';
  if (activeId === 'desk') {
    card = desk(s);
    badgeText = 'Contract Board';
  } else {
    const list = cards(activeId, s) || [];
    const idx = s.progress?.[activeId] || 0;
    if (idx < list.length) {
      card = list[idx];
      badgeText = isPlanet(activeId) ? `Event ${idx + 1} of ${list.length}` : 'Encounter';
    }
  }

  if (proseEl) {
    proseEl.innerHTML = '';
    if (card) {
      const header = document.createElement('div');
      header.className = 'visit-card-title';
      const titleSpan = document.createElement('span');
      titleSpan.textContent = card.title;
      const badge = document.createElement('span');
      badge.className = 'visit-progress';
      badge.textContent = badgeText;
      header.appendChild(titleSpan);
      header.appendChild(badge);
      proseEl.appendChild(header);

      const body = document.createElement('div');
      body.textContent = card.prose;
      proseEl.appendChild(body);
    } else {
      const header = document.createElement('div');
      header.className = 'visit-card-title';
      const titleSpan = document.createElement('span');
      titleSpan.textContent = 'Port Berth';
      const badge = document.createElement('span');
      badge.className = 'visit-progress';
      badge.textContent = 'Remembered';
      header.appendChild(titleSpan);
      header.appendChild(badge);
      proseEl.appendChild(header);

      const body = document.createElement('div');
      body.textContent = REMEMBERED_PROSE[activeId] || 'The port remembers you.';
      proseEl.appendChild(body);
    }
  }

  if (card && actionsBox) {
    for (const choice of card.choices || []) {
      const btn = document.createElement('button');
      btn.className = 'btn btn-primary visit-choice';

      const main = document.createElement('div');
      main.className = 'visit-choice-main';
      const lbl = document.createElement('div');
      lbl.className = 'visit-choice-label';
      lbl.textContent = choice.label;
      main.appendChild(lbl);

      const needGlory = choice.needGlory != null && (s.glory || 0) < choice.needGlory;
      const cost = (choice.credits || 0) < 0 ? -choice.credits : 0;
      const needCredits = cost > 0 && (s.credits || 0) < cost;

      if (needGlory || needCredits) {
        btn.disabled = true;
        const gate = document.createElement('div');
        gate.className = 'visit-gate';
        const reasons = [];
        if (needGlory) reasons.push(`Needs Glory ${choice.needGlory}`);
        if (needCredits) reasons.push(`Need ${cost} cr`);
        gate.textContent = reasons.join(' · ');
        main.appendChild(gate);
      } else {
        btn.addEventListener('click', () => applyChoice(g, activeId, choice));
      }

      btn.appendChild(main);
      actionsBox.appendChild(btn);
    }
  }

  renderServices(g, activeId, servicesBox, replyBox, Boolean(card));
}
