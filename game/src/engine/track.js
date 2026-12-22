// Circuit geometry: a closed Catmull-Rom centerline sampled once, then every
// question the race asks — where is s, how far off the asphalt am I, am I on
// a forged bridge — answered from those samples.

import { TRACK } from '../config.js';
import { catmullRom, clamp, makeRng, rngRange } from './math.js';
import { FORGES } from '../data/forges.js';
import { SHARD_SITES } from '../data/tracks.js';

export function buildTrack(def) {
  const pts = def.points.map(([x, y]) => ({ x, y }));
  const n = pts.length;
  const samples = [];
  const per = Math.max(8, Math.floor(TRACK.samples / n));
  const tmp = { x: 0, y: 0 };
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n];
    const p1 = pts[i];
    const p2 = pts[(i + 1) % n];
    const p3 = pts[(i + 2) % n];
    for (let j = 0; j < per; j++) {
      catmullRom(p0, p1, p2, p3, j / per, tmp);
      samples.push({ x: tmp.x, y: tmp.y, s: 0, tx: 0, ty: 0, nx: 0, ny: 0, curve: 0 });
    }
  }
  const m = samples.length;
  let length = 0;
  for (let i = 0; i < m; i++) {
    const a = samples[i];
    const b = samples[(i + 1) % m];
    a.s = length;
    length += Math.hypot(b.x - a.x, b.y - a.y);
  }
  for (let i = 0; i < m; i++) {
    const prev = samples[(i - 1 + m) % m];
    const next = samples[(i + 1) % m];
    const a = samples[i];
    let tx = next.x - prev.x;
    let ty = next.y - prev.y;
    const len = Math.hypot(tx, ty) || 1;
    tx /= len;
    ty /= len;
    a.tx = tx;
    a.ty = ty;
    a.nx = -ty;
    a.ny = tx;
    const ahead = samples[(i + 14) % m];
    a.curve = Math.abs(Math.atan2(ahead.ty, ahead.tx) - Math.atan2(ty, tx));
    if (a.curve > Math.PI) a.curve = Math.PI * 2 - a.curve;
  }
  const bounds = { minX: 1e9, minY: 1e9, maxX: -1e9, maxY: -1e9 };
  for (const s of samples) {
    bounds.minX = Math.min(bounds.minX, s.x);
    bounds.minY = Math.min(bounds.minY, s.y);
    bounds.maxX = Math.max(bounds.maxX, s.x);
    bounds.maxY = Math.max(bounds.maxY, s.y);
  }
  const track = {
    def, samples, length, bounds,
    halfWidth: TRACK.halfWidth,
    shards: SHARD_SITES.map((site, i) => ({ id: i, at: site.at, side: site.side })),
    forges: FORGES.map((f) => ({ ...f, built: false, builtAt: -1, rise: 0 })),
  };
  for (const shard of track.shards) {
    const p = pointAt(track, shard.at * length, shard.side);
    shard.x = p.x;
    shard.y = p.y;
    shard.active = true;
    shard.respawnAt = 0;
  }
  for (const forge of track.forges) {
    forge.fromS = forge.from * length;
    forge.toS = forge.to * length;
    if (forge.kind === 'bridge') {
      forge.a = pointAt(track, forge.fromS, 0);
      forge.b = pointAt(track, forge.toS, 0);
      const mx = (forge.a.x + forge.b.x) / 2;
      const my = (forge.a.y + forge.b.y) / 2;
      // Bow the chord slightly toward the corner it cuts, like a real causeway.
      const mid = pointAt(track, ((forge.from + forge.to) / 2) * length, 0);
      forge.c = { x: mx + (mid.x - mx) * 0.22, y: my + (mid.y - my) * 0.22 };
    }
  }
  track.decor = buildDecor(track);
  return track;
}

export function sampleAt(track, s) {
  const m = track.samples.length;
  let wrapped = ((s % track.length) + track.length) % track.length;
  // Binary search the sample whose arc length brackets s.
  let lo = 0;
  let hi = m - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (track.samples[mid].s <= wrapped) lo = mid;
    else hi = mid - 1;
  }
  const a = track.samples[lo];
  const b = track.samples[(lo + 1) % m];
  const segLen = ((b.s - a.s) + track.length) % track.length || 1;
  const t = clamp((wrapped - a.s) / segLen, 0, 1);
  return { a, b, t, index: lo };
}

export function pointAt(track, s, lateral) {
  const { a, b, t } = sampleAt(track, s);
  const x = a.x + (b.x - a.x) * t;
  const y = a.y + (b.y - a.y) * t;
  const nx = a.nx + (b.nx - a.nx) * t;
  const ny = a.ny + (b.ny - a.ny) * t;
  const tx = a.tx + (b.tx - a.tx) * t;
  const ty = a.ty + (b.ty - a.ty) * t;
  return {
    x: x + nx * (lateral || 0),
    y: y + ny * (lateral || 0),
    tx, ty, nx, ny,
    angle: Math.atan2(ty, tx),
    curve: a.curve,
  };
}

// Nearest centerline sample near a hint index (karts move continuously, so a
// local window search is both fast and immune to parallel straights).
export function nearestOnTrack(track, x, y, hintIndex) {
  const m = track.samples.length;
  let best = hintIndex || 0;
  let bestD = Infinity;
  const window = 90;
  for (let k = -window; k <= window; k++) {
    const i = (((hintIndex || 0) + k) % m + m) % m;
    const s = track.samples[i];
    const d = (s.x - x) * (s.x - x) + (s.y - y) * (s.y - y);
    if (d < bestD) {
      bestD = d;
      best = i;
    }
  }
  const sample = track.samples[best];
  const dx = x - sample.x;
  const dy = y - sample.y;
  const lateral = dx * sample.nx + dy * sample.ny;
  const along = dx * sample.tx + dy * sample.ty;
  return {
    index: best,
    s: sample.s + along,
    lateral,
    distance: Math.sqrt(bestD),
    sample,
  };
}

function bridgePoint(forge, t) {
  const u = 1 - t;
  return {
    x: u * u * forge.a.x + 2 * u * t * forge.c.x + t * t * forge.b.x,
    y: u * u * forge.a.y + 2 * u * t * forge.c.y + t * t * forge.b.y,
  };
}

export function bridgeCurve(forge, steps) {
  const out = [];
  for (let i = 0; i <= steps; i++) out.push(bridgePoint(forge, i / steps));
  return out;
}

function distanceToBridge(forge, x, y) {
  let best = Infinity;
  let bestT = 0;
  for (let i = 0; i <= 24; i++) {
    const p = bridgePoint(forge, i / 24);
    const d = (p.x - x) * (p.x - x) + (p.y - y) * (p.y - y);
    if (d < best) {
      best = d;
      bestT = i / 24;
    }
  }
  return { distance: Math.sqrt(best), t: bestT };
}

// What surface is under a point, given which forges exist right now?
// Returns { kind, grip, topSpeedFactor, boost } — the permanent track
// changes are felt here, in the physics, not just drawn.
export function surfaceAt(track, x, y, near) {
  const frac = (((near.s % track.length) + track.length) % track.length) / track.length;
  for (const forge of track.forges) {
    if (!forge.built) continue;
    if (forge.kind === 'bridge') {
      const hit = distanceToBridge(forge, x, y);
      if (hit.distance < track.halfWidth * 0.82) {
        return { kind: 'bridge', grip: 1, topSpeedFactor: 1.02, boost: false, forge };
      }
    } else if (frac >= forge.from && frac <= forge.to) {
      if (forge.kind === 'bank' && Math.abs(near.lateral) < track.halfWidth + 3) {
        return { kind: 'bank', grip: 1.7, topSpeedFactor: 1.06, boost: false, forge };
      }
      if (forge.kind === 'causeway' && Math.abs(near.lateral) < track.halfWidth * 0.72) {
        return { kind: 'causeway', grip: 1, topSpeedFactor: 1.12, boost: true, forge };
      }
      if (forge.kind === 'drain' && near.lateral > track.halfWidth - 2 &&
          near.lateral < track.halfWidth + 26) {
        return { kind: 'drain', grip: 0.92, topSpeedFactor: 0.94, boost: false, forge };
      }
    }
  }
  if (Math.abs(near.lateral) <= track.halfWidth) {
    return { kind: 'asphalt', grip: 1, topSpeedFactor: 1, boost: false, forge: null };
  }
  if (Math.abs(near.lateral) <= track.halfWidth + TRACK.kerbWidth) {
    return { kind: 'kerb', grip: 0.85, topSpeedFactor: 0.9, boost: false, forge: null };
  }
  return { kind: 'grass', grip: 0.55, topSpeedFactor: 0.42, boost: false, forge: null };
}

function buildDecor(track) {
  const rng = makeRng(track.def.seed);
  const decor = { trees: [], rocks: [], flowers: [], tents: [], banners: [], ponds: [] };
  const farFromTrack = (x, y, minDist) => {
    for (let i = 0; i < track.samples.length; i += 6) {
      const s = track.samples[i];
      const d = (s.x - x) * (s.x - x) + (s.y - y) * (s.y - y);
      if (d < minDist * minDist) return false;
    }
    return true;
  };
  const scatter = (count, minDist, make) => {
    const out = [];
    let guard = 0;
    while (out.length < count && guard++ < count * 40) {
      const x = rngRange(rng, track.bounds.minX - 90, track.bounds.maxX + 90);
      const y = rngRange(rng, track.bounds.minY - 90, track.bounds.maxY + 90);
      if (!farFromTrack(x, y, minDist)) continue;
      out.push(make(x, y));
    }
    return out;
  };
  decor.trees = scatter(track.def.decor.trees, 24, (x, y) => ({
    x, y, r: rngRange(rng, 6, 13), tone: rng(), pine: rng() < 0.45,
  }));
  decor.rocks = scatter(track.def.decor.rocks, 20, (x, y) => ({
    x, y, r: rngRange(rng, 2.5, 6), rot: rng() * Math.PI,
  }));
  decor.flowers = scatter(track.def.decor.flowers, 17, (x, y) => ({
    x, y, tone: rng(),
  }));
  decor.ponds = scatter(3, 46, (x, y) => ({
    x, y, rx: rngRange(rng, 26, 48), ry: rngRange(rng, 16, 30), rot: rng() * Math.PI,
  }));
  // Tents and banners hug the circuit like a race-day fairground.
  for (let i = 0; i < track.def.decor.tents; i++) {
    const s = (i / track.def.decor.tents) * track.length + rngRange(rng, -30, 30);
    const side = i % 2 === 0 ? 1 : -1;
    const p = pointAt(track, s, side * rngRange(rng, 30, 44));
    decor.tents.push({ x: p.x, y: p.y, rot: p.angle, tone: rng() });
  }
  for (let i = 0; i < track.def.decor.banners; i++) {
    const s = (i / track.def.decor.banners) * track.length;
    const p = pointAt(track, s, (i % 2 === 0 ? 1 : -1) * (track.halfWidth + 7));
    decor.banners.push({ x: p.x, y: p.y, rot: p.angle, tone: rng() });
  }
  return decor;
}
