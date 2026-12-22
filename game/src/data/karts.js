// Eight karts, eight drivers. Skill numbers are real: they drive AI top
// speed, corner bravery, drift appetite and how eagerly a rival hunts shards
// (and therefore how fast the circuit gets rebuilt around everyone).

export const DRIVERS = [
  {
    id: 'you', name: 'YOU', driver: 'The Smith', number: 1,
    body: '#ff7a1a', trim: '#fff6e3', helmet: '#ffd23d', suit: '#c24e02',
    skill: 1.0, bravery: 0.9, shardHunger: 0.9, driftLove: 0.8,
    motto: 'I do not find shortcuts. I forge them.',
  },
  {
    id: 'mabel', name: 'MABEL', driver: 'Mabel Quench', number: 7,
    body: '#2e9be6', trim: '#ffffff', helmet: '#eaf6ff', suit: '#155e8a',
    skill: 0.985, bravery: 0.94, shardHunger: 0.85, driftLove: 0.9,
    motto: 'Cool head, hot tyres.',
  },
  {
    id: 'otto', name: 'OTTO', driver: 'Otto Bellows', number: 12,
    body: '#37b24d', trim: '#eaffea', helmet: '#1e5c2a', suit: '#256b35',
    skill: 0.972, bravery: 0.82, shardHunger: 0.65, driftLove: 0.6,
    motto: 'Slow is smooth. Smooth is first.',
  },
  {
    id: 'priya', name: 'PRIYA', driver: 'Priya Spark', number: 23,
    body: '#e64980', trim: '#fff0f6', helmet: '#ffd23d', suit: '#8f2450',
    skill: 0.978, bravery: 0.97, shardHunger: 0.95, driftLove: 1.0,
    motto: 'Every shard is a door. I open doors.',
  },
  {
    id: 'gustav', name: 'GUSTAV', driver: 'Gustav Ironhand', number: 4,
    body: '#845ef7', trim: '#f3f0ff', helmet: '#2b1a5e', suit: '#4a3391',
    skill: 0.961, bravery: 0.78, shardHunger: 0.5, driftLove: 0.45,
    motto: 'The track was fine as it was.',
  },
  {
    id: 'lola', name: 'LOLA', driver: 'Lola Ember', number: 9,
    body: '#fab005', trim: '#fff8db', helmet: '#c24e02', suit: '#8a5a00',
    skill: 0.968, bravery: 0.9, shardHunger: 0.8, driftLove: 0.85,
    motto: 'Catch me on lap three, darling.',
  },
  {
    id: 'kenji', name: 'KENJI', driver: 'Kenji Temper', number: 31,
    body: '#12b5a5', trim: '#e6fffa', helmet: '#083f3a', suit: '#0a6b62',
    skill: 0.975, bravery: 0.88, shardHunger: 0.75, driftLove: 0.7,
    motto: 'Temper the steel. Then temper the corner.',
  },
  {
    id: 'bruno', name: 'BRUNO', driver: 'Bruno Cinder', number: 55,
    body: '#e03131', trim: '#ffe3e3', helmet: '#1a1a1a', suit: '#7a1616',
    skill: 0.955, bravery: 1.0, shardHunger: 0.6, driftLove: 0.95,
    motto: 'Brakes are a rumour.',
  },
];

export const PLAYER_COLORS = [
  { name: 'Ember Orange', body: '#ff7a1a', trim: '#fff6e3', helmet: '#ffd23d' },
  { name: 'Quench Blue', body: '#2e9be6', trim: '#ffffff', helmet: '#eaf6ff' },
  { name: 'Meadow Green', body: '#37b24d', trim: '#eaffea', helmet: '#1e5c2a' },
  { name: 'Spark Pink', body: '#e64980', trim: '#fff0f6', helmet: '#ffd23d' },
  { name: 'Violet Forge', body: '#845ef7', trim: '#f3f0ff', helmet: '#2b1a5e' },
  { name: 'Cinder Red', body: '#e03131', trim: '#ffe3e3', helmet: '#1a1a1a' },
];

export function driverById(id) {
  return DRIVERS.find((d) => d.id === id) || DRIVERS[0];
}
