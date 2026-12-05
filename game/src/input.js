// Keyboard and mouse, read every frame. WASD or arrows thrust the ship,
// Space fires a scan pulse, E surveys the nearest site, F buys fuel and R
// buys repairs at a depot, P pauses, Enter confirms a screen, and a mouse
// click sets an autopilot waypoint. Every action is a bit flag the game loop
// takes once, so holding a key never double-fires it.

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_SCAN = 4;
export const ACTION_SURVEY = 8;
export const ACTION_BUY_FUEL = 16;
export const ACTION_BUY_REPAIR = 32;

const KEY_ACTIONS = {
  Space: ACTION_SCAN,
  Enter: ACTION_CONFIRM,
  KeyP: ACTION_PAUSE,
  Escape: ACTION_PAUSE,
  KeyE: ACTION_SURVEY,
  KeyF: ACTION_BUY_FUEL,
  KeyR: ACTION_BUY_REPAIR,
};

/** Attach listeners to `canvas` and return the live input state. */
export function createInput(canvas) {
  const keys = new Set();
  let actions = 0;
  let click = null;
  let mouse = { x: 0, y: 0 };

  function onKeyDown(event) {
    if (event.repeat) return;
    keys.add(event.code);
    const action = KEY_ACTIONS[event.code];
    if (action) {
      actions |= action;
      event.preventDefault();
    }
    if (event.code.startsWith('Arrow')) event.preventDefault();
  }
  function onKeyUp(event) {
    keys.delete(event.code);
  }
  function onMouseDown(event) {
    const rect = canvas.getBoundingClientRect();
    mouse = { x: event.clientX - rect.left, y: event.clientY - rect.top };
    click = { ...mouse };
  }
  function onMouseMove(event) {
    const rect = canvas.getBoundingClientRect();
    mouse = { x: event.clientX - rect.left, y: event.clientY - rect.top };
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('mousedown', onMouseDown);
  canvas.addEventListener('mousemove', onMouseMove);

  return {
    /** The thrust direction from the held keys, or null when none are held. */
    direction() {
      let x = 0;
      let y = 0;
      if (keys.has('KeyA') || keys.has('ArrowLeft')) x -= 1;
      if (keys.has('KeyD') || keys.has('ArrowRight')) x += 1;
      if (keys.has('KeyW') || keys.has('ArrowUp')) y -= 1;
      if (keys.has('KeyS') || keys.has('ArrowDown')) y += 1;
      if (x === 0 && y === 0) return null;
      const len = Math.hypot(x, y);
      return { x: x / len, y: y / len };
    },
    /** Actions pressed since the last take, then cleared. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    /** The last mouse click in canvas pixels, taken once. */
    takeClick() {
      const taken = click;
      click = null;
      return taken;
    },
    /** The mouse position in canvas pixels, live. */
    mouse() {
      return mouse;
    },
  };
}
