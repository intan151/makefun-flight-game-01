// SKY COURIER — input: keyboard and mouse, read by the main loop every
// frame. Keys are held state; clicks are edge events the loop consumes once.

import { KEYS } from './config.js';

export function makeInput() {
  return {
    keys: new Set(),
    // Edge-triggered actions, set by handlers and cleared by the loop.
    actionPressed: false,
    flapsPressed: false,
    pausePressed: false,
    restartPressed: false,
    mutePressed: false,
    // Mouse position in canvas pixels, and a click the loop can read.
    mouseX: 0,
    mouseY: 0,
    clickX: -1,
    clickY: -1,
    clicked: false,
  };
}

function keyIn(list, code) {
  return list.includes(code);
}

export function attachInput(input, canvas) {
  window.addEventListener('keydown', (event) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) {
      event.preventDefault();
    }
    if (event.repeat) return;
    input.keys.add(event.code);
    if (keyIn(KEYS.action, event.code)) input.actionPressed = true;
    if (event.code === 'KeyF') input.flapsPressed = true;
    if (keyIn(KEYS.pause, event.code)) input.pausePressed = true;
    if (keyIn(KEYS.restart, event.code)) input.restartPressed = true;
    if (keyIn(KEYS.mute, event.code)) input.mutePressed = true;
  });
  window.addEventListener('keyup', (event) => {
    input.keys.delete(event.code);
  });
  window.addEventListener('blur', () => input.keys.clear());

  canvas.addEventListener('mousemove', (event) => {
    const rect = canvas.getBoundingClientRect();
    input.mouseX = ((event.clientX - rect.left) / rect.width) * canvas.width;
    input.mouseY = ((event.clientY - rect.top) / rect.height) * canvas.height;
  });
  canvas.addEventListener('click', (event) => {
    const rect = canvas.getBoundingClientRect();
    input.clickX = ((event.clientX - rect.left) / rect.width) * canvas.width;
    input.clickY = ((event.clientY - rect.top) / rect.height) * canvas.height;
    input.clicked = true;
    input.actionPressed = true;
  });
}

// What the physics step needs this frame.
export function readFlightInput(input) {
  const held = (list) => list.some((code) => input.keys.has(code));
  return {
    pitchUp: held(KEYS.pitchUp),
    pitchDown: held(KEYS.pitchDown),
    throttleUp: held(KEYS.throttleUp),
    throttleDown: held(KEYS.throttleDown),
    flapsPressed: input.flapsPressed,
  };
}

export function consumeEdges(input) {
  const edges = {
    action: input.actionPressed,
    pause: input.pausePressed,
    restart: input.restartPressed,
    mute: input.mutePressed,
    click: input.clicked,
    clickX: input.clickX,
    clickY: input.clickY,
  };
  input.actionPressed = false;
  input.flapsPressed = false;
  input.pausePressed = false;
  input.restartPressed = false;
  input.mutePressed = false;
  input.clicked = false;
  input.clickX = -1;
  input.clickY = -1;
  return edges;
}

// A rectangular button the mouse can hover and click. Returns 'hover',
// 'click' or null for this frame.
export function buttonState(input, x, y, w, h) {
  const inside =
    input.mouseX >= x && input.mouseX <= x + w && input.mouseY >= y && input.mouseY <= y + h;
  if (!inside) return null;
  if (input.clicked && input.clickX >= x && input.clickX <= x + w && input.clickY >= y && input.clickY <= y + h) {
    return 'click';
  }
  return 'hover';
}
