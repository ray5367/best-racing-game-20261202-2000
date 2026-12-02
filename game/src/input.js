// Ember Canyon GP — input.js: keyboard + mouse controls.
// WASD/arrows drive, Space is the handbrake (drift), R restarts instantly,
// M mutes, P pauses, Enter/click starts. Keys are tracked as a live set so
// holding a key and tapping another never drops a press.
export function createInput() {
  return {
    up: false,
    down: false,
    left: false,
    right: false,
    drift: false,
    mouseX: 640,
    mouseY: 360,
    mouseDown: false,
  };
}

const KEY_MAP = {
  KeyW: 'up',
  ArrowUp: 'up',
  KeyS: 'down',
  ArrowDown: 'down',
  KeyA: 'left',
  ArrowLeft: 'left',
  KeyD: 'right',
  ArrowRight: 'right',
  Space: 'drift',
};

export function attachInput(input, canvas, callbacks) {
  window.addEventListener('keydown', (event) => {
    const field = KEY_MAP[event.code];
    if (field) {
      input[field] = true;
      event.preventDefault();
    }
    if (event.code === 'Enter') callbacks.onConfirm();
    if (event.code === 'KeyR') callbacks.onRestart();
    if (event.code === 'KeyM') callbacks.onMute();
    if (event.code === 'KeyP' || event.code === 'Escape') callbacks.onPause();
  });
  window.addEventListener('keyup', (event) => {
    const field = KEY_MAP[event.code];
    if (field) input[field] = false;
  });
  canvas.addEventListener('mousemove', (event) => {
    const rect = canvas.getBoundingClientRect();
    input.mouseX = ((event.clientX - rect.left) / rect.width) * 1280;
    input.mouseY = ((event.clientY - rect.top) / rect.height) * 720;
  });
  canvas.addEventListener('mousedown', (event) => {
    input.mouseDown = true;
    const rect = canvas.getBoundingClientRect();
    input.mouseX = ((event.clientX - rect.left) / rect.width) * 1280;
    input.mouseY = ((event.clientY - rect.top) / rect.height) * 720;
    callbacks.onConfirm();
  });
  window.addEventListener('mouseup', () => {
    input.mouseDown = false;
  });
  // Never leave a key stuck when the window loses focus mid-race.
  window.addEventListener('blur', () => {
    input.up = false;
    input.down = false;
    input.left = false;
    input.right = false;
    input.drift = false;
    input.mouseDown = false;
  });
}
