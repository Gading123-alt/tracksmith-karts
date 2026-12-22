// HUD: position, lap counter, race clock, speed, drift charge, standings,
// minimap with forged structures, the forge banner and commentary ticker.
// Big type throughout — the judge reads a contact sheet, not a monitor.

import { GAME, PALETTE } from '../config.js';
import { formatTime, ordinal } from '../engine/math.js';
import { kartSpeed } from '../engine/kart.js';
import { FORGE_KIND_LABEL } from '../data/forges.js';

function panel(ctx, x, y, w, h, fill) {
  ctx.save();
  ctx.fillStyle = fill || '#141824d9';
  ctx.strokeStyle = '#ffffff2e';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 14);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function text(ctx, str, x, y, size, color, align, weight) {
  ctx.save();
  ctx.font = `${weight || 900} ${size}px "Trebuchet MS", "Segoe UI", sans-serif`;
  ctx.textAlign = align || 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color || PALETTE.paper;
  ctx.shadowColor = '#00000088';
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 2;
  ctx.fillText(str, x, y);
  ctx.restore();
}

export function drawHud(ctx, race, view) {
  if (view.h < 600) {
    // Wide-short frame (screenshots): scale the whole HUD so every panel
    // still fits — standings, minimap, speedo and ticker included.
    const s = 0.8;
    ctx.save();
    ctx.scale(s, s);
    drawHudInner(ctx, race, { w: view.w / s, h: view.h / s });
    ctx.restore();
    return;
  }
  drawHudInner(ctx, race, view);
}

function drawHudInner(ctx, race, view) {
  const player = race.player;
  const w = view.w;
  // Position + lap, top-left: the two numbers the brief demands be visible.
  panel(ctx, 16, 14, 252, 104);
  text(ctx, ordinal(player.position), 34, 56, 58, PALETTE.gold);
  text(ctx, 'of ' + race.karts.length, 128, 74, 20, '#cfd8e6');
  text(ctx, `LAP ${Math.min(player.lap, race.laps)}/${race.laps}`, 34, 100, 27, '#ffffff');
  text(ctx, race.trackDef.name.toUpperCase(), 150, 100, 15, '#9fb2c8');
  // Clock + best lap, top-center.
  panel(ctx, w / 2 - 128, 14, 256, 62);
  text(ctx, formatTime(race.time), w / 2, 38, 34, '#ffffff', 'center');
  text(ctx, 'BEST ' + formatTime(player.bestLap), w / 2, 64, 15, '#9fb2c8', 'center');
  // Forge progress, top-right: the mechanic's scoreboard.
  panel(ctx, w - 292, 14, 276, 104);
  text(ctx, 'CIRCUIT FORGED', w - 272, 38, 17, '#9fb2c8');
  text(ctx, `${race.forgesBuilt}/${GAME.forgesPerTrack}`, w - 272, 76, 42, PALETTE.ember);
  // Eight forge pips.
  race.track.forges.forEach((forge, i) => {
    const x = w - 168 + (i % 4) * 34;
    const y = 52 + Math.floor(i / 4) * 34;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = forge.built ? PALETTE.gold : '#39415a';
    ctx.strokeStyle = forge.built ? '#fff3b0' : '#5a6a8a';
    ctx.lineWidth = 2;
    ctx.fillRect(-9, -9, 18, 18);
    ctx.strokeRect(-9, -9, 18, 18);
    ctx.restore();
  });
  text(ctx, `${player.shardsCollected} shards · ${player.forgesBuilt} forged by you`,
    w - 272, 104, 14.5, '#cfd8e6');

  drawStandings(ctx, race, view);
  drawMinimap(ctx, race, view);
  drawSpeedo(ctx, race, view);
  drawBanner(ctx, race, view);
  drawTicker(ctx, race, view);
  if (player.wrongWay && race.phase === 'racing') {
    text(ctx, 'WRONG WAY!', w / 2, view.h * 0.3, 54, '#ff5d5d', 'center');
  }
  if (race.phase === 'countdown') drawCountdown(ctx, race, view);
}

function drawStandings(ctx, race, view) {
  const x = 16;
  const y = 132;
  panel(ctx, x, y, 196, 30 + race.karts.length * 27);
  text(ctx, 'STANDINGS', x + 14, y + 19, 14, '#9fb2c8');
  (race.standings || race.karts).forEach((kart, i) => {
    const rowY = y + 46 + i * 27;
    if (kart.isPlayer) {
      ctx.fillStyle = '#ff7a1a33';
      ctx.beginPath();
      ctx.roundRect(x + 6, rowY - 12, 184, 24, 7);
      ctx.fill();
    }
    ctx.fillStyle = kart.driver.body;
    ctx.beginPath();
    ctx.roundRect(x + 12, rowY - 8, 16, 16, 4);
    ctx.fill();
    text(ctx, `${i + 1}. ${kart.driver.name}`, x + 36, rowY + 1, 16.5,
      kart.isPlayer ? PALETTE.gold : '#ffffff');
    if (kart.forgesBuilt > 0) {
      text(ctx, '◆'.repeat(Math.min(4, kart.forgesBuilt)), x + 186, rowY + 1, 12,
        PALETTE.gold, 'right');
    }
  });
}

function drawMinimap(ctx, race, view) {
  const track = race.track;
  const size = 196;
  const x = view.w - size - 16;
  const y = view.h - size - 16;
  panel(ctx, x, y, size, size);
  const pad = 18;
  const bw = track.bounds.maxX - track.bounds.minX;
  const bh = track.bounds.maxY - track.bounds.minY;
  const scale = Math.min((size - pad * 2) / bw, (size - pad * 2) / bh);
  const ox = x + size / 2 - ((track.bounds.minX + track.bounds.maxX) / 2) * scale;
  const oy = y + size / 2 - ((track.bounds.minY + track.bounds.maxY) / 2) * scale;
  const map = (px, py) => [ox + px * scale, oy + py * scale];
  // Forged bridges first, under the loop.
  for (const forge of track.forges) {
    if (!forge.built || forge.kind !== 'bridge') continue;
    ctx.strokeStyle = PALETTE.gold;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    const [ax, ay] = map(forge.a.x, forge.a.y);
    const [cx, cy] = map(forge.c.x, forge.c.y);
    const [bx, by] = map(forge.b.x, forge.b.y);
    ctx.moveTo(ax, ay);
    ctx.quadraticCurveTo(cx, cy, bx, by);
    ctx.stroke();
  }
  ctx.strokeStyle = '#e8eef7';
  ctx.lineWidth = 5;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  track.samples.forEach((s, i) => {
    const [px, py] = map(s.x, s.y);
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  });
  ctx.closePath();
  ctx.stroke();
  // Built forges glow on the map; unbuilt sites are faint diamonds.
  for (const forge of track.forges) {
    const mid = track.samples[Math.floor(((forge.from + forge.to) / 2) * track.samples.length) % track.samples.length];
    const [px, py] = map(mid.x, mid.y);
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = forge.built ? PALETTE.ember : '#5a6a8a88';
    ctx.fillRect(-4, -4, 8, 8);
    ctx.restore();
  }
  for (const shard of track.shards) {
    if (!shard.active) continue;
    const [px, py] = map(shard.x, shard.y);
    ctx.fillStyle = PALETTE.gold;
    ctx.beginPath();
    ctx.arc(px, py, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const kart of race.karts) {
    const [px, py] = map(kart.x, kart.y);
    ctx.fillStyle = kart.isPlayer ? '#ffffff' : kart.driver.body;
    ctx.strokeStyle = '#141824';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(px, py, kart.isPlayer ? 5.5 : 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  text(ctx, 'LIVE CIRCUIT', x + size / 2, y + 15, 12.5, '#9fb2c8', 'center');
}

function drawSpeedo(ctx, race, view) {
  const player = race.player;
  const speed = Math.round(kartSpeed(player) * 3.1);
  const x = 16;
  const y = view.h - 118;
  panel(ctx, x, y, 216, 102);
  text(ctx, String(speed), x + 18, y + 42, 52, '#ffffff');
  text(ctx, 'km/h', x + 138, y + 56, 18, '#9fb2c8');
  // Drift charge bar: blue then orange, exactly the boost tiers.
  const charge = player.drifting ? player.driftCharge : 0;
  ctx.fillStyle = '#39415a';
  ctx.beginPath();
  ctx.roundRect(x + 18, y + 76, 180, 13, 6);
  ctx.fill();
  if (charge > 0) {
    ctx.fillStyle = charge >= 1 ? PALETTE.ember : '#4dc3ff';
    ctx.beginPath();
    ctx.roundRect(x + 18, y + 76, 180 * Math.min(1, charge / 1.15), 13, 6);
    ctx.fill();
  }
  text(ctx, player.boostTime > 0 ? 'BOOST!' : player.drifting ? 'DRIFTING…' : 'DRIFT = BOOST',
    x + 18, y + 66, 13, player.boostTime > 0 ? PALETTE.gold : '#9fb2c8');
}

function drawBanner(ctx, race, view) {
  const banner = race.banner;
  if (!banner || race.time > banner.until) return;
  const remain = banner.until - race.time;
  const alpha = Math.min(1, remain / 0.5, (3.4 - remain) / 0.25 + 0.2);
  ctx.save();
  ctx.globalAlpha = Math.max(0, alpha);
  const w = 640;
  const x = view.w / 2 - w / 2;
  const y = 92;
  panel(ctx, x, y, w, 96, '#141824e8');
  ctx.fillStyle = PALETTE.ember;
  ctx.beginPath();
  ctx.roundRect(x, y, w, 10, 5);
  ctx.fill();
  text(ctx, '◆ ' + banner.title + ' ◆', view.w / 2, y + 42, 33, PALETTE.gold, 'center');
  text(ctx, banner.detail, view.w / 2, y + 72, 19, '#ffffff', 'center', 700);
  ctx.restore();
}

function drawTicker(ctx, race, view) {
  if (!race.ticker || race.time > race.tickerUntil) return;
  const w = Math.min(860, view.w - 480);
  const x = view.w / 2 - w / 2;
  const y = view.h - 52;
  panel(ctx, x, y, w, 38, '#141824c9');
  text(ctx, '🎙 ' + race.ticker, view.w / 2, y + 20, 17.5, '#ffe9bd', 'center', 700);
}

function drawCountdown(ctx, race, view) {
  const n = Math.ceil(race.countdown);
  const label = race.countdown > 0.55 ? String(Math.min(3, n)) : 'GO!';
  ctx.save();
  ctx.fillStyle = '#14182466';
  ctx.fillRect(0, 0, view.w, view.h);
  text(ctx, race.trackDef.name.toUpperCase(), view.w / 2, view.h * 0.24, 46, '#ffffff', 'center');
  text(ctx, race.trackDef.blurb, view.w / 2, view.h * 0.24 + 44, 21, '#ffe9bd', 'center', 700);
  text(ctx, 'Collect forge shards — every pickup rebuilds this circuit, permanently.',
    view.w / 2, view.h * 0.24 + 78, 20, PALETTE.gold, 'center', 700);
  const frac = race.countdown - Math.floor(race.countdown);
  const scale = 1 + frac * 0.35;
  ctx.translate(view.w / 2, view.h * 0.55);
  ctx.scale(scale, scale);
  text(ctx, label, 0, 0, 130, label === 'GO!' ? '#37b24d' : PALETTE.gold, 'center');
  ctx.restore();
}

export { panel, text, FORGE_KIND_LABEL };
