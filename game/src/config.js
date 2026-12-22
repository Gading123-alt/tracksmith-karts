// TRACKSMITH KARTS — one place for every tuning number the game ships with.
// The forge rule the whole design hangs on: a collected shard does not give
// the kart a temporary toy, it permanently rebuilds one piece of the circuit.

export const GAME = {
  title: 'TRACKSMITH KARTS',
  tagline: 'Every pickup rebuilds the circuit.',
  version: '1.0.0',
  lapsPerRace: 3,
  kartCount: 8,
  shardsPerTrack: 12,
  forgesPerTrack: 8,
  trackCount: 3,
  modes: ['Grand Prix', 'Single Race', 'Time Trial', 'Autopilot Demo'],
};

export const VIEW = {
  width: 1280,
  height: 720,
  shotWidth: 1280,
  shotHeight: 480,
  cameraZoom: 3.1, // world units -> screen pixels at race speed
  cameraZoomSlow: 3.8,
  cameraLookAhead: 26,
};

export const TRACK = {
  samples: 900, // centerline samples per circuit
  halfWidth: 13.5, // drivable asphalt half-width, world units
  kerbWidth: 2.2,
  gridRows: 4,
  gridRowGap: 11,
  gridColGap: 10,
  gridBackFromLine: 16,
};

export const KART = {
  radius: 2.6,
  length: 6.4,
  width: 4.4,
  enginePower: 54, // units / s^2 at full throttle
  reversePower: 20,
  brakePower: 68,
  topSpeed: 64, // units / s on asphalt, no boost
  boostTopSpeed: 85,
  offroadTopSpeed: 24,
  grip: 7.5, // lateral velocity kill rate, 1/s
  driftGrip: 2.1,
  bankedGrip: 12.5,
  steerRate: 2.55, // rad / s at full lock, scaled by speed
  driftSteerRate: 3.4,
  drag: 0.22,
  rollingDrag: 1.6,
  spinDrag: 3.2,
};

export const DRIFT = {
  minSpeed: 26,
  chargePerSecond: 0.62,
  blueAt: 0.55,
  orangeAt: 1.0,
  blueBoostSeconds: 0.75,
  orangeBoostSeconds: 1.45,
  boostPower: 58,
};

export const FORGE = {
  pickupRadius: 7,
  shardRespawnSeconds: 1.1,
  causewayBoostSeconds: 1.15,
  bannerSeconds: 3.4,
  buildSeconds: 1.6, // structures rise out of the ground over this long
};

export const AI = {
  lookAheadBase: 17,
  lookAheadPerSpeed: 0.55,
  rubberBandRange: 260, // progress units behind the leader for full help
  rubberBandTopSpeed: 0.07, // +7% top speed when far behind
  leaderDrag: 0.03, // -3% top speed for a runaway leader
  mistakeChancePerSecond: 0.012,
  mistakeSeconds: 0.9,
};

export const POINTS = [10, 8, 6, 5, 4, 3, 2, 1];

export const KEYS = {
  up: ['ArrowUp', 'KeyW'],
  down: ['ArrowDown', 'KeyS'],
  left: ['ArrowLeft', 'KeyA'],
  right: ['ArrowRight', 'KeyD'],
  drift: ['ShiftLeft', 'ShiftRight', 'Space'],
  boost: ['KeyE', 'Enter'],
  pause: ['KeyP', 'Escape'],
  mute: ['KeyM'],
  reset: ['KeyR'],
  confirm: ['Enter', 'Space'],
};

export const PALETTE = {
  ink: '#141824',
  paper: '#fff6e3',
  ember: '#ff7a1a',
  emberDark: '#c24e02',
  gold: '#ffc53d',
  sky: '#8fd0ff',
  grassA: '#6faf45',
  grassB: '#5d9c3a',
  asphalt: '#3c414d',
  asphaltLight: '#4a505e',
  kerbRed: '#d93b3b',
  kerbWhite: '#f4f1e8',
  shard: '#ffd23d',
  shardCore: '#fff3b0',
  steel: '#8b98a8',
  timber: '#8a5a33',
};
