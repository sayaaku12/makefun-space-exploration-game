// Keyboard and mouse input. Held keys steer the ship; one-shot presses (start,
// pause, scan) are queued as bit flags and taken once by the loop, so a press
// between two frames is never lost and never counted twice. A mouse click is
// converted to playfield coordinates and queued the same way.

import { FIELD } from './config.js';

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_SCAN = 4;

const THRUST = new Set(['KeyW', 'ArrowUp']);
const BRAKE = new Set(['KeyS', 'ArrowDown']);
const LEFT = new Set(['KeyA', 'ArrowLeft']);
const RIGHT = new Set(['KeyD', 'ArrowRight']);
const CONFIRM = new Set(['Space', 'Enter']);
const PAUSE = new Set(['KeyP', 'Escape']);
const SCAN = new Set(['KeyE', 'KeyF']);

export function createInput(canvas) {
  let thrust = false;
  let brake = false;
  let left = false;
  let right = false;
  let actions = 0;
  let click = null;

  window.addEventListener('keydown', (event) => {
    if (THRUST.has(event.code)) thrust = true;
    else if (BRAKE.has(event.code)) brake = true;
    else if (LEFT.has(event.code)) left = true;
    else if (RIGHT.has(event.code)) right = true;
    else if (CONFIRM.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CONFIRM;
    } else if (PAUSE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_PAUSE;
    } else if (SCAN.has(event.code)) {
      if (!event.repeat) actions |= ACTION_SCAN;
    } else return;
    event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    if (THRUST.has(event.code)) thrust = false;
    else if (BRAKE.has(event.code)) brake = false;
    else if (LEFT.has(event.code)) left = false;
    else if (RIGHT.has(event.code)) right = false;
  });
  // A key released while the tab is hidden never sends keyup: let go of everything.
  window.addEventListener('blur', () => {
    thrust = false;
    brake = false;
    left = false;
    right = false;
  });

  // Clicks land on the canvas, which the renderer scales to the 1280x720 field:
  // convert the click back into field coordinates before the game sees it.
  canvas.addEventListener('pointerdown', (event) => {
    const rect = canvas.getBoundingClientRect();
    const scale = Math.min(rect.width / FIELD.width, rect.height / FIELD.height);
    const offsetX = (rect.width - FIELD.width * scale) / 2;
    const offsetY = (rect.height - FIELD.height * scale) / 2;
    click = {
      x: (event.clientX - rect.left - offsetX) / scale,
      y: (event.clientY - rect.top - offsetY) / scale,
    };
    actions |= ACTION_CONFIRM;
  });

  return {
    /** -1 to turn left, 1 to turn right, 0 for neither or both. */
    rotate() {
      return (right ? 1 : 0) - (left ? 1 : 0);
    },
    isThrusting() {
      return thrust;
    },
    isBraking() {
      return brake;
    },
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    /** The last click in field coordinates since the last call, or null. */
    takeClick() {
      const taken = click;
      click = null;
      return taken;
    },
  };
}
