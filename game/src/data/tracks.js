// The three circuits of the Tracksmith Grand Prix. Each is a closed loop of
// control points; the engine splines them into a centerline. Forge sites are
// given as fractions of lap distance so the same eight blueprints land on
// sensible corners of every circuit.

export const TRACKS = [
  {
    id: 'anvil-meadow',
    name: 'Anvil Meadow',
    cup: 'Race 1 · Meadow Cup',
    blurb: 'A green bowl of sweepers where the first bridge changes everything.',
    seed: 1103,
    ground: ['#6faf45', '#5d9c3a', '#7fbc52'],
    water: '#3f8fd2',
    tree: ['#2e6b2e', '#3c8438', '#57a047'],
    accent: '#ff7a1a',
    skyTint: '#ffe9bd',
    points: [
      [0, -190], [120, -185], [205, -130], [225, -45], [175, 25],
      [205, 105], [150, 175], [55, 195], [-35, 160], [-120, 185],
      [-200, 130], [-215, 40], [-160, -25], [-195, -110], [-120, -175],
    ],
    decor: { trees: 150, rocks: 42, flowers: 260, tents: 7, banners: 12 },
    parLapSeconds: 41,
  },
  {
    id: 'cinder-harbour',
    name: 'Cinder Harbour',
    cup: 'Race 2 · Harbour Cup',
    blurb: 'Quays, cranes and a hairpin the smiths keep trying to straighten.',
    seed: 2207,
    ground: ['#7a9a52', '#68874a', '#8cab60'],
    water: '#2e6fa8',
    tree: ['#33543a', '#416b45', '#548257'],
    accent: '#ffc53d',
    skyTint: '#ffd9a8',
    points: [
      [0, -205], [95, -215], [180, -165], [150, -80], [215, -15],
      [185, 80], [225, 155], [130, 205], [40, 150], [-45, 205],
      [-150, 185], [-205, 105], [-150, 25], [-215, -60], [-165, -155],
      [-75, -185],
    ],
    decor: { trees: 96, rocks: 70, flowers: 120, tents: 10, banners: 16 },
    parLapSeconds: 44,
  },
  {
    id: 'bellows-peak',
    name: 'Bellows Peak',
    cup: 'Race 3 · Peak Cup',
    blurb: 'A mountain ribbon. Forge the high bridge or take the long way home.',
    seed: 3313,
    ground: ['#5f9150', '#4f7f45', '#74a75e'],
    water: '#4aa3c7',
    tree: ['#274d33', '#326240', '#437a4f'],
    accent: '#ff5d5d',
    skyTint: '#f7e3ff',
    points: [
      [0, -215], [130, -195], [215, -120], [160, -40], [230, 35],
      [165, 110], [195, 190], [85, 215], [5, 150], [-80, 205],
      [-185, 165], [-225, 70], [-155, -5], [-220, -95], [-140, -180],
    ],
    decor: { trees: 190, rocks: 96, flowers: 170, tents: 6, banners: 14 },
    parLapSeconds: 46,
  },
];

// Where the twelve forge shards sit each lap (fraction of lap, lateral offset
// in world units from the centerline). Alternating sides force a racing line
// decision: the fast line and the forge line are rarely the same line.
export const SHARD_SITES = [
  { at: 0.035, side: -7 }, { at: 0.115, side: 7 }, { at: 0.195, side: -8 },
  { at: 0.275, side: 6 }, { at: 0.355, side: -7 }, { at: 0.435, side: 8 },
  { at: 0.515, side: -6 }, { at: 0.595, side: 7 }, { at: 0.675, side: -8 },
  { at: 0.755, side: 6 }, { at: 0.845, side: -7 }, { at: 0.935, side: 7 },
];

// Sector names shown on the minimap and in commentary, per lap fraction.
export const SECTORS = [
  { until: 0.14, name: 'Gantry Straight' },
  { until: 0.30, name: 'Smithy Sweep' },
  { until: 0.46, name: 'Quench Corner' },
  { until: 0.62, name: 'Bellows Bend' },
  { until: 0.78, name: 'Anvil Esses' },
  { until: 0.92, name: 'Ember Descent' },
  { until: 1.01, name: 'Finish Climb' },
];

export function sectorAt(fraction) {
  for (const s of SECTORS) if (fraction <= s.until) return s.name;
  return SECTORS[SECTORS.length - 1].name;
}

export function trackById(id) {
  return TRACKS.find((t) => t.id === id) || TRACKS[0];
}
