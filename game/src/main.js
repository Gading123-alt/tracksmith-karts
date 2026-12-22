// TRACKSMITH KARTS — boot, camera, game loop and screen flow.
// One mechanic, stated plainly: every forge shard a racer collects
// permanently rebuilds one piece of the circuit (shortcut bridge, banked
// corner, boost causeway, drained flats) for every kart, for the rest of
// the race. The track you finish on is a track the racers built.

import { GAME, KEYS, VIEW } from './config.js';
import { clamp, lerp, makeRng } from './engine/math.js';
import { Input } from './engine/input.js';
import { GameAudio } from './engine/audio.js';
import { Particles } from './engine/particles.js';
import {
  PHASE, createChampionship, createRace, drainEvents, stepRace,
} from './engine/race.js';
import { kartSpeed, resetKartToTrack } from './engine/kart.js';
import { TRACKS } from './data/tracks.js';
import { PLAYER_COLORS } from './data/karts.js';
import { drawDecor, drawGround, drawShards, drawTrack } from './render/world.js';
import { drawKarts } from './render/karts.js';
import { drawHud } from './render/hud.js';
import {
  MENU_ITEMS, drawChampionship, drawHowTo, drawMenu, drawPause, drawPodium, menuLayout,
} from './render/screens.js';

const params = new URLSearchParams(location.search);
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const shotName = params.get('shot');
const autoMode = params.get('auto') === '1';
if (shotName) {
  canvas.width = VIEW.shotWidth;
  canvas.height = VIEW.shotHeight;
  canvas.style.aspectRatio = VIEW.shotWidth + ' / ' + VIEW.shotHeight;
  canvas.style.width = VIEW.shotWidth + 'px';
}
const view = { w: canvas.width, h: canvas.height };
canvas.tabIndex = 0;

const input = new Input(canvas);
const audio = new GameAudio();
const particles = new Particles(1234);
const fxRng = makeRng(555);

const state = {
  screen: 'menu', // menu | how | race | podium | championship
  menuIndex: 0,
  colorIndex: 0,
  trackIndex: 0,
  championship: null,
  race: null,
  attract: null,
  paused: false,
  muted: false,
  camera: { x: 0, y: 0, zoom: VIEW.cameraZoom, shake: 0 },
  podiumTimer: 0,
  lastCountBeep: 9,
  shotFreeze: null,
};

function playerColors() {
  return PLAYER_COLORS[state.colorIndex];
}

function startChampionship(mode, trackIndex) {
  state.championship = createChampionship(mode);
  state.championship.raceIndex = trackIndex || 0;
  startRace();
}

function startRace() {
  const champ = state.championship;
  const trackDef = TRACKS[champ.raceIndex % TRACKS.length];
  state.race = createRace(trackDef, champ, {
    autopilot: champ.mode === 'Autopilot Demo' || autoMode,
    playerColors: playerColors(),
  });
  state.screen = 'race';
  state.paused = false;
  state.podiumTimer = 0;
  state.lastCountBeep = 9;
  particles.list.length = 0;
  snapCameraToPlayer();
}

function startAttract() {
  const champ = createChampionship('Autopilot Demo');
  champ.raceIndex = Math.floor(fxRng() * TRACKS.length);
  state.attract = createRace(TRACKS[champ.raceIndex], champ, { autopilot: true });
  state.attract.countdown = 0.01;
}

function snapCameraToPlayer() {
  const race = state.race || state.attract;
  if (!race) return;
  state.camera.x = race.player.x;
  state.camera.y = race.player.y;
  state.camera.zoom = VIEW.cameraZoomSlow;
}

function cameraHelpers() {
  const cam = state.camera;
  const halfW = view.w / 2 / cam.zoom;
  const halfH = view.h / 2 / cam.zoom;
  return {
    x: cam.x,
    y: cam.y,
    viewRect: { x: cam.x - halfW - 30, y: cam.y - halfH - 30, w: halfW * 2 + 60, h: halfH * 2 + 60 },
    visible: (x, y, margin) =>
      Math.abs(x - cam.x) < halfW + margin && Math.abs(y - cam.y) < halfH + margin,
  };
}

function updateCamera(dt) {
  const race = state.screen === 'menu' || state.screen === 'how' ? state.attract : state.race;
  if (!race) return;
  const cam = state.camera;
  if (state.shotFreeze && state.shotFreeze.camera) {
    cam.x = state.shotFreeze.camera.x;
    cam.y = state.shotFreeze.camera.y;
    cam.zoom = state.shotFreeze.camera.zoom;
    return;
  }
  const focus = race.player;
  const speed = kartSpeed(focus);
  const lookX = focus.x + Math.cos(focus.angle) * VIEW.cameraLookAhead * clamp(speed / 50, 0, 1);
  const lookY = focus.y + Math.sin(focus.angle) * VIEW.cameraLookAhead * clamp(speed / 50, 0, 1);
  const inMenu = state.screen === 'menu' || state.screen === 'how';
  const targetZoom = inMenu
    ? 1.55
    : lerp(VIEW.cameraZoomSlow, VIEW.cameraZoom, clamp(speed / 58, 0, 1)) *
      (view.h < 600 ? 0.82 : 1);
  const k = Math.min(1, dt * (inMenu ? 1.2 : 4.2));
  cam.x += (lookX - cam.x) * k;
  cam.y += (lookY - cam.y) * k;
  cam.zoom += (targetZoom - cam.zoom) * Math.min(1, dt * 2.2);
  cam.shake = Math.max(0, cam.shake - dt * 14);
}

function emitKartFx(race, dt) {
  for (const kart of race.karts) {
    const speed = kartSpeed(kart);
    const backX = kart.x - Math.cos(kart.angle) * 3.4;
    const backY = kart.y - Math.sin(kart.angle) * 3.4;
    if (kart.drifting && speed > 22) {
      const tint = kart.driftCharge >= 1 ? '#ffb27a' : kart.driftCharge >= 0.55 ? '#bfe6ff' : '#e8e4da';
      particles.smoke(backX, backY, kart.vx, kart.vy, tint);
      if (fxRng() < 0.5) particles.smoke(backX, backY, kart.vx, kart.vy, tint);
    }
    if (kart.boostTime > 0) {
      particles.flame(backX, backY, kart.angle, kart.boostTier);
      particles.flame(backX, backY, kart.angle, kart.boostTier);
    }
    if (kart.surface === 'grass' && speed > 14 && fxRng() < 0.75) {
      particles.dust(backX, backY, kart.vx, kart.vy);
    }
  }
}

function handleEvents(race) {
  for (const event of drainEvents(race)) {
    if (event.type === 'shard') {
      particles.burst(event.shard.x, event.shard.y, 22, {
        color: ['#ffd23d', '#fff3b0', '#ff7a1a'], speed: 24, life: 0.8, size: 2.2,
      });
      if (event.kart.isPlayer) audio.shard();
    } else if (event.type === 'forge') {
      const forge = event.forge;
      const mid = forge.kind === 'bridge'
        ? forge.c
        : race.track.samples[Math.floor(((forge.from + forge.to) / 2) * race.track.samples.length) % race.track.samples.length];
      particles.forgeSparks(mid.x, mid.y);
      particles.forgeSparks(event.shard.x, event.shard.y);
      if (forge.kind === 'bridge') {
        particles.forgeSparks(forge.a.x, forge.a.y);
        particles.forgeSparks(forge.b.x, forge.b.y);
      }
      state.camera.shake = Math.max(state.camera.shake, 3.2);
      audio.forge();
    } else if (event.type === 'go') {
      audio.countBeep(true);
    } else if (event.type === 'lap' && event.kart.isPlayer) {
      audio.lap();
    } else if (event.type === 'finish' && event.kart.isPlayer) {
      particles.confetti(event.kart.x, event.kart.y);
      audio.fanfare();
    } else if (event.type === 'podium') {
      state.screen = 'podium';
      state.podiumTimer = 0;
    }
  }
}

function stepGame(dt) {
  if (state.screen === 'menu' || state.screen === 'how') {
    if (!state.attract || state.attract.phase === PHASE.PODIUM) startAttract();
    stepRace(state.attract, { throttle: 0, steer: 0, drift: false }, dt);
    drainEvents(state.attract);
    emitKartFx(state.attract, dt);
    return;
  }
  const race = state.race;
  if (!race) return;
  if (state.screen === 'podium') {
    state.podiumTimer += dt;
    if ((autoMode || race.autopilot) && state.podiumTimer > 4) advanceAfterPodium();
    return;
  }
  if (state.screen !== 'race' || state.paused) return;
  if (race.phase === PHASE.COUNTDOWN) {
    const n = Math.ceil(race.countdown);
    if (n !== state.lastCountBeep && n <= 3 && n >= 1) {
      state.lastCountBeep = n;
      audio.countBeep(false);
    }
  }
  const drive = race.autopilot
    ? { throttle: 0, steer: 0, drift: false }
    : input.driveInput();
  stepRace(race, drive, dt);
  handleEvents(race);
  emitKartFx(race, dt);
  const player = race.player;
  audio.engine(clamp(kartSpeed(player) / 62, 0, 1), player.drifting, race.phase === PHASE.RACING);
}

function advanceAfterPodium() {
  const champ = state.championship;
  const isTour = champ.mode === 'Grand Prix' || champ.mode === 'Autopilot Demo';
  if (isTour && champ.raceIndex < TRACKS.length - 1) {
    champ.raceIndex += 1;
    startRace();
  } else if (isTour) {
    state.screen = 'championship';
    state.podiumTimer = 0;
  } else {
    state.screen = 'menu';
    startAttract();
  }
}

function handleMenuInput() {
  if (input.anyGesture) audio.ensure();
  if (state.screen === 'menu') {
    if (input.wasPressed(['ArrowUp', 'KeyW'])) {
      state.menuIndex = (state.menuIndex + MENU_ITEMS.length - 1) % MENU_ITEMS.length;
    }
    if (input.wasPressed(['ArrowDown', 'KeyS'])) {
      state.menuIndex = (state.menuIndex + 1) % MENU_ITEMS.length;
    }
    if (input.wasPressed(['ArrowLeft', 'KeyA'])) {
      state.colorIndex = (state.colorIndex + PLAYER_COLORS.length - 1) % PLAYER_COLORS.length;
    }
    if (input.wasPressed(['ArrowRight', 'KeyD'])) {
      state.colorIndex = (state.colorIndex + 1) % PLAYER_COLORS.length;
    }
    if (input.mouse.clicked) {
      const items = menuLayout(view);
      const hit = items.findIndex((item) =>
        input.mouse.x >= item.x && input.mouse.x <= item.x + item.w &&
        input.mouse.y >= item.y && input.mouse.y <= item.y + item.h);
      if (hit >= 0) {
        state.menuIndex = hit;
        activateMenu();
        return;
      }
      // Colour swatches.
      const baseY = view.h - 66;
      PLAYER_COLORS.forEach((c, i) => {
        const x = 170 + i * 52;
        if (input.mouse.x >= x && input.mouse.x <= x + 42 &&
            input.mouse.y >= baseY - 14 && input.mouse.y <= baseY + 28) {
          state.colorIndex = i;
        }
      });
    }
    if (input.wasPressed(KEYS.confirm)) activateMenu();
  } else if (state.screen === 'how') {
    if (input.wasPressed(KEYS.confirm) || input.mouse.clicked || input.wasPressed(['Escape'])) {
      state.screen = 'menu';
    }
  } else if (state.screen === 'race') {
    if (input.wasPressed(KEYS.pause)) state.paused = !state.paused;
    if (input.wasPressed(KEYS.mute)) {
      state.muted = !state.muted;
      audio.setMuted(state.muted);
    }
    if (input.wasPressed(KEYS.reset) && state.race && !state.race.autopilot) {
      resetKartToTrack(state.race.player, state.race.track);
    }
  } else if (state.screen === 'podium') {
    if (input.wasPressed(KEYS.confirm) || input.mouse.clicked) advanceAfterPodium();
  } else if (state.screen === 'championship') {
    state.podiumTimer += 1 / 60;
    if (input.wasPressed(KEYS.confirm) || input.mouse.clicked ||
        ((autoMode || state.championship.mode === 'Autopilot Demo') && state.podiumTimer > 6)) {
      state.screen = 'menu';
      startAttract();
    }
  }
}

function activateMenu() {
  const item = MENU_ITEMS[state.menuIndex];
  audio.ensure();
  if (item.id === 'gp') startChampionship('Grand Prix', 0);
  else if (item.id === 'single') startChampionship('Single Race', state.trackIndex);
  else if (item.id === 'trial') startChampionship('Time Trial', state.trackIndex);
  else if (item.id === 'demo') startChampionship('Autopilot Demo', 0);
  else if (item.id === 'how') state.screen = 'how';
}

function render(time) {
  const race = state.screen === 'menu' || state.screen === 'how' ? state.attract : state.race;
  ctx.clearRect(0, 0, view.w, view.h);
  if (race) {
    const cam = state.camera;
    const shakeX = cam.shake ? (fxRng() - 0.5) * cam.shake : 0;
    const shakeY = cam.shake ? (fxRng() - 0.5) * cam.shake : 0;
    ctx.save();
    ctx.translate(view.w / 2 + shakeX, view.h / 2 + shakeY);
    ctx.scale(cam.zoom, cam.zoom);
    ctx.translate(-cam.x, -cam.y);
    const helpers = cameraHelpers();
    drawGround(ctx, race.track, helpers);
    drawTrack(ctx, race.track, time);
    drawShards(ctx, race.track, time);
    drawDecor(ctx, race.track, helpers);
    particles.draw(ctx);
    drawKarts(ctx, race.karts, time, helpers);
    ctx.restore();
    if (state.screen === 'race' || state.screen === 'podium') {
      if (state.screen === 'race') drawHud(ctx, race, view);
    }
  }
  if (state.screen === 'menu') drawMenu(ctx, view, state, time);
  else if (state.screen === 'how') drawHowTo(ctx, view);
  else if (state.screen === 'podium' && state.race) drawPodium(ctx, view, state.race, time);
  else if (state.screen === 'championship') drawChampionship(ctx, view, state.championship, time);
  if (state.paused && state.screen === 'race') drawPause(ctx, view);
}

// --- Screenshot staging -------------------------------------------------
// ?shot=cover|forge|final|podium simulates a real autopilot race to a
// representative moment, then freezes it for the camera. Real renders of
// the game's own code, exactly as the starter's shots.json pattern intends.
function stageShot(name) {
  state.championship = createChampionship('Grand Prix');
  const race = createRace(TRACKS[0], state.championship, {
    autopilot: true, playerColors: PLAYER_COLORS[0],
  });
  state.race = race;
  state.screen = 'race';
  race.countdown = 0.01;
  const dt = 1 / 30;
  const idle = { throttle: 0, steer: 0, drift: false };
  const step = () => {
    stepRace(race, idle, dt);
    handleEvents(race);
    emitKartFx(race, dt);
    particles.step(dt);
  };
  if (name === 'cover') {
    // Just after GO: whole grid launching under the gantry, shards ahead,
    // finish line in frame, lap counter reading LAP 1/3.
    for (let i = 0; i < 30 * 0.85; i++) step();
    race.banner = null;
    const start = race.track.samples[0];
    state.shotFreeze = {
      camera: { x: start.x - 16, y: start.y + 12, zoom: 3.35 },
    };
  } else if (name === 'forge') {
    // The moment a third structure rises: banner up, sparks flying,
    // bridges already on the minimap.
    let guard = 0;
    while (race.forgesBuilt < 3 && guard++ < 30 * 120) step();
    // Wait until a kart is actually on the first forged bridge, then frame
    // the bridge itself with the banner of the latest forge still up.
    const bridge = race.track.forges[0];
    guard = 0;
    while (guard++ < 30 * 40) {
      step();
      const near = race.karts.some((k) =>
        Math.hypot(k.x - bridge.c.x, k.y - bridge.c.y) < 34);
      if (near) break;
    }
    const latest = race.track.forges[race.forgesBuilt - 1];
    race.banner = {
      title: latest.name, detail: latest.detail,
      by: latest.builtBy, until: race.time + 2, forge: latest,
    };
    particles.forgeSparks(bridge.c.x, bridge.c.y);
    state.shotFreeze = {
      camera: { x: bridge.c.x, y: bridge.c.y, zoom: 1.85 },
    };
  } else if (name === 'final') {
    // Final lap, charging at the finish with the forged circuit behind.
    let guard = 0;
    while (guard++ < 30 * 300) {
      step();
      const remaining = race.laps * race.track.length - race.player.progress;
      if (race.player.lap >= race.laps && remaining < 210 && remaining > 40) break;
      if (race.phase === PHASE.PODIUM) break;
    }
    state.shotFreeze = {
      camera: { x: race.player.x + 18, y: race.player.y, zoom: 2.5 },
    };
  } else if (name === 'podium') {
    let guard = 0;
    while (race.phase !== PHASE.PODIUM && guard++ < 30 * 420) step();
    state.screen = 'podium';
    state.shotFreeze = { camera: { x: race.player.x, y: race.player.y, zoom: 1.7 } };
  }
  state.camera.x = state.shotFreeze.camera.x;
  state.camera.y = state.shotFreeze.camera.y;
  state.camera.zoom = state.shotFreeze.camera.zoom;
  window.__tracksmith = { shot: name, race, state };
}

// --- Boot ---------------------------------------------------------------
if (shotName) {
  stageShot(shotName);
} else if (autoMode) {
  // Cold-play: no clicks, no keys — the autopilot runs the whole Grand Prix.
  startChampionship('Autopilot Demo', 0);
  window.__tracksmith = { state, get race() { return state.race; } };
} else {
  startAttract();
  snapCameraToPlayer();
  window.__tracksmith = { state, get race() { return state.race; } };
}

let last = performance.now();
let accumulator = 0;
const timeScale = clamp(parseFloat(params.get('speed') || '1') || 1, 1, 40);
function frame(now) {
  requestAnimationFrame(frame);
  let dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (state.shotFreeze) {
    // Frozen race, living frame: shards bob, causeways pulse, sparks settle.
    particles.step(dt * 0.35);
    render(now / 1000);
    input.endFrame();
    return;
  }
  handleMenuInput();
  accumulator += dt * timeScale;
  const stepDt = 1 / 60;
  let steps = 0;
  while (accumulator >= stepDt && steps < 2400) {
    stepGame(stepDt);
    particles.step(stepDt);
    accumulator -= stepDt;
    steps++;
  }
  updateCamera(dt);
  render(now / 1000);
  input.endFrame();
}
requestAnimationFrame(frame);

export { GAME };
