// Particle layer: drift smoke, boost flames, forge sparks, dust, confetti.
// Frozen mid-burst, this is what makes a still screenshot look alive.

import { makeRng } from './math.js';

export class Particles {
  constructor(seed) {
    this.list = [];
    this.rng = makeRng(seed || 99);
  }

  spawn(p) {
    if (this.list.length > 900) this.list.splice(0, this.list.length - 900);
    this.list.push({
      x: 0, y: 0, vx: 0, vy: 0, life: 0, maxLife: 1,
      size: 2, grow: 0, color: '#ffffff', alpha: 0.8,
      gravity: 0, drag: 0, shape: 'circle', rot: 0, vr: 0,
      ...p,
    });
  }

  burst(x, y, count, options) {
    const o = options || {};
    for (let i = 0; i < count; i++) {
      const a = this.rng() * Math.PI * 2;
      const sp = (o.speed || 18) * (0.3 + this.rng());
      this.spawn({
        x, y,
        vx: Math.cos(a) * sp + (o.vx || 0),
        vy: Math.sin(a) * sp + (o.vy || 0),
        maxLife: (o.life || 0.8) * (0.5 + this.rng()),
        size: (o.size || 2.4) * (0.6 + this.rng()),
        grow: o.grow || 0,
        color: Array.isArray(o.color) ? o.color[Math.floor(this.rng() * o.color.length)] : (o.color || '#ffd23d'),
        alpha: o.alpha != null ? o.alpha : 0.9,
        gravity: o.gravity || 0,
        drag: o.drag != null ? o.drag : 1.6,
        shape: o.shape || 'circle',
        rot: this.rng() * Math.PI,
        vr: (this.rng() - 0.5) * 9,
      });
    }
  }

  smoke(x, y, vx, vy, tint) {
    this.spawn({
      x: x + (this.rng() - 0.5) * 2,
      y: y + (this.rng() - 0.5) * 2,
      vx: vx * 0.25 + (this.rng() - 0.5) * 5,
      vy: vy * 0.25 + (this.rng() - 0.5) * 5,
      maxLife: 0.75 + this.rng() * 0.5,
      size: 1.8 + this.rng() * 1.6,
      grow: 7,
      color: tint || '#e8e4da',
      alpha: 0.42,
      drag: 1.2,
    });
  }

  flame(x, y, angle, tier) {
    const back = angle + Math.PI + (this.rng() - 0.5) * 0.35;
    const sp = 26 + this.rng() * 18;
    this.spawn({
      x, y,
      vx: Math.cos(back) * sp,
      vy: Math.sin(back) * sp,
      maxLife: 0.3 + this.rng() * 0.22,
      size: 2.2 + this.rng() * 1.8,
      grow: -3,
      color: tier >= 2 ? '#ff7a1a' : '#4dc3ff',
      alpha: 0.95,
      drag: 2.5,
    });
  }

  dust(x, y, vx, vy) {
    this.spawn({
      x, y,
      vx: vx * 0.2 + (this.rng() - 0.5) * 8,
      vy: vy * 0.2 + (this.rng() - 0.5) * 8,
      maxLife: 0.6 + this.rng() * 0.4,
      size: 1.6 + this.rng() * 2,
      grow: 6,
      color: '#c9b083',
      alpha: 0.5,
      drag: 1.4,
    });
  }

  forgeSparks(x, y) {
    this.burst(x, y, 42, {
      color: ['#ffd23d', '#ff7a1a', '#fff3b0', '#ffffff'],
      speed: 34, life: 1.1, size: 2.2, gravity: 26, drag: 0.7,
    });
    this.burst(x, y, 16, {
      color: '#8b98a8', speed: 12, life: 1.4, size: 3.4, grow: 5, alpha: 0.35,
    });
  }

  confetti(x, y) {
    this.burst(x, y, 90, {
      color: ['#ff7a1a', '#ffd23d', '#2e9be6', '#37b24d', '#e64980', '#ffffff'],
      speed: 42, life: 2.2, size: 2.6, gravity: 30, drag: 0.55, shape: 'rect',
    });
  }

  step(dt) {
    const list = this.list;
    for (let i = list.length - 1; i >= 0; i--) {
      const p = list[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        list.splice(i, 1);
        continue;
      }
      p.vy += p.gravity * dt;
      const dragF = Math.max(0, 1 - p.drag * dt);
      p.vx *= dragF;
      p.vy *= dragF;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.size = Math.max(0.2, p.size + p.grow * dt);
      p.rot += p.vr * dt;
    }
  }

  draw(ctx) {
    for (const p of this.list) {
      const t = 1 - p.life / p.maxLife;
      ctx.globalAlpha = p.alpha * Math.min(1, t * 1.6);
      ctx.fillStyle = p.color;
      if (p.shape === 'rect') {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillRect(-p.size, -p.size * 0.45, p.size * 2, p.size * 0.9);
        ctx.restore();
      } else {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }
}
