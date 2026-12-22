// Menu, how-to, podium and championship screens. The menu sits over a live
// attract race (autopilot karts forging the circuit behind the title), so
// even the first frame shows the mechanic happening.

import { GAME, PALETTE } from '../config.js';
import { formatTime, ordinal } from '../engine/math.js';
import { panel, text } from './hud.js';
import { TRACKS } from '../data/tracks.js';
import { DRIVERS, PLAYER_COLORS } from '../data/karts.js';
import { championshipStandings } from '../engine/race.js';
import { drawKart } from './karts.js';
import { drawConfettiRain } from './world.js';

export const MENU_ITEMS = [
  { id: 'gp', label: 'GRAND PRIX', detail: '3 circuits · 8 karts · championship points' },
  { id: 'single', label: 'SINGLE RACE', detail: 'Pick a circuit, settle it in 3 laps' },
  { id: 'trial', label: 'TIME TRIAL', detail: 'You, the shards, and the clock' },
  { id: 'demo', label: 'AUTOPILOT DEMO', detail: 'Watch the smith drive it all' },
  { id: 'how', label: 'HOW TO PLAY', detail: 'Controls and the forge rule' },
];

export function menuLayout(view) {
  const items = MENU_ITEMS.map((item, i) => ({
    ...item,
    x: view.w / 2 - 300,
    y: 300 + i * 66,
    w: 600,
    h: 56,
  }));
  return items;
}

export function drawMenu(ctx, view, state, time) {
  ctx.save();
  const grad = ctx.createLinearGradient(0, 0, 0, view.h);
  grad.addColorStop(0, '#141824b8');
  grad.addColorStop(0.45, '#14182466');
  grad.addColorStop(1, '#141824c9');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, view.w, view.h);
  // Title block.
  text(ctx, '◆ TRACKSMITH ◆', view.w / 2, 92, 30, PALETTE.gold, 'center');
  ctx.save();
  ctx.shadowColor = '#000000aa';
  ctx.shadowOffsetY = 5;
  text(ctx, 'KARTS', view.w / 2, 168, 104, '#ffffff', 'center');
  ctx.restore();
  text(ctx, 'EVERY PICKUP REBUILDS THE CIRCUIT.', view.w / 2, 228, 27, PALETTE.ember, 'center');
  text(ctx, 'Collect forge shards: shortcut bridges, banked corners and boost causeways',
    view.w / 2, 260, 19, '#e8eef7', 'center', 700);
  text(ctx, 'rise out of the ground and stay there. Lap three is a track you built.',
    view.w / 2, 284, 19, '#e8eef7', 'center', 700);
  // Menu buttons.
  const items = menuLayout(view);
  items.forEach((item, i) => {
    const selected = state.menuIndex === i;
    ctx.save();
    ctx.fillStyle = selected ? PALETTE.ember : '#141824d9';
    ctx.strokeStyle = selected ? '#ffd23d' : '#ffffff33';
    ctx.lineWidth = selected ? 3 : 1.5;
    ctx.beginPath();
    ctx.roundRect(item.x, item.y, item.w, item.h, 14);
    ctx.fill();
    ctx.stroke();
    text(ctx, (selected ? '▶ ' : '') + item.label, item.x + 26, item.y + 29, 26,
      selected ? '#ffffff' : PALETTE.paper);
    text(ctx, item.detail, item.x + item.w - 24, item.y + 30, 16,
      selected ? '#ffe9bd' : '#9fb2c8', 'right', 700);
    ctx.restore();
  });
  // Kart colour picker + circuit strip along the bottom.
  const baseY = view.h - 66;
  text(ctx, 'YOUR KART:', 40, baseY + 8, 17, '#cfd8e6');
  PLAYER_COLORS.forEach((c, i) => {
    const x = 170 + i * 52;
    ctx.save();
    ctx.fillStyle = c.body;
    ctx.strokeStyle = state.colorIndex === i ? '#ffd23d' : '#ffffff44';
    ctx.lineWidth = state.colorIndex === i ? 4 : 2;
    ctx.beginPath();
    ctx.roundRect(x, baseY - 14, 42, 42, 10);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  });
  text(ctx, PLAYER_COLORS[state.colorIndex].name, 170, baseY + 44, 15, '#ffe9bd');
  text(ctx, TRACKS.map((t) => t.name).join('  ·  '), view.w - 40, baseY + 8, 18,
    '#cfd8e6', 'right', 700);
  text(ctx, '8 karts · 12 shards · 8 permanent forges per circuit · 3 laps',
    view.w - 40, baseY + 36, 15, '#9fb2c8', 'right', 700);
  ctx.restore();
}

export function drawHowTo(ctx, view) {
  ctx.save();
  ctx.fillStyle = '#141824d9';
  ctx.fillRect(0, 0, view.w, view.h);
  panel(ctx, view.w / 2 - 470, 56, 940, view.h - 112, '#1b2133f2');
  text(ctx, 'HOW TO PLAY', view.w / 2, 112, 44, PALETTE.gold, 'center');
  const lines = [
    ['DRIVE', 'Arrow keys or WASD. Mouse: hold left / right side to steer.'],
    ['DRIFT', 'Hold SHIFT or SPACE through a corner, release for a boost.'],
    ['FORGE', 'Drive through a golden forge shard. It permanently rebuilds'],
    ['', 'one piece of the circuit — for every kart, for the whole race.'],
    ['BRIDGES', 'Forged shortcuts cut whole corners. Take them or lose time.'],
    ['BANKS', 'Banked corners hold full speed. Attack them flat out.'],
    ['CAUSEWAYS', 'Glowing plates boost you down the straight.'],
    ['WIN', 'Cross the finish first after 3 laps. Grand Prix: most points'],
    ['', 'across Anvil Meadow, Cinder Harbour and Bellows Peak.'],
    ['KEYS', 'P pause · R back to track · M mute · Enter confirm'],
  ];
  lines.forEach(([head, body], i) => {
    const y = 176 + i * 42;
    if (head) text(ctx, head, view.w / 2 - 420, y, 21, PALETTE.ember);
    text(ctx, body, view.w / 2 - 250, y, 20, '#e8eef7', 'left', 700);
  });
  text(ctx, 'Press ENTER or click to go back', view.w / 2, view.h - 96, 19, '#9fb2c8', 'center', 700);
  ctx.restore();
}

export function drawPodium(ctx, view, race, time) {
  ctx.save();
  ctx.fillStyle = '#141824b3';
  ctx.fillRect(0, 0, view.w, view.h);
  drawConfettiRain(ctx, view.w, view.h, time, race.trackDef.seed);
  const results = race.results || [];
  const winner = results[0];
  const compact = view.h < 600;
  text(ctx, race.trackDef.name.toUpperCase() + ' — RESULTS', view.w / 2, compact ? 34 : 64, 30, '#9fb2c8', 'center');
  if (winner) {
    text(ctx, winner.name + ' WINS', view.w / 2, compact ? 78 : 118, compact ? 48 : 62,
      winner.driverId === 'you' ? PALETTE.gold : '#ffffff', 'center');
    text(ctx, 'on a circuit with ' + race.forgesBuilt + ' forged rebuilds that did not exist at the start',
      view.w / 2, compact ? 112 : 158, 20, '#ffe9bd', 'center', 700);
  }
  // Podium blocks for the top three, with their karts on top.
  const podiumX = [view.w / 2, view.w / 2 - 240, view.w / 2 + 240];
  const podiumH = compact ? [104, 74, 54] : [150, 104, 76];
  const podiumY = compact ? 292 : 452;
  [0, 1, 2].forEach((rank) => {
    const r = results[rank];
    if (!r) return;
    const x = podiumX[rank];
    const h = podiumH[rank];
    ctx.fillStyle = ['#ffc53d', '#c8d2de', '#d08a4e'][rank];
    ctx.beginPath();
    ctx.roundRect(x - 92, podiumY - h, 184, h, 10);
    ctx.fill();
    ctx.fillStyle = '#14182422';
    ctx.fillRect(x - 92, podiumY - h, 184, 14);
    text(ctx, ordinal(rank + 1), x, podiumY - h + (compact ? 32 : 44), compact ? 32 : 40, '#141824', 'center');
    text(ctx, r.name, x, podiumY - 16, 24, '#141824', 'center');
    const kart = race.karts.find((k) => k.driver.id === r.driverId);
    if (kart) {
      ctx.save();
      ctx.translate(x, podiumY - h - (compact ? 16 : 34));
      const gs = compact ? 1.9 : 2.6;
      ctx.scale(gs, gs);
      const ghost = { ...kart, x: 0, y: 0, angle: -0.35 };
      drawKart(ctx, ghost, time, false);
      ctx.restore();
    }
  });
  // Full classification table.
  const tableX = view.w / 2 - 430;
  const tableY = compact ? 306 : 486;
  panel(ctx, tableX, tableY, 860, compact ? 128 : 196);
  results.forEach((r, i) => {
    const col = i < 4 ? 0 : 1;
    const row = i % 4;
    const x = tableX + 28 + col * 430;
    const y = tableY + (compact ? 24 + row * 29 : 36 + row * 42);
    const driver = DRIVERS.find((d) => d.id === r.driverId);
    ctx.fillStyle = driver ? driver.body : '#888';
    ctx.beginPath();
    ctx.roundRect(x, y - 11, 22, 22, 5);
    ctx.fill();
    text(ctx, `${r.position}. ${r.name}`, x + 32, y + 1, 20,
      r.driverId === 'you' ? PALETTE.gold : '#ffffff');
    text(ctx, formatTime(r.time), x + 210, y + 1, 17, '#cfd8e6', 'left', 700);
    text(ctx, `◆${r.forges}  +${r.points} pts`, x + 392, y + 1, 17, PALETTE.gold, 'right', 700);
  });
  const champ = race.championship;
  const more = champ.raceIndex < TRACKS.length - 1 &&
    (champ.mode === 'Grand Prix' || champ.mode === 'Autopilot Demo');
  text(ctx, more ? 'Press ENTER for the next circuit' : 'Press ENTER for the championship table',
    view.w / 2, view.h - 34, 20, '#ffffff', 'center', 700);
  ctx.restore();
}

export function drawChampionship(ctx, view, champ, time) {
  ctx.save();
  ctx.fillStyle = '#141824c9';
  ctx.fillRect(0, 0, view.w, view.h);
  drawConfettiRain(ctx, view.w, view.h, time, 42);
  const standings = championshipStandings(champ);
  const champion = standings[0];
  text(ctx, 'TRACKSMITH GRAND PRIX', view.w / 2, 84, 30, '#9fb2c8', 'center');
  text(ctx, champion.driver.name + ' IS CHAMPION', view.w / 2, 146, 58,
    champion.driver.id === 'you' ? PALETTE.gold : '#ffffff', 'center');
  text(ctx, '“' + champion.driver.motto + '”', view.w / 2, 192, 21, '#ffe9bd', 'center', 700);
  const x = view.w / 2 - 360;
  const y = 238;
  panel(ctx, x, y, 720, 60 + standings.length * 46);
  standings.forEach((row, i) => {
    const rowY = y + 48 + i * 46;
    if (row.driver.id === 'you') {
      ctx.fillStyle = '#ff7a1a33';
      ctx.beginPath();
      ctx.roundRect(x + 10, rowY - 19, 700, 38, 9);
      ctx.fill();
    }
    ctx.fillStyle = row.driver.body;
    ctx.beginPath();
    ctx.roundRect(x + 24, rowY - 13, 26, 26, 6);
    ctx.fill();
    text(ctx, `${i + 1}. ${row.driver.driver}`, x + 64, rowY + 1, 23,
      row.driver.id === 'you' ? PALETTE.gold : '#ffffff');
    text(ctx, row.wins + (row.wins === 1 ? ' win' : ' wins'), x + 520, rowY + 1, 18, '#9fb2c8', 'right', 700);
    text(ctx, row.points + ' pts', x + 686, rowY + 1, 23, PALETTE.gold, 'right');
  });
  text(ctx, 'Press ENTER to race again', view.w / 2, view.h - 42, 20, '#ffffff', 'center', 700);
  ctx.restore();
}

export function drawPause(ctx, view) {
  ctx.save();
  ctx.fillStyle = '#141824a8';
  ctx.fillRect(0, 0, view.w, view.h);
  text(ctx, 'PAUSED', view.w / 2, view.h / 2 - 30, 64, '#ffffff', 'center');
  text(ctx, 'P to resume · R back to track · M mute', view.w / 2, view.h / 2 + 30, 21,
    '#cfd8e6', 'center', 700);
  ctx.restore();
}

export { GAME };
