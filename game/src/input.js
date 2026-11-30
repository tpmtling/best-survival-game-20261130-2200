// Keyboard and mouse input, kept apart from the simulation so the autopilot
// can feed the same input shape without a browser.
export function createInput() {
  return {
    up: false, down: false, left: false, right: false,
    swing: false, build: false, eat: false, torch: false,
    mouseX: 0, mouseY: 0, mouseActive: false,
  };
}

const KEYS = {
  KeyW: 'up', ArrowUp: 'up',
  KeyS: 'down', ArrowDown: 'down',
  KeyA: 'left', ArrowLeft: 'left',
  KeyD: 'right', ArrowRight: 'right',
};

export function bindInput(input, canvas, hooks) {
  window.addEventListener('keydown', (e) => {
    const field = KEYS[e.code];
    if (field) { input[field] = true; e.preventDefault(); return; }
    if (e.code === 'Space') { input.swing = true; e.preventDefault(); return; }
    if (e.code === 'KeyE') { input.eat = true; return; }
    if (e.code === 'Digit1') { hooks.selectTool('hatchet'); return; }
    if (e.code === 'Digit2') { input.torch = true; return; }
    if (e.code === 'Digit3') { hooks.selectBuild('campfire'); return; }
    if (e.code === 'Digit4') { hooks.selectBuild('shelter'); return; }
    if (e.code === 'KeyM') { hooks.toggleMute(); return; }
    if (e.code === 'Enter' || e.code === 'KeyR') { hooks.confirm(); }
  });
  window.addEventListener('keyup', (e) => {
    const field = KEYS[e.code];
    if (field) input[field] = false;
    if (e.code === 'Space') input.swing = false;
  });
  canvas.addEventListener('mousemove', (e) => {
    const rect = canvas.getBoundingClientRect();
    input.mouseX = (e.clientX - rect.left) * (canvas.width / rect.width);
    input.mouseY = (e.clientY - rect.top) * (canvas.height / rect.height);
    input.mouseActive = true;
  });
  canvas.addEventListener('mousedown', (e) => {
    const rect = canvas.getBoundingClientRect();
    input.mouseX = (e.clientX - rect.left) * (canvas.width / rect.width);
    input.mouseY = (e.clientY - rect.top) * (canvas.height / rect.height);
    input.mouseActive = true;
    if (e.button === 0) input.swing = true;
    if (e.button === 2) input.build = true;
  });
  canvas.addEventListener('mouseup', (e) => {
    if (e.button === 0) input.swing = false;
    if (e.button === 2) input.build = false;
  });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  canvas.addEventListener('click', () => hooks.confirm());
}

// One-shot flags (swing is held, eat/build/torch are consumed each step).
export function consumeOneShots(input) {
  const out = { eat: input.eat, build: input.build, torch: input.torch };
  input.eat = false;
  input.build = false;
  input.torch = false;
  return out;
}
