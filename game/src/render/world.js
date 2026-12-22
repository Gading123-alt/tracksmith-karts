// World rendering: meadow, asphalt, kerbs, forged structures rising out of
// the ground, shards, fairground decor and the start gantry. Everything is
// drawn from the same geometry the physics uses — a bridge you can see is a
// bridge you can drive.

import { PALETTE } from '../config.js';
import { bridgeCurve, pointAt } from '../engine/track.js';
import { makeRng } from '../engine/math.js';

function pathFromSamples(ctx, samples, offset) {
  ctx.beginPath();
  for (let i = 0; i <= samples.length; i++) {
    const s = samples[i % samples.length];
    const x = s.x + s.nx * offset;
    const y = s.y + s.ny * offset;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

function strokeCenterline(ctx, track, width, style, dash) {
  ctx.save();
  ctx.lineWidth = width;
  ctx.strokeStyle = style;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  if (dash) ctx.setLineDash(dash);
  pathFromSamples(ctx, track.samples, 0);
  ctx.stroke();
  ctx.restore();
}

export function drawGround(ctx, track, camera) {
  const def = track.def;
  const view = camera.viewRect;
  ctx.fillStyle = def.ground[0];
  ctx.fillRect(view.x, view.y, view.w, view.h);
  // Mown stripes: broad diagonal bands, seeded per circuit.
  ctx.save();
  ctx.beginPath();
  ctx.rect(view.x, view.y, view.w, view.h);
  ctx.clip();
  ctx.translate(camera.x, camera.y);
  ctx.rotate(-0.5);
  const band = 46;
  const span = Math.max(view.w, view.h) * 1.4;
  for (let i = -Math.ceil(span / band); i < Math.ceil(span / band); i++) {
    if (i % 2 === 0) continue;
    ctx.fillStyle = def.ground[1];
    ctx.globalAlpha = 0.55;
    ctx.fillRect(i * band, -span, band, span * 2);
  }
  ctx.restore();
  ctx.globalAlpha = 1;
  // Ponds.
  for (const pond of track.decor.ponds) {
    ctx.save();
    ctx.translate(pond.x, pond.y);
    ctx.rotate(pond.rot);
    ctx.fillStyle = '#2c5f7c';
    ctx.beginPath();
    ctx.ellipse(0, 2, pond.rx, pond.ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = def.water;
    ctx.beginPath();
    ctx.ellipse(0, 0, pond.rx, pond.ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff55';
    ctx.beginPath();
    ctx.ellipse(-pond.rx * 0.3, -pond.ry * 0.3, pond.rx * 0.45, pond.ry * 0.3, -0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  // Flower speckle.
  const flowerColors = ['#ffffff', '#ffd23d', '#ff8fab', '#c77dff'];
  for (const f of track.decor.flowers) {
    if (!camera.visible(f.x, f.y, 4)) continue;
    ctx.fillStyle = flowerColors[Math.floor(f.tone * flowerColors.length)];
    ctx.beginPath();
    ctx.arc(f.x, f.y, 0.9, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function drawTrack(ctx, track, time) {
  const hw = track.halfWidth;
  // Forged drained flats go under the asphalt edge.
  for (const forge of track.forges) {
    if (forge.kind !== 'drain' || !forge.built) continue;
    ctx.save();
    ctx.globalAlpha = 0.25 + forge.rise * 0.75;
    ctx.lineWidth = 30;
    ctx.strokeStyle = '#b98d55';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    const steps = 40;
    for (let i = 0; i <= steps; i++) {
      const s = forge.fromS + ((forge.toS - forge.fromS) * i) / steps;
      const p = pointAt(track, s, hw + 13);
      if (i === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    }
    ctx.stroke();
    ctx.restore();
  }
  // Shoulder, kerbs, asphalt.
  strokeCenterline(ctx, track, (hw + 4.6) * 2, '#8a7a5c');
  strokeCenterline(ctx, track, (hw + 2.2) * 2, PALETTE.kerbWhite);
  // Red kerb blocks, alternating along the lap.
  ctx.save();
  ctx.lineCap = 'butt';
  const block = 26;
  for (let i = 0; i < track.samples.length; i += block) {
    if ((i / block) % 2 !== 0) continue;
    for (const side of [-1, 1]) {
      ctx.strokeStyle = PALETTE.kerbRed;
      ctx.lineWidth = 4.4;
      ctx.beginPath();
      for (let j = 0; j <= block; j++) {
        const s = track.samples[(i + j) % track.samples.length];
        const x = s.x + s.nx * side * (hw + 1.1);
        const y = s.y + s.ny * side * (hw + 1.1);
        if (j === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
  }
  ctx.restore();
  strokeCenterline(ctx, track, hw * 2, PALETTE.asphalt);
  strokeCenterline(ctx, track, hw * 1.55, PALETTE.asphaltLight);
  strokeCenterline(ctx, track, hw * 2, '#00000018', [3, 9]);
  // Center dashes.
  strokeCenterline(ctx, track, 0.7, '#f4f1e8cc', [7, 9]);
  // Tyre marks on the racing line through corners.
  ctx.save();
  ctx.lineWidth = 1.1;
  ctx.strokeStyle = '#22252d55';
  for (const side of [-3.4, 3.4]) {
    ctx.beginPath();
    let pen = false;
    for (let i = 0; i <= track.samples.length; i++) {
      const s = track.samples[i % track.samples.length];
      if (s.curve > 0.14) {
        const x = s.x + s.nx * side;
        const y = s.y + s.ny * side;
        if (!pen) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
        pen = true;
      } else pen = false;
    }
    ctx.stroke();
  }
  ctx.restore();
  drawForges(ctx, track, time);
  drawFinishLine(ctx, track);
}

function drawFinishLine(ctx, track) {
  const p = pointAt(track, 0, 0);
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.angle);
  const hw = track.halfWidth;
  const cell = 3.4;
  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < Math.floor((hw * 2) / cell); col++) {
      ctx.fillStyle = (row + col) % 2 === 0 ? '#141824' : '#ffffff';
      ctx.fillRect(-cell / 2 + row * cell - cell / 2, -hw + col * cell, cell, cell);
    }
  }
  ctx.restore();
  drawGantry(ctx, track);
}

function drawGantry(ctx, track) {
  const p = pointAt(track, 2, 0);
  const hw = track.halfWidth + 6;
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.angle);
  // Posts with shadows.
  for (const side of [-1, 1]) {
    ctx.fillStyle = '#00000033';
    ctx.beginPath();
    ctx.ellipse(2.5, side * hw + 2.5, 4.5, 3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#5b6675';
    ctx.fillRect(-2.2, side * hw - 2.2, 4.4, 4.4);
    ctx.fillStyle = '#8b98a8';
    ctx.fillRect(-2.2, side * hw - 2.2, 4.4, 1.6);
  }
  // Banner beam across the track.
  ctx.fillStyle = '#141824';
  ctx.fillRect(-3.4, -hw, 6.8, hw * 2);
  ctx.fillStyle = PALETTE.ember;
  ctx.fillRect(-3.4, -hw, 1.6, hw * 2);
  ctx.fillRect(1.8, -hw, 1.6, hw * 2);
  ctx.save();
  ctx.rotate(Math.PI / 2);
  ctx.fillStyle = '#fff6e3';
  ctx.font = '900 7.5px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('TRACKSMITH GP', 0, 0);
  ctx.restore();
  // Chequer flags on the posts.
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.translate(0, side * hw);
    const cell = 1.7;
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 4; c++) {
        ctx.fillStyle = (r + c) % 2 === 0 ? '#141824' : '#fff';
        ctx.fillRect(c * cell, -side * (r + 1) * cell - 2, cell, cell);
      }
    }
    ctx.restore();
  }
  ctx.restore();
}

function drawForges(ctx, track, time) {
  for (const forge of track.forges) {
    if (!forge.built) continue;
    const rise = forge.rise;
    ctx.save();
    ctx.globalAlpha = 0.3 + rise * 0.7;
    if (forge.kind === 'bridge') drawBridge(ctx, track, forge, rise);
    else if (forge.kind === 'bank') drawBank(ctx, track, forge, rise);
    else if (forge.kind === 'causeway') drawCauseway(ctx, track, forge, rise, time);
    ctx.restore();
  }
}

function drawBridge(ctx, track, forge, rise) {
  const curve = bridgeCurve(forge, 36);
  const width = track.halfWidth * 0.82 * 2;
  const trace = () => {
    ctx.beginPath();
    curve.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
  };
  // Shadow, deck, planks, rails.
  ctx.save();
  ctx.translate(3.5, 5);
  ctx.lineWidth = width + 3;
  ctx.strokeStyle = '#00000038';
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  trace();
  ctx.stroke();
  ctx.restore();
  ctx.lineWidth = width;
  ctx.strokeStyle = '#a06a38';
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  trace();
  ctx.stroke();
  ctx.lineWidth = width * 0.86;
  ctx.strokeStyle = '#bd8148';
  trace();
  ctx.stroke();
  // Plank seams.
  ctx.strokeStyle = '#7c5227';
  ctx.lineWidth = 0.8;
  for (let i = 1; i < curve.length - 1; i += 2) {
    const p = curve[i];
    const q = curve[i + 1];
    const a = Math.atan2(q.y - p.y, q.x - p.x) + Math.PI / 2;
    ctx.beginPath();
    ctx.moveTo(p.x + Math.cos(a) * width * 0.43, p.y + Math.sin(a) * width * 0.43);
    ctx.lineTo(p.x - Math.cos(a) * width * 0.43, p.y - Math.sin(a) * width * 0.43);
    ctx.stroke();
  }
  // Steel rails + posts.
  for (const side of [-1, 1]) {
    ctx.strokeStyle = '#d7dee8';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    curve.forEach((p, i) => {
      const q = curve[Math.min(curve.length - 1, i + 1)];
      const a = Math.atan2(q.y - p.y, q.x - p.x) + Math.PI / 2;
      const x = p.x + Math.cos(a) * side * width * 0.5;
      const y = p.y + Math.sin(a) * side * width * 0.5;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();
  }
  // Rising glow while it builds.
  if (rise < 1) {
    ctx.strokeStyle = '#ffd23d';
    ctx.globalAlpha = (1 - rise) * 0.8;
    ctx.lineWidth = width + 6;
    trace();
    ctx.stroke();
  }
  // Name board at the entry.
  const a = curve[2];
  ctx.save();
  ctx.translate(a.x, a.y - width * 0.72);
  ctx.fillStyle = '#141824';
  ctx.fillRect(-17, -4.6, 34, 9.2);
  ctx.fillStyle = '#ffd23d';
  ctx.font = '900 5.4px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('SHORTCUT', 0, 0.3);
  ctx.restore();
}

function drawBank(ctx, track, forge, rise) {
  const steps = 44;
  for (let i = 0; i < steps; i++) {
    const s0 = forge.fromS + ((forge.toS - forge.fromS) * i) / steps;
    const s1 = forge.fromS + ((forge.toS - forge.fromS) * (i + 1)) / steps;
    const shade = i % 2 === 0 ? '#5a4a8a' : '#6d5aa8';
    ctx.strokeStyle = shade;
    ctx.lineWidth = track.halfWidth * 2 + 5;
    ctx.lineCap = 'butt';
    ctx.beginPath();
    const p0 = pointAt(track, s0, 0);
    const p1 = pointAt(track, s1, 0);
    ctx.moveTo(p0.x, p0.y);
    ctx.lineTo(p1.x, p1.y);
    ctx.stroke();
  }
  // Chevrons pointing through the banked corner.
  ctx.fillStyle = '#ffd23d';
  for (let i = 0; i < 7; i++) {
    const s = forge.fromS + ((forge.toS - forge.fromS) * (i + 0.5)) / 7;
    const p = pointAt(track, s, 0);
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.angle);
    ctx.beginPath();
    ctx.moveTo(4.5, 0);
    ctx.lineTo(-2.5, -5);
    ctx.lineTo(-0.5, 0);
    ctx.lineTo(-2.5, 5);
    ctx.closePath();
    ctx.globalAlpha = 0.35 + rise * 0.65;
    ctx.fill();
    ctx.restore();
  }
}

function drawCauseway(ctx, track, forge, rise, time) {
  const steps = 30;
  for (let i = 0; i < steps; i++) {
    const s = forge.fromS + ((forge.toS - forge.fromS) * (i + 0.5)) / steps;
    const p = pointAt(track, s, 0);
    const pulse = 0.65 + 0.35 * Math.sin(time * 6 - i * 0.9);
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.angle);
    ctx.globalAlpha = pulse * (0.3 + rise * 0.7);
    ctx.fillStyle = '#ff7a1a';
    ctx.fillRect(-4.4, -track.halfWidth * 0.72, 8.8, track.halfWidth * 1.44);
    ctx.fillStyle = '#ffd23d';
    ctx.beginPath();
    ctx.moveTo(4.2, 0);
    ctx.lineTo(-2.8, -track.halfWidth * 0.55);
    ctx.lineTo(-0.6, 0);
    ctx.lineTo(-2.8, track.halfWidth * 0.55);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

export function drawShards(ctx, track, time) {
  for (const shard of track.shards) {
    if (!shard.active) continue;
    const bob = Math.sin(time * 3.2 + shard.id * 1.7) * 1.1;
    const spin = time * 2.4 + shard.id;
    ctx.save();
    ctx.translate(shard.x, shard.y + bob * 0.4);
    // Glow + ground ring so the pickup reads at thumbnail size.
    const glow = ctx.createRadialGradient(0, 0, 1, 0, 0, 11);
    glow.addColorStop(0, '#ffd23d99');
    glow.addColorStop(1, '#ffd23d00');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffd23d';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.ellipse(0, 3.4 - bob * 0.4, 5.6, 2.2, 0, 0, Math.PI * 2);
    ctx.stroke();
    // The shard: a forged diamond of hot metal.
    ctx.rotate(Math.sin(spin) * 0.35);
    const w = 3.6 * (0.55 + 0.45 * Math.abs(Math.cos(spin)));
    ctx.fillStyle = '#c24e02';
    ctx.beginPath();
    ctx.moveTo(0, -6.4);
    ctx.lineTo(w, 0);
    ctx.lineTo(0, 6.4);
    ctx.lineTo(-w, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.shard;
    ctx.beginPath();
    ctx.moveTo(0, -5.6);
    ctx.lineTo(w * 0.78, 0);
    ctx.lineTo(0, 5.6);
    ctx.lineTo(-w * 0.78, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.shardCore;
    ctx.beginPath();
    ctx.moveTo(0, -3.4);
    ctx.lineTo(w * 0.4, 0);
    ctx.lineTo(0, 3.4);
    ctx.lineTo(-w * 0.4, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

export function drawDecor(ctx, track, camera) {
  const def = track.def;
  for (const rock of track.decor.rocks) {
    if (!camera.visible(rock.x, rock.y, 10)) continue;
    ctx.save();
    ctx.translate(rock.x, rock.y);
    ctx.rotate(rock.rot);
    ctx.fillStyle = '#0000002e';
    ctx.beginPath();
    ctx.ellipse(1.6, 2, rock.r, rock.r * 0.7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#8b98a8';
    ctx.beginPath();
    ctx.moveTo(-rock.r, rock.r * 0.5);
    ctx.lineTo(-rock.r * 0.4, -rock.r * 0.8);
    ctx.lineTo(rock.r * 0.7, -rock.r * 0.6);
    ctx.lineTo(rock.r, rock.r * 0.5);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#aab6c4';
    ctx.beginPath();
    ctx.moveTo(-rock.r * 0.4, -rock.r * 0.8);
    ctx.lineTo(rock.r * 0.7, -rock.r * 0.6);
    ctx.lineTo(rock.r * 0.2, rock.r * 0.1);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  for (const tent of track.decor.tents) {
    if (!camera.visible(tent.x, tent.y, 26)) continue;
    ctx.save();
    ctx.translate(tent.x, tent.y);
    ctx.rotate(tent.rot);
    ctx.fillStyle = '#00000030';
    ctx.fillRect(-9, -6, 20, 15);
    const colors = ['#e64980', '#2e9be6', '#fab005', '#37b24d'];
    const c = colors[Math.floor(tent.tone * colors.length)];
    for (let i = 0; i < 5; i++) {
      ctx.fillStyle = i % 2 === 0 ? c : '#fff6e3';
      ctx.fillRect(-10 + i * 4, -8, 4, 16);
    }
    ctx.strokeStyle = '#14182455';
    ctx.strokeRect(-10, -8, 20, 16);
    ctx.fillStyle = '#141824';
    ctx.fillRect(-1, -1, 2, 9);
    ctx.restore();
  }
  for (const banner of track.decor.banners) {
    if (!camera.visible(banner.x, banner.y, 18)) continue;
    ctx.save();
    ctx.translate(banner.x, banner.y);
    ctx.rotate(banner.rot);
    ctx.fillStyle = '#5b6675';
    ctx.fillRect(-0.7, -0.7, 1.4, 1.4);
    const colors = ['#ff7a1a', '#ffd23d', '#2e9be6', '#e64980'];
    ctx.fillStyle = colors[Math.floor(banner.tone * colors.length)];
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(9, 2.2);
    ctx.lineTo(0, 4.6);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  // Trees last: canopy overhang sells the scale.
  for (const tree of track.decor.trees) {
    if (!camera.visible(tree.x, tree.y, 20)) continue;
    ctx.save();
    ctx.translate(tree.x, tree.y);
    ctx.fillStyle = '#00000030';
    ctx.beginPath();
    ctx.ellipse(3, 4, tree.r, tree.r * 0.72, 0, 0, Math.PI * 2);
    ctx.fill();
    const greens = def.tree;
    if (tree.pine) {
      for (let layer = 0; layer < 3; layer++) {
        const r = tree.r * (1 - layer * 0.26);
        ctx.fillStyle = greens[layer % greens.length];
        ctx.beginPath();
        ctx.moveTo(0, -r * 1.5 + layer * 2);
        ctx.lineTo(r * 0.85, r * 0.75);
        ctx.lineTo(-r * 0.85, r * 0.75);
        ctx.closePath();
        ctx.fill();
      }
    } else {
      const blobs = [[0, 0, 1], [-0.55, 0.3, 0.68], [0.55, 0.28, 0.72], [0.1, -0.5, 0.66]];
      blobs.forEach(([bx, by, br], i) => {
        ctx.fillStyle = greens[(i + Math.floor(tree.tone * 3)) % greens.length];
        ctx.beginPath();
        ctx.arc(bx * tree.r, by * tree.r, br * tree.r, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.fillStyle = '#ffffff26';
      ctx.beginPath();
      ctx.arc(-tree.r * 0.3, -tree.r * 0.38, tree.r * 0.42, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

// Deterministic confetti rain for the podium backdrop.
export function drawConfettiRain(ctx, w, h, time, seed) {
  const rng = makeRng(seed || 7);
  const colors = ['#ff7a1a', '#ffd23d', '#2e9be6', '#37b24d', '#e64980', '#ffffff'];
  for (let i = 0; i < 130; i++) {
    const x = rng() * w;
    const fall = (rng() * h + time * (46 + rng() * 60)) % (h + 30);
    const sway = Math.sin(time * 2 + i) * 12;
    ctx.save();
    ctx.translate(x + sway, fall - 15);
    ctx.rotate(time * (1 + rng()) + i);
    ctx.fillStyle = colors[i % colors.length];
    ctx.globalAlpha = 0.9;
    ctx.fillRect(-4, -2, 8, 4);
    ctx.restore();
  }
  ctx.globalAlpha = 1;
}
