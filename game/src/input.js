// Keyboard and mouse input. The world only ever sees a target paddle x, a
// keyboard direction and edge-triggered actions, so input stays in one place.

export const ACTION_LAUNCH = 'launch';
export const ACTION_PAUSE = 'pause';
export const ACTION_MUTE = 'mute';
export const ACTION_CONFIRM = 'confirm';

export function createInput(canvas) {
  const held = new Set();
  const pressed = new Set();
  let mouseX = null;

  window.addEventListener('keydown', (e) => {
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) e.preventDefault();
    if (!e.repeat) {
      held.add(e.code);
      pressed.add(e.code);
      if (e.code === 'Space') pressed.add(ACTION_LAUNCH);
      if (e.code === 'Enter') pressed.add(ACTION_CONFIRM);
      if (e.code === 'KeyP' || e.code === 'Escape') pressed.add(ACTION_PAUSE);
      if (e.code === 'KeyM') pressed.add(ACTION_MUTE);
    }
  });
  window.addEventListener('keyup', (e) => held.delete(e.code));
  window.addEventListener('blur', () => held.clear());

  canvas.addEventListener('mousemove', (e) => {
    const rect = canvas.getBoundingClientRect();
    mouseX = ((e.clientX - rect.left) / rect.width) * canvas.width;
  });
  canvas.addEventListener('mousedown', () => { pressed.add(ACTION_LAUNCH); pressed.add(ACTION_CONFIRM); });
  canvas.addEventListener('mouseleave', () => { mouseX = null; });

  return {
    /** -1, 0 or 1 from the held movement keys. */
    direction() {
      let d = 0;
      if (held.has('ArrowLeft') || held.has('KeyA')) d -= 1;
      if (held.has('ArrowRight') || held.has('KeyD')) d += 1;
      return d;
    },
    /** The mouse's field x, or null when the pointer is away. */
    pointerX() { return mouseX; },
    /** True once per press of the named action since the last frame read. */
    take(action) {
      if (!pressed.has(action)) return false;
      pressed.delete(action);
      return true;
    },
    clearPressed() { pressed.clear(); },
  };
}
