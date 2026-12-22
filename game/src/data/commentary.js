// Race commentary ticker lines. The ticker reads the actual race state —
// who forged what, who leads, which lap — so these are templates, not noise.

export const COMMENTARY = {
  start: [
    'Eight karts, twelve shards, one circuit that will not survive the race unchanged.',
    'The smiths are on the grid. By lap three, this track will be unrecognisable.',
    'Remember: every shard anyone collects rebuilds the circuit for everyone.',
  ],
  forge: [
    '{name} forges it — {detail}',
    'The ground itself just changed. {detail}',
    '{name} collects the shard and the circuit answers: {detail}',
    'Hammer down! {detail}',
  ],
  leadChange: [
    '{name} takes the lead at {sector}!',
    'New leader: {name}, through {sector}.',
    '{name} storms past into first place!',
  ],
  finalLap: [
    'Final lap! The circuit they finish on is one they built themselves.',
    'One lap to go — bridges, banks and causeways all in play.',
  ],
  playerShard: [
    'Shard secured. Watch the circuit rebuild itself.',
    'You forged it. Everyone races your track now.',
  ],
  rivalShard: [
    '{name} grabs a shard — the track is about to change again.',
    'Careful: {name} just rebuilt part of your circuit.',
  ],
  drift: [
    'Smoke, sparks, and a boost earned the hard way.',
    'That drift will pay out on the straight.',
  ],
  finish: [
    '{name} crosses first on a circuit that did not exist at the start!',
    'The flag falls for {name}. The smiths approve.',
  ],
};

export function commentaryLine(rng, kind, vars) {
  const pool = COMMENTARY[kind] || COMMENTARY.start;
  let line = pool[Math.floor(rng() * pool.length) % pool.length];
  for (const key of Object.keys(vars || {})) {
    line = line.split('{' + key + '}').join(String(vars[key]));
  }
  return line;
}
