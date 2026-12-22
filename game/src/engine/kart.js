// Kart physics: arcade heading + velocity with lateral grip, drift charge,
// boost, surface response and kart-to-kart contact. Deterministic per step.

import { DRIFT, KART } from '../config.js';
import { clamp, wrapAngle } from './math.js';
import { nearestOnTrack, pointAt, surfaceAt } from './track.js';

export function makeKart(driver, gridSlot, track, isPlayer) {
  const row = Math.floor(gridSlot / 2);
  const col = gridSlot % 2;
  const back = 16 + row * 11;
  const lateral = col === 0 ? -5.2 : 5.2;
  const p = pointAt(track, track.length - back, lateral);
  const near = nearestOnTrack(track, p.x, p.y, 0);
  return {
    driver, isPlayer,
    x: p.x, y: p.y, angle: p.angle,
    vx: 0, vy: 0,
    steerVisual: 0,
    drifting: false, driftDir: 0, driftCharge: 0,
    boostTime: 0, boostTier: 0,
    progress: -back, prevS: near.s, sampleIndex: near.index,
    lateral: near.lateral, surface: 'asphalt',
    lap: 1, lapStartTime: 0, lapTimes: [], bestLap: Infinity,
    finished: false, finishTime: 0, finishOrder: 0,
    shardsCollected: 0, forgesBuilt: 0,
    position: gridSlot + 1,
    laneOffset: lateral, laneTimer: 2.5 + gridSlot * 0.8,
    mistakeTimer: 0, offroadTime: 0,
    wheelSpin: 0, smokeTimer: 0,
    wrongWay: false,
  };
}

export function kartSpeed(kart) {
  return Math.hypot(kart.vx, kart.vy);
}

export function forwardSpeed(kart) {
  return kart.vx * Math.cos(kart.angle) + kart.vy * Math.sin(kart.angle);
}

// input: { throttle -1..1, steer -1..1, drift bool }
export function stepKart(kart, input, track, dt, raceTime) {
  const near = nearestOnTrack(track, kart.x, kart.y, kart.sampleIndex);
  kart.sampleIndex = near.index;
  kart.lateral = near.lateral;
  const surface = surfaceAt(track, kart.x, kart.y, near);
  kart.surface = surface.kind;
  if (surface.boost && kart.causewayCooldown <= 0) {
    kart.boostTime = Math.max(kart.boostTime, 1.15);
    kart.boostTier = Math.max(kart.boostTier, 1);
    kart.causewayCooldown = 2.2;
  }
  kart.causewayCooldown = Math.max(0, (kart.causewayCooldown || 0) - dt);

  const fx = Math.cos(kart.angle);
  const fy = Math.sin(kart.angle);
  const rx = -fy;
  const ry = fx;
  let fSpeed = kart.vx * fx + kart.vy * fy;
  let rSpeed = kart.vx * rx + kart.vy * ry;
  const speed = Math.hypot(kart.vx, kart.vy);

  const wantDrift = input.drift && speed > DRIFT.minSpeed && Math.abs(input.steer) > 0.15;
  if (wantDrift && !kart.drifting) {
    kart.drifting = true;
    kart.driftDir = Math.sign(input.steer);
    kart.driftCharge = 0;
  }
  if (kart.drifting) {
    if (!input.drift || speed < 14) {
      // Release: pay out the charged boost.
      if (kart.driftCharge >= DRIFT.orangeAt) {
        kart.boostTime = Math.max(kart.boostTime, DRIFT.orangeBoostSeconds);
        kart.boostTier = 2;
      } else if (kart.driftCharge >= DRIFT.blueAt) {
        kart.boostTime = Math.max(kart.boostTime, DRIFT.blueBoostSeconds);
        kart.boostTier = Math.max(kart.boostTier, 1);
      }
      kart.drifting = false;
      kart.driftCharge = 0;
    } else {
      kart.driftCharge = Math.min(1.35, kart.driftCharge + DRIFT.chargePerSecond * dt);
    }
  }

  const steerAuthority = clamp(speed / 18, 0, 1) * (fSpeed < -0.5 ? -1 : 1);
  const steerRate = kart.drifting ? KART.driftSteerRate : KART.steerRate;
  kart.angle += input.steer * steerRate * steerAuthority * dt;
  kart.steerVisual += (input.steer - kart.steerVisual) * Math.min(1, dt * 10);

  const boosting = kart.boostTime > 0;
  if (boosting) kart.boostTime -= dt;
  else kart.boostTier = 0;
  const topSpeed =
    (boosting ? KART.boostTopSpeed : KART.topSpeed) *
    surface.topSpeedFactor *
    (kart.topSpeedFactor || 1);

  if (input.throttle > 0) {
    const power = KART.enginePower * input.throttle * (boosting ? 1.5 : 1);
    fSpeed += power * dt * clamp(1 - fSpeed / (topSpeed * 1.25), 0.12, 1);
  } else if (input.throttle < 0) {
    if (fSpeed > 1) fSpeed -= KART.brakePower * dt;
    else fSpeed = Math.max(-16, fSpeed - KART.reversePower * dt);
  }
  if (boosting) fSpeed += DRIFT.boostPower * dt * clamp(1 - fSpeed / (topSpeed * 1.3), 0, 1);
  if (fSpeed > topSpeed) fSpeed -= (fSpeed - topSpeed) * Math.min(1, dt * 1.8);

  const grip = (kart.drifting ? KART.driftGrip : KART.grip) * surface.grip;
  rSpeed -= rSpeed * Math.min(1, grip * dt);
  const drag = KART.drag + (surface.kind === 'grass' ? 0.9 : 0);
  fSpeed -= fSpeed * drag * dt;
  if (Math.abs(fSpeed) < 0.4 && input.throttle === 0) fSpeed = 0;

  const nfx = Math.cos(kart.angle);
  const nfy = Math.sin(kart.angle);
  kart.vx = nfx * fSpeed + -nfy * rSpeed;
  kart.vy = nfy * fSpeed + nfx * rSpeed;
  kart.x += kart.vx * dt;
  kart.y += kart.vy * dt;
  kart.wheelSpin += fSpeed * dt * 0.55;
  if (surface.kind === 'grass' && speed > 12) kart.offroadTime += dt;

  // Unwrapped race progress along the centerline. Shortcut bridges make s
  // jump ahead as the chord nears its far end — that jump IS the reward, so
  // accept it, clamped only against teleport-scale noise.
  const after = nearestOnTrack(track, kart.x, kart.y, kart.sampleIndex);
  kart.sampleIndex = after.index;
  let delta = after.s - kart.prevS;
  if (delta > track.length / 2) delta -= track.length;
  if (delta < -track.length / 2) delta += track.length;
  delta = clamp(delta, -40, 46);
  kart.progress += delta;
  kart.prevS = after.s;
  kart.wrongWay = delta < -0.35 && speed > 10;
  return surface;
}

export function collideKarts(karts) {
  for (let i = 0; i < karts.length; i++) {
    for (let j = i + 1; j < karts.length; j++) {
      const a = karts[i];
      const b = karts[j];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const d2 = dx * dx + dy * dy;
      const min = KART.radius * 2;
      if (d2 > min * min || d2 === 0) continue;
      const d = Math.sqrt(d2);
      const push = ((min - d) / d) * 0.5;
      a.x -= dx * push;
      a.y -= dy * push;
      b.x += dx * push;
      b.y += dy * push;
      const rvx = b.vx - a.vx;
      const rvy = b.vy - a.vy;
      const along = (rvx * dx + rvy * dy) / d;
      if (along < 0) {
        const impulse = -along * 0.42;
        a.vx -= (dx / d) * impulse;
        a.vy -= (dy / d) * impulse;
        b.vx += (dx / d) * impulse;
        b.vy += (dy / d) * impulse;
      }
    }
  }
}

export function resetKartToTrack(kart, track) {
  const p = pointAt(track, kart.prevS, 0);
  kart.x = p.x;
  kart.y = p.y;
  kart.angle = p.angle;
  kart.vx = 0;
  kart.vy = 0;
  kart.drifting = false;
  kart.driftCharge = 0;
  const near = nearestOnTrack(track, kart.x, kart.y, kart.sampleIndex);
  kart.sampleIndex = near.index;
  kart.prevS = near.s;
}

export function headingError(kart, targetX, targetY) {
  return wrapAngle(Math.atan2(targetY - kart.y, targetX - kart.x) - kart.angle);
}
