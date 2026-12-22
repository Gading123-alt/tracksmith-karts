// Keyboard + mouse input. Arrows/WASD drive, Shift/Space drifts, mouse
// clicks menus and can steer by holding either side of the canvas.

import { KEYS } from '../config.js';

export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.down = new Set();
    this.pressed = new Set();
    this.mouse = { x: 0, y: 0, down: false, clicked: false };
    this.anyGesture = false;
    window.addEventListener('keydown', (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
        e.preventDefault();
      }
      if (!this.down.has(e.code)) this.pressed.add(e.code);
      this.down.add(e.code);
      this.anyGesture = true;
    });
    window.addEventListener('keyup', (e) => this.down.delete(e.code));
    window.addEventListener('blur', () => this.down.clear());
    canvas.addEventListener('pointermove', (e) => this.updateMouse(e));
    canvas.addEventListener('pointerdown', (e) => {
      this.updateMouse(e);
      this.mouse.down = true;
      this.mouse.clicked = true;
      this.anyGesture = true;
      canvas.focus();
    });
    window.addEventListener('pointerup', () => {
      this.mouse.down = false;
    });
  }

  updateMouse(e) {
    const rect = this.canvas.getBoundingClientRect();
    this.mouse.x = ((e.clientX - rect.left) / rect.width) * this.canvas.width;
    this.mouse.y = ((e.clientY - rect.top) / rect.height) * this.canvas.height;
  }

  held(codes) {
    return codes.some((c) => this.down.has(c));
  }

  wasPressed(codes) {
    return codes.some((c) => this.pressed.has(c));
  }

  driveInput() {
    let throttle = 0;
    let steer = 0;
    if (this.held(KEYS.up)) throttle += 1;
    if (this.held(KEYS.down)) throttle -= 1;
    if (this.held(KEYS.left)) steer -= 1;
    if (this.held(KEYS.right)) steer += 1;
    // Mouse steering: hold left/right third of the canvas to steer that way,
    // hold the middle to accelerate. Keyboard always wins when present.
    if (this.mouse.down && steer === 0 && throttle === 0) {
      const w = this.canvas.width;
      if (this.mouse.x < w * 0.38) steer = -1;
      else if (this.mouse.x > w * 0.62) steer = 1;
      throttle = 1;
    }
    return { throttle, steer, drift: this.held(KEYS.drift) };
  }

  endFrame() {
    this.pressed.clear();
    this.mouse.clicked = false;
  }
}
