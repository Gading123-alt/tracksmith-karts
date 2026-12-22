// Race state: grid, countdown, laps, shard pickups, forge construction,
// positions, commentary events and championship points. Rendering reads this;
// nothing here draws.

import { FORGE, GAME, POINTS } from '../config.js';
import { makeRng } from './math.js';
import { buildTrack } from './track.js';
import { collideKarts, makeKart, stepKart } from './kart.js';
import { aiInput, autopilotInput } from './ai.js';
import { DRIVERS } from '../data/karts.js';
import { sectorAt } from '../data/tracks.js';
import { commentaryLine } from '../data/commentary.js';

export const PHASE = {
  MENU: 'menu',
  COUNTDOWN: 'countdown',
  RACING: 'racing',
  FINISHED: 'finished',
  PODIUM: 'podium',
};

export function createChampionship(mode) {
  return {
    mode,
    raceIndex: 0,
    points: Object.fromEntries(DRIVERS.map((d) => [d.id, 0])),
    wins: Object.fromEntries(DRIVERS.map((d) => [d.id, 0])),
    history: [],
  };
}

export function createRace(trackDef, championship, options) {
  const opts = options || {};
  const track = buildTrack(trackDef);
  const rng = makeRng(trackDef.seed * 7 + championship.raceIndex * 131 + 17);
  // Grid order: championship standings reversed-ish for drama, player mid-pack
  // in race one so the whole grid is visible in the opening shot.
  const order = DRIVERS.slice();
  if (championship.raceIndex === 0) {
    order.sort((a, b) => (a.id === 'you' ? -1 : b.id === 'you' ? 1 : 0));
    const you = order.shift();
    order.splice(3, 0, you);
  } else {
    order.sort((a, b) => championship.points[b.id] - championship.points[a.id]);
    order.reverse();
  }
  const karts = order.map((driver, i) => {
    const d = driver.id === 'you' && opts.playerColors
      ? {
          ...driver,
          body: opts.playerColors.body,
          trim: opts.playerColors.trim,
          helmet: opts.playerColors.helmet,
        }
      : driver;
    return makeKart(d, i, track, driver.id === 'you');
  });
  const race = {
    track, trackDef, championship, karts, rng,
    mode: championship.mode,
    phase: PHASE.COUNTDOWN,
    countdown: 3.6,
    time: 0,
    laps: GAME.lapsPerRace,
    leaderProgress: 0,
    leaderId: null,
    forgesBuilt: 0,
    banner: null,
    ticker: '',
    tickerUntil: 0,
    events: [],
    finishCount: 0,
    player: karts.find((k) => k.isPlayer),
    autopilot: !!opts.autopilot,
    timeTrial: championship.mode === 'Time Trial',
    startedAt: 0,
  };
  if (race.timeTrial) {
    for (const kart of karts) if (!kart.isPlayer) kart.progress -= 4000;
  }
  say(race, 'start', {});
  return race;
}

export function say(race, kind, vars) {
  race.ticker = commentaryLine(race.rng, kind, vars);
  race.tickerUntil = race.time + 6;
}

function emit(race, type, data) {
  race.events.push({ type, time: race.time, ...data });
}

export function drainEvents(race) {
  const out = race.events;
  race.events = [];
  return out;
}

function collectShard(race, kart, shard) {
  shard.active = false;
  shard.respawnAt = race.time + FORGE.shardRespawnSeconds;
  kart.shardsCollected += 1;
  const next = race.track.forges.find((f) => !f.built);
  if (next) {
    next.built = true;
    next.builtAt = race.time;
    next.rise = 0;
    next.builtBy = kart.driver.name;
    kart.forgesBuilt += 1;
    race.forgesBuilt += 1;
    race.banner = {
      title: next.name,
      detail: next.detail,
      by: kart.driver.name,
      until: race.time + FORGE.bannerSeconds,
      forge: next,
    };
    say(race, 'forge', { name: kart.driver.name, detail: next.detail });
    emit(race, 'forge', { kart, forge: next, shard });
  } else {
    kart.boostTime = Math.max(kart.boostTime, 1.1);
    kart.boostTier = Math.max(kart.boostTier, 1);
    emit(race, 'shardBoost', { kart, shard });
    if (kart.isPlayer) say(race, 'playerShard', {});
  }
  emit(race, 'shard', { kart, shard });
}

function updatePositions(race) {
  const sorted = race.karts.slice().sort((a, b) => {
    if (a.finished && b.finished) return a.finishOrder - b.finishOrder;
    if (a.finished) return -1;
    if (b.finished) return 1;
    return b.progress - a.progress;
  });
  sorted.forEach((kart, i) => {
    kart.position = i + 1;
  });
  race.standings = sorted;
  race.leaderProgress = sorted[0] ? sorted[0].progress : 0;
  const leader = sorted[0];
  if (leader && race.phase === PHASE.RACING && race.leaderId !== leader.driver.id) {
    if (race.leaderId && race.time > 8) {
      const frac = (((leader.prevS % race.track.length) + race.track.length) % race.track.length) / race.track.length;
      say(race, 'leadChange', { name: leader.driver.name, sector: sectorAt(frac) });
    }
    race.leaderId = leader.driver.id;
  }
  return sorted;
}

export function stepRace(race, playerInput, dt) {
  const track = race.track;
  if (race.phase === PHASE.COUNTDOWN) {
    race.countdown -= dt;
    if (race.countdown <= 0) {
      race.phase = PHASE.RACING;
      race.time = 0;
      for (const kart of race.karts) kart.lapStartTime = 0;
      emit(race, 'go', {});
    }
    updatePositions(race);
    return;
  }
  if (race.phase !== PHASE.RACING && race.phase !== PHASE.FINISHED) return;
  race.time += dt;

  for (const forge of track.forges) {
    if (forge.built && forge.rise < 1) {
      forge.rise = Math.min(1, forge.rise + dt / FORGE.buildSeconds);
    }
  }
  for (const shard of track.shards) {
    if (!shard.active && race.time >= shard.respawnAt) shard.active = true;
  }

  for (const kart of race.karts) {
    let input;
    if (kart.finished) {
      input = aiInput(kart, track, race, dt, race.rng);
      input.throttle = Math.min(input.throttle, 0.55);
    } else if (kart.isPlayer && !race.autopilot) {
      input = playerInput;
      kart.topSpeedFactor = 1;
    } else if (kart.isPlayer && race.autopilot) {
      input = autopilotInput(kart, track, race, dt, race.rng);
    } else {
      input = aiInput(kart, track, race, dt, race.rng);
    }
    stepKart(kart, input, track, dt, race.time);

    // Lap bookkeeping from unwrapped progress.
    const lapNow = Math.floor(kart.progress / track.length) + 1;
    if (lapNow > kart.lap && !kart.finished) {
      const lapTime = race.time - kart.lapStartTime;
      if (kart.lap >= 1 && lapTime > 5) {
        kart.lapTimes.push(lapTime);
        kart.bestLap = Math.min(kart.bestLap, lapTime);
      }
      kart.lapStartTime = race.time;
      kart.lap = lapNow;
      if (kart.isPlayer && lapNow === race.laps) say(race, 'finalLap', {});
      emit(race, 'lap', { kart, lap: lapNow });
    }
    if (!kart.finished && kart.progress >= race.laps * track.length) {
      kart.finished = true;
      kart.finishTime = race.time;
      race.finishCount += 1;
      kart.finishOrder = race.finishCount;
      emit(race, 'finish', { kart });
      if (kart.finishOrder === 1) say(race, 'finish', { name: kart.driver.name });
    }

    // Shard pickups: the permanent track rebuild.
    if (!kart.finished) {
      for (const shard of track.shards) {
        if (!shard.active) continue;
        const dx = kart.x - shard.x;
        const dy = kart.y - shard.y;
        if (dx * dx + dy * dy < FORGE.pickupRadius * FORGE.pickupRadius) {
          collectShard(race, kart, shard);
        }
      }
    }
  }
  collideKarts(race.karts);
  updatePositions(race);

  const playerDone = race.player.finished;
  const allDone = race.karts.every((k) => k.finished || race.timeTrial);
  if (race.phase === PHASE.RACING && (allDone || (playerDone && race.time > race.player.finishTime + 2.5))) {
    finishRace(race);
  }
  // Safety: a race can never hang the cold-play test.
  if (race.phase === PHASE.RACING && race.time > 420) finishRace(race);
}

export function finishRace(race) {
  if (race.phase === PHASE.PODIUM) return;
  // Rank unfinished karts by progress behind the finishers.
  const sorted = updatePositions(race);
  sorted.forEach((kart, i) => {
    if (!kart.finished) {
      kart.finished = true;
      kart.finishTime = race.time + (race.laps * race.track.length - kart.progress) / 40;
      kart.finishOrder = i + 1;
    }
  });
  race.phase = PHASE.PODIUM;
  const champ = race.championship;
  const results = sorted.map((kart, i) => ({
    driverId: kart.driver.id,
    name: kart.driver.name,
    position: i + 1,
    points: POINTS[i] || 0,
    time: kart.finishTime,
    bestLap: kart.bestLap,
    shards: kart.shardsCollected,
    forges: kart.forgesBuilt,
  }));
  if (champ.mode === 'Grand Prix' || champ.mode === 'Autopilot Demo') {
    for (const r of results) {
      champ.points[r.driverId] += r.points;
      if (r.position === 1) champ.wins[r.driverId] += 1;
    }
  }
  champ.history.push({ track: race.trackDef.name, results });
  race.results = results;
  emit(race, 'podium', { results });
}

export function championshipStandings(champ) {
  return DRIVERS.map((d) => ({
    driver: d,
    points: champ.points[d.id],
    wins: champ.wins[d.id],
  })).sort((a, b) => b.points - a.points || b.wins - a.wins);
}
