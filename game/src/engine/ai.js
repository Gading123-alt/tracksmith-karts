// Rival drivers and the autopilot share one brain: aim at a point ahead on
// the racing line, brake for curvature, drift the fast corners, hunt forge
// shards when hungry, and take forged bridges once they exist. The player
// kart in Autopilot Demo / cold-play runs this exact code.

import { AI } from '../config.js';
import { clamp, wrapAngle } from './math.js';
import { bridgeCurve, pointAt } from './track.js';
import { forwardSpeed, headingError, kartSpeed } from './kart.js';

function bridgeTarget(track, kart, sNow) {
  for (const forge of track.forges) {
    if (!forge.built || forge.kind !== 'bridge') continue;
    const frac = (((sNow % track.length) + track.length) % track.length) / track.length;
    if (frac > forge.from - 0.035 && frac < forge.to - 0.01) {
      // Aim along the chord, a little ahead of our own projection.
      const curve = bridgeCurve(forge, 24);
      let best = 0;
      let bestD = Infinity;
      for (let i = 0; i < curve.length; i++) {
        const d = (curve[i].x - kart.x) ** 2 + (curve[i].y - kart.y) ** 2;
        if (d < bestD) {
          bestD = d;
          best = i;
        }
      }
      return curve[Math.min(curve.length - 1, best + 6)];
    }
  }
  return null;
}

function shardTarget(track, kart, sNow) {
  const hunger = kart.driver.shardHunger;
  if (hunger < 0.35) return null;
  let best = null;
  let bestAhead = Infinity;
  for (const shard of track.shards) {
    if (!shard.active) continue;
    let ahead = shard.at * track.length - (((sNow % track.length) + track.length) % track.length);
    if (ahead < -20) ahead += track.length;
    if (ahead > 1 && ahead < 30 + 85 * hunger && ahead < bestAhead) {
      best = shard;
      bestAhead = ahead;
    }
  }
  return best;
}

export function aiInput(kart, track, race, dt, rng) {
  const speed = kartSpeed(kart);
  const sNow = kart.prevS;
  kart.laneTimer -= dt;
  if (kart.laneTimer <= 0) {
    kart.laneTimer = 2.5 + rng() * 4;
    kart.laneOffset = (rng() * 2 - 1) * 8.2 * (1.15 - kart.driver.bravery * 0.5);
  }
  if (kart.mistakeTimer > 0) kart.mistakeTimer -= dt;
  else if (rng() < AI.mistakeChancePerSecond * dt * (1.6 - kart.driver.skill)) {
    kart.mistakeTimer = AI.mistakeSeconds;
  }

  const bridge = kart.driver.bravery > 0.55 ? bridgeTarget(track, kart, sNow) : null;
  const shard = bridge ? null : shardTarget(track, kart, sNow);
  let target;
  if (bridge) {
    target = bridge;
  } else if (shard) {
    // Aim the racing line at the shard's side of the road, not at the shard
    // point itself — chasing the point cuts across the infield.
    const look = AI.lookAheadBase + speed * AI.lookAheadPerSpeed;
    target = pointAt(track, sNow + look, shard.side);
  } else {
    const look = AI.lookAheadBase + speed * AI.lookAheadPerSpeed;
    target = pointAt(track, sNow + look, kart.laneOffset);
  }

  const err = headingError(kart, target.x, target.y);
  const steer = clamp(err * 2.4, -1, 1);

  // Corner speed from curvature ahead: brave drivers brake later and less.
  const ahead = pointAt(track, sNow + 34 + speed * 0.7, 0);
  const curve = ahead.curve;
  const cornerSpeed = clamp(62 - curve * 150 * (1.25 - kart.driver.bravery * 0.55), 21, 62);
  let throttle = 1;
  const fSpeed = forwardSpeed(kart);
  if (fSpeed > cornerSpeed + 6) throttle = -0.55;
  else if (fSpeed > cornerSpeed) throttle = 0.15;
  if (Math.abs(err) > 1.15) throttle = Math.min(throttle, 0.1);
  if (kart.mistakeTimer > 0) throttle = Math.min(throttle, 0.25);
  if (kart.surface === 'grass' && fSpeed < 4 && Math.abs(err) > 2.4) throttle = -0.8;

  const wantDrift =
    Math.abs(err) > 0.42 &&
    speed > 30 &&
    kart.driver.driftLove > 0.5 &&
    curve > 0.16;
  const drift = wantDrift || (kart.drifting && kart.driftCharge < 1.0 && Math.abs(err) > 0.12);

  // Rubber-banding, kept honest and small: it compresses the field so the
  // forge race stays contested, it does not decide it.
  const leaderProgress = race ? race.leaderProgress : kart.progress;
  const behind = clamp((leaderProgress - kart.progress) / AI.rubberBandRange, 0, 1);
  kart.topSpeedFactor =
    kart.driver.skill *
    (1 + behind * AI.rubberBandTopSpeed) *
    (kart.progress >= leaderProgress - 1 ? 1 - AI.leaderDrag : 1);
  if (kart.isPlayer && race && race.mode === 'Autopilot Demo') {
    kart.topSpeedFactor = 1.0;
  }
  return { throttle, steer, drift };
}

export function autopilotInput(kart, track, race, dt, rng) {
  // The demo driver is the hungriest smith on the grid: it seeks shards,
  // takes every bridge it forges, and finishes the whole Grand Prix alone.
  const saved = kart.driver.shardHunger;
  kart.driver = { ...kart.driver, shardHunger: 1, bravery: 0.95, driftLove: 0.9 };
  const input = aiInput(kart, track, race, dt, rng);
  kart.driver = { ...kart.driver, shardHunger: saved };
  return input;
}

export { wrapAngle };
