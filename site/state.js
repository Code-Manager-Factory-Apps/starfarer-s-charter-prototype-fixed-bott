const SAVE_KEY = 'starfarers_charter_proto_v1';

export const WORLD_RADIUS = 1900;

export const PLANETS = [
  {
    id: 'kepler',
    name: 'Kepler Reach',
    type: 'Frontier Archive World',
    x: -360,
    y: -240,
    r: 58,
    color: '#2dd4bf',
    ring: '#5eead4',
    prose: "Kepler Reach hangs beneath a veil of copper dust and terraced glass domes. Free archivists here trade stellar cartography for frontier telemetry, paying independent captains who brave the outer belt. Beneath the orbital spire, dockhands hoist cargo nets by magnetic winch while beacon relays hum with half-decoded drift logs from the Rimward Drift.",
    choices: [
      {
        id: 'survey',
        label: 'Deliver Belt Telemetry (+50 Credits, +12 Glory)',
        reply: "Chief Archivist Maris reviews your sensor logs with a quiet nod, wiring a fresh charter stipend directly to your ship's ledger.",
        deltaText: '+50 Credits, +12 Glory',
        credits: 50,
        glory: 12
      },
      {
        id: 'salvage',
        label: 'Share Raider Sighting Coordinates (+30 Credits, +20 Glory)',
        reply: "Port defense crews scramble their picket drones to cover the eastern lanes. They credit your vigilance in the public sector log.",
        deltaText: '+30 Credits, +20 Glory',
        credits: 30,
        glory: 20
      }
    ]
  },
  {
    id: 'tinkers',
    name: "Tinker's Yard",
    type: 'Orbital Drydock & Foundry',
    x: 420,
    y: -180,
    r: 54,
    color: '#fbbf24',
    ring: '#fde68a',
    prose: "A ring of welded freighter ribs circles Tinker's Yard, lit by plasma torches and gantry arcs. Mechanics in mag-boots bolt fresh thruster bells onto nimble scout hulls, ready to fly wingman for any captain with coin to spare.",
    isShipyard: true
  },
  {
    id: 'vespera',
    name: 'Vespera Outpost',
    type: 'Listening Post',
    x: -120,
    y: 470,
    r: 46,
    color: '#60a5fa',
    ring: '#93c5fd',
    prose: "Vespera Outpost clings to a slate-blue ice moon on the southern rim. Its crew brews bitter chicory tea and watches the Skirmish Beacon for opportunistic raiders slipping through the jump wake.",
    choices: [
      {
        id: 'patrol_tea',
        label: 'Log Beacon Watch (+25 Credits, +8 Glory)',
        reply: "The watch officer stamps your charter card and tops off your coolant cells before waving you back to the black.",
        deltaText: '+25 Credits, +8 Glory',
        credits: 25,
        glory: 8
      }
    ]
  }
];

export const JUMP_GATE = { x: 640, y: 460, r: 48, name: 'Rimward Jump Gate' };
export const SKIRMISH_MARKER = { x: 180, y: 310, r: 38, name: 'Skirmish Beacon' };

export const MARKERS = [
  { id: 'distress', name: 'Distress Beacon', x: -180, y: 75 },
  { id: 'trader', name: 'Trader Hail', x: 240, y: -65 },
  { id: 'derelict', name: 'Drifting Derelict', x: -300, y: 325 }
];

function isPlainObject(val) {
  return Boolean(val) && typeof val === 'object' && !Array.isArray(val);
}

function finiteOr(val, fallback) {
  return typeof val === 'number' && Number.isFinite(val) ? val : fallback;
}

function defaultState() {
  return {
    credits: 160,
    glory: 10,
    hull: 100,
    maxHull: 100,
    shield: 60,
    maxShield: 60,
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    angle: -Math.PI / 2,
    formation: 'wedge',
    fleet: [
      { id: 'flagship', name: 'Kestrel-7 (Flagship)', role: 'Light Cutter', hull: 100, maxHull: 100, guns: 14 }
    ],
    planetFlags: {},
    seenIntro: false,
    muted: false,
    skirmishesWon: 0,
    progress: {},
    flags: {},
    log: [],
    pending: null
  };
}

function sanitizePersistent(raw) {
  const base = defaultState();
  if (!isPlainObject(raw)) return base;

  const fleet = Array.isArray(raw.fleet)
    ? raw.fleet.filter((ship) => isPlainObject(ship) && typeof ship.id === 'string')
    : [];

  const progress = {};
  if (isPlainObject(raw.progress)) {
    for (const [k, v] of Object.entries(raw.progress)) {
      if (typeof v === 'number' && Number.isFinite(v) && v >= 0) {
        progress[k] = Math.floor(v);
      }
    }
  }

  let pending = null;
  if (isPlainObject(raw.pending) && typeof raw.pending.id === 'string') {
    pending = {
      id: raw.pending.id,
      text: typeof raw.pending.text === 'string' ? raw.pending.text : '',
      credits: finiteOr(raw.pending.credits, 0),
      glory: finiteOr(raw.pending.glory, 0)
    };
  }

  return {
    credits: finiteOr(raw.credits, base.credits),
    glory: finiteOr(raw.glory, base.glory),
    hull: finiteOr(raw.hull, base.hull),
    maxHull: finiteOr(raw.maxHull, base.maxHull),
    shield: finiteOr(raw.shield, base.shield),
    maxShield: finiteOr(raw.maxShield, base.maxShield),
    x: finiteOr(raw.x, base.x),
    y: finiteOr(raw.y, base.y),
    vx: finiteOr(raw.vx, base.vx),
    vy: finiteOr(raw.vy, base.vy),
    angle: finiteOr(raw.angle, base.angle),
    formation: raw.formation === 'line' || raw.formation === 'wedge' ? raw.formation : base.formation,
    fleet: fleet.length ? fleet : base.fleet,
    planetFlags: isPlainObject(raw.planetFlags) ? { ...raw.planetFlags } : {},
    seenIntro: Boolean(raw.seenIntro),
    muted: Boolean(raw.muted),
    skirmishesWon: finiteOr(raw.skirmishesWon, base.skirmishesWon),
    progress,
    flags: isPlainObject(raw.flags) ? { ...raw.flags } : {},
    log: Array.isArray(raw.log) ? raw.log.filter((entry) => typeof entry === 'string') : [],
    pending
  };
}

/** Load and defensively migrate persistent campaign state from localStorage. */
export function load() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return defaultState();
    const parsed = JSON.parse(raw);
    return sanitizePersistent(parsed);
  } catch (_) {
    return defaultState();
  }
}

/** Serialize only persistent campaign fields to localStorage. */
export function save(s) {
  try {
    const clean = sanitizePersistent(s);
    localStorage.setItem(SAVE_KEY, JSON.stringify(clean));
  } catch (_) {}
}

/** Clear campaign progress while preserving mute state, then reload. */
export function reset() {
  const wasMuted = load().muted;
  try {
    localStorage.removeItem(SAVE_KEY);
    if (wasMuted) {
      save({ ...defaultState(), muted: true });
    }
  } catch (_) {}
  if (typeof window !== 'undefined' && window.location && typeof window.location.reload === 'function') {
    window.location.reload();
  }
}

/** Create procedural scene entities and transient runtime state. */
export function runtime() {
  const stars = Array.from({ length: 240 }, () => ({
    x: (Math.random() - 0.5) * WORLD_RADIUS * 2.6,
    y: (Math.random() - 0.5) * WORLD_RADIUS * 2.6,
    size: Math.random() < 0.16 ? 2.1 : 1.2,
    alpha: 0.3 + Math.random() * 0.7,
    depth: 0.25 + Math.random() * 0.75
  }));

  const asteroids = Array.from({ length: 18 }, (_, i) => {
    const a = (i / 18) * Math.PI * 2 + Math.random() * 0.4;
    const d = 260 + Math.random() * 1150;
    const pts = Array.from({ length: 7 }, (__, k) => {
      const ka = (k / 7) * Math.PI * 2;
      const kr = 14 + Math.random() * 14;
      return { x: Math.cos(ka) * kr, y: Math.sin(ka) * kr };
    });
    return {
      x: Math.cos(a) * d,
      y: Math.sin(a) * d,
      vx: (Math.random() - 0.5) * 14,
      vy: (Math.random() - 0.5) * 14,
      rot: Math.random() * Math.PI * 2,
      vrot: (Math.random() - 0.5) * 0.5,
      pts
    };
  });

  return {
    stars,
    asteroids,
    escortsRuntime: [],
    battle: {
      active: false,
      enemies: [],
      targetId: null,
      lasers: [],
      sparks: [],
      pendingResult: null
    },
    nearPlanet: null,
    nearSkirmish: false,
    thrust: 0
  };
}
