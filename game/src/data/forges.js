// The eight forge blueprints, in the order shards build them. This is the
// heart of Tracksmith Karts: a pickup never expires. Each shard a racer
// collects permanently rebuilds one named piece of the circuit, for every
// kart, for the rest of the race. Lap three is a different track from lap one
// because the racers themselves rebuilt it.
//
// kind 'bridge'    a shortcut causeway chord across a corner (drivable)
// kind 'bank'      a corner re-graded into a banked wall of grip
// kind 'causeway'  a boost causeway laid along the racing line
// kind 'drain'     a muddy infield drained into fast packed earth

export const FORGES = [
  {
    id: 'smithy-bridge', kind: 'bridge', from: 0.155, to: 0.285,
    name: 'SMITHY BRIDGE FORGED',
    detail: 'A timber shortcut now cuts the Smithy Sweep.',
  },
  {
    id: 'quench-bank', kind: 'bank', from: 0.36, to: 0.475,
    name: 'QUENCH BANK RAISED',
    detail: 'The corner is banked — carry full speed through it.',
  },
  {
    id: 'ember-causeway', kind: 'causeway', from: 0.525, to: 0.615,
    name: 'EMBER CAUSEWAY LAID',
    detail: 'A glowing boost causeway runs down the Bellows Bend.',
  },
  {
    id: 'anvil-bridge', kind: 'bridge', from: 0.655, to: 0.775,
    name: 'ANVIL BRIDGE FORGED',
    detail: 'A second shortcut now spears through the Anvil Esses.',
  },
  {
    id: 'meadow-drain', kind: 'drain', from: 0.79, to: 0.885,
    name: 'EMBER FLATS DRAINED',
    detail: 'The mud beside the descent is fast packed earth now.',
  },
  {
    id: 'finish-causeway', kind: 'causeway', from: 0.905, to: 0.985,
    name: 'FINISH CAUSEWAY LAID',
    detail: 'Boost plates line the climb to the chequered flag.',
  },
  {
    id: 'gantry-bank', kind: 'bank', from: 0.02, to: 0.13,
    name: 'GANTRY BANK RAISED',
    detail: 'Turn one is banked — the whole grid can attack it.',
  },
  {
    id: 'high-bridge', kind: 'bridge', from: 0.445, to: 0.545,
    name: 'HIGH BRIDGE FORGED',
    detail: 'The great chord: half the circuit, one brave line.',
  },
];

export const FORGE_KIND_LABEL = {
  bridge: 'Shortcut bridge',
  bank: 'Banked corner',
  causeway: 'Boost causeway',
  drain: 'Drained flats',
};

export function forgeById(id) {
  return FORGES.find((f) => f.id === id) || null;
}
