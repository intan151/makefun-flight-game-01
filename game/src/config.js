// SKY COURIER — config: every number the game tunes lives here, so the
// other files read like rules instead of magic constants.

export const VIEW = { width: 1280, height: 720 };

export const WORLD = {
  // One metre of game world is 0.5 px on screen at zoom 1.
  seed: 20261126,
  // The strip of islands is 24000 m long; the runway sits near its end.
  length: 24000,
  seaLevel: 0,
  // Terrain height range in metres.
  hillMax: 260,
  // Wind gusts in mission 2, in m/s of sideways push.
  gustMax: 14,
};

export const PLANE = {
  // Speeds in m/s; 1 m/s reads as 3.6 km/h on the HUD.
  minSpeed: 18,
  cruiseSpeed: 55,
  maxSpeed: 110,
  // Pitch in radians per second of input.
  pitchRate: 1.5,
  maxPitch: 0.55,
  // Throttle 0..1; climb costs speed, diving gains it.
  throttleAccel: 26,
  // Drag: quadratic + linear, tuned so throttle 0.55 cruises near 55 m/s
  // and full throttle tops out near 110 m/s.
  dragQuad: 0.00043,
  dragLin: 0.236,
  climbCost: 16,
  diveGain: 12,
  gravityPull: 9,
  // Fuel in seconds of full throttle.
  fuelMax: 240,
  fuelBurn: 1.0,
  // A landing counts when the wheels touch the runway this gently.
  safeLandingSpeed: 42,
  safeLandingSink: 6,
  crashSink: 11,
};

export const MISSIONS = [
  {
    id: 'antar-paket',
    name: 'MISI 1 — ANTAR PAKET',
    brief:
      'Terbang melewati 5 cincin emas berurutan, lalu mendarat di landasan Pulau Kencana.',
    rings: 5,
    crates: 0,
    gust: 0,
    timeLimit: 300,
    fuelStart: 1.0,
    startX: 600,
  },
  {
    id: 'badai-kiriman',
    name: 'MISI 2 — BADAI KIRIMAN',
    brief:
      'Angin kencang mendorong pesawatmu. Tangkap 8 peti bantuan sebelum bahan bakar habis.',
    rings: 0,
    crates: 8,
    gust: 1,
    timeLimit: 300,
    fuelStart: 1.0,
    startX: 600,
  },
  {
    id: 'pendaratan-senja',
    name: 'MISI 3 — PENDARATAN SENJA',
    brief:
      'Senja turun, landasan makin dekat. Mendaratlah sehalus mungkin tepat di tengah landasan.',
    rings: 3,
    crates: 0,
    gust: 0,
    timeLimit: 300,
    fuelStart: 0.7,
    landingOnly: true,
    startX: 600,
  },
];

export const SCORE = {
  ring: 150,
  ringComboBonus: 25,
  crate: 200,
  landingPerfect: 500,
  landingGood: 250,
  landingRough: 100,
  ringStreakBonus: 50,
};

export const HUD = {
  // Colours of the lit instruments.
  amber: '#ffb02e',
  green: '#7dff8a',
  red: '#ff5a4e',
  cyan: '#6fd8ff',
  panel: 'rgba(8, 18, 34, 0.82)',
  panelEdge: '#2a4a6b',
};

export const KEYS = {
  throttleUp: ['ArrowUp', 'KeyW'],
  throttleDown: ['ArrowDown', 'KeyS'],
  pitchUp: ['ArrowLeft', 'KeyA'],
  pitchDown: ['ArrowRight', 'KeyD'],
  action: ['Space', 'Enter'],
  pause: ['KeyP', 'Escape'],
  restart: ['KeyR'],
  mute: ['KeyM'],
};
