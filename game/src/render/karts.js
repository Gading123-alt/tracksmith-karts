// Kart rendering: chunky readable karts with driver, helmet, spoiler,
// number roundel and a name plate. The player kart carries a bouncing
// marker so you never lose yourself in the pack.

import { KART } from '../config.js';
import { kartSpeed } from '../engine/kart.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawKart(ctx, kart, time, showName) {
  const d = kart.driver;
  const speed = kartSpeed(kart);
  const squash = kart.drifting ? 1.06 : 1;
  ctx.save();
  ctx.translate(kart.x, kart.y);
  ctx.scale(1.32, 1.32); // chunky, readable at contact-sheet size
  // Shadow.
  ctx.fillStyle = '#00000040';
  ctx.beginPath();
  ctx.ellipse(1.4, 2.2, KART.length * 0.62, KART.width * 0.72, kart.angle, 0, Math.PI * 2);
  ctx.fill();
  ctx.rotate(kart.angle);
  ctx.scale(squash, 2 - squash > 0 ? 1 / squash : 1);

  // Wheels (front pair steers).
  const wheel = (x, y, steer) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(steer || 0);
    ctx.fillStyle = '#191c24';
    roundRect(ctx, -1.7, -1.05, 3.4, 2.1, 0.9);
    ctx.fill();
    ctx.fillStyle = '#3c414d';
    roundRect(ctx, -1.7, -0.35, 3.4, 0.7, 0.3);
    ctx.fill();
    ctx.fillStyle = '#c8d2de';
    ctx.beginPath();
    ctx.arc(0, 0, 0.62, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };
  const steerVis = kart.steerVisual * 0.5;
  wheel(2.35, -2.35, steerVis);
  wheel(2.35, 2.35, steerVis);
  wheel(-2.35, -2.45, 0);
  wheel(-2.35, 2.45, 0);

  // Chassis + nose.
  ctx.fillStyle = d.body;
  roundRect(ctx, -3.3, -2.15, 6.6, 4.3, 1.7);
  ctx.fill();
  ctx.strokeStyle = '#14182466';
  ctx.lineWidth = 0.45;
  ctx.stroke();
  ctx.fillStyle = d.trim;
  ctx.beginPath();
  ctx.moveTo(3.35, 0);
  ctx.lineTo(1.1, -1.55);
  ctx.lineTo(1.1, 1.55);
  ctx.closePath();
  ctx.fill();
  // Side pods.
  ctx.fillStyle = d.body;
  roundRect(ctx, -1.5, -2.75, 3.1, 1.15, 0.55);
  ctx.fill();
  roundRect(ctx, -1.5, 1.6, 3.1, 1.15, 0.55);
  ctx.fill();
  ctx.fillStyle = '#14182488';
  ctx.fillRect(-0.6, -2.75, 0.8, 1.15);
  ctx.fillRect(-0.6, 1.6, 0.8, 1.15);

  // Seat + driver torso.
  ctx.fillStyle = '#22252d';
  roundRect(ctx, -2.5, -1.55, 2.9, 3.1, 1.1);
  ctx.fill();
  ctx.fillStyle = d.suit;
  ctx.beginPath();
  ctx.ellipse(-0.75, 0, 1.55, 1.5, 0, 0, Math.PI * 2);
  ctx.fill();
  // Arms to the wheel.
  ctx.strokeStyle = d.suit;
  ctx.lineWidth = 0.95;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-0.5, -1.15);
  ctx.lineTo(1.05, -0.95);
  ctx.moveTo(-0.5, 1.15);
  ctx.lineTo(1.05, 0.95);
  ctx.stroke();
  // Steering wheel.
  ctx.strokeStyle = '#141824';
  ctx.lineWidth = 0.55;
  ctx.beginPath();
  ctx.arc(1.25, 0, 0.95, 0, Math.PI * 2);
  ctx.stroke();
  // Helmet with visor stripe.
  ctx.fillStyle = d.helmet;
  ctx.beginPath();
  ctx.arc(-0.85, 0, 1.42, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#14182455';
  ctx.lineWidth = 0.35;
  ctx.stroke();
  ctx.fillStyle = d.body;
  ctx.beginPath();
  ctx.arc(-0.85, 0, 1.42, -0.65, 0.65);
  ctx.lineTo(-0.85, 0);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#141824';
  roundRect(ctx, -0.05, -0.85, 0.85, 1.7, 0.4);
  ctx.fill();
  ctx.fillStyle = '#8fd0ff';
  roundRect(ctx, 0.28, -0.62, 0.42, 1.24, 0.2);
  ctx.fill();

  // Rear spoiler on struts.
  ctx.fillStyle = '#141824';
  ctx.fillRect(-3.15, -1.5, 0.7, 0.6);
  ctx.fillRect(-3.15, 0.9, 0.7, 0.6);
  ctx.fillStyle = d.trim;
  roundRect(ctx, -3.95, -2.5, 1.25, 5, 0.5);
  ctx.fill();
  ctx.strokeStyle = '#14182466';
  ctx.lineWidth = 0.4;
  ctx.stroke();
  // Exhausts glow when boosting.
  if (kart.boostTime > 0) {
    ctx.fillStyle = kart.boostTier >= 2 ? '#ff7a1a' : '#4dc3ff';
    ctx.beginPath();
    ctx.arc(-4.15, -0.85, 0.85 + Math.sin(time * 40) * 0.2, 0, Math.PI * 2);
    ctx.arc(-4.15, 0.85, 0.85 + Math.cos(time * 40) * 0.2, 0, Math.PI * 2);
    ctx.fill();
  }
  // Number roundel on the nose.
  ctx.fillStyle = '#fff6e3';
  ctx.beginPath();
  ctx.arc(2.15, 0, 1.02, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#141824';
  ctx.font = '900 1.55px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(d.number), 2.15, 0.08);
  ctx.restore();

  // Name plate + player marker, upright in screen space of the world.
  if (showName) {
    ctx.save();
    ctx.translate(kart.x, kart.y);
    const label = kart.isPlayer ? 'YOU' : d.name;
    ctx.font = '900 4.6px "Trebuchet MS", sans-serif';
    const w = ctx.measureText(label).width + 5;
    ctx.fillStyle = kart.isPlayer ? '#ff7a1a' : '#141824cc';
    roundRect(ctx, -w / 2, -10.6, w, 6.4, 3);
    ctx.fill();
    ctx.fillStyle = '#fff6e3';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, 0, -7.3);
    if (kart.isPlayer) {
      const bob = Math.sin(time * 5) * 1.2;
      ctx.fillStyle = '#ffd23d';
      ctx.strokeStyle = '#141824';
      ctx.lineWidth = 0.5;
      ctx.beginPath();
      ctx.moveTo(0, -3.6 + bob);
      ctx.lineTo(-2.6, -7.6 + bob);
      ctx.lineTo(2.6, -7.6 + bob);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }
  return speed;
}

export function drawKarts(ctx, karts, time, camera) {
  const sorted = karts.slice().sort((a, b) => a.y - b.y);
  for (const kart of sorted) {
    if (!camera.visible(kart.x, kart.y, 30)) continue;
    // Name plates only where they help: you and the leader. The standings
    // panel carries the rest; eight plates in a pack is just mush.
    drawKart(ctx, kart, time, kart.isPlayer || kart.position === 1);
  }
}
