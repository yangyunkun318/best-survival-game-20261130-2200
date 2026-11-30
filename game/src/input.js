// Emberwood — input: keyboard and mouse, in one place.
// WASD/arrows move, E or Space gathers/attacks, mouse click does the same
// at the clicked point, 1-3 pick a build, Q eats, C cooks, B builds,
// P pauses, R restarts after game over.
export function createInput(canvas) {
  const input = {
    up: false, down: false, left: false, right: false,
    keyE: false,
    actionHeld: false,          // mouse held on the canvas
    mouseX: 0, mouseY: 0,       // canvas CSS pixels
    clicked: null,              // {x, y} of the last mouse press, consumed by main
    pressedKeys: new Set(),
    // Edge-triggered keys, queued on keydown and consumed once per frame
    // by the game loop — a quick tap must never be lost between frames.
    justPressed: [],
  };

  // Held keys are polled booleans; one-shot keys (Q, C, B, P, R, 1-3)
  // go through justPressed so a fast tap is never lost between frames.
  const keyMap = {
    KeyW: 'up', ArrowUp: 'up',
    KeyS: 'down', ArrowDown: 'down',
    KeyA: 'left', ArrowLeft: 'left',
    KeyD: 'right', ArrowRight: 'right',
    KeyE: 'keyE',
    Space: 'actionHeld',
  };

  window.addEventListener('keydown', (e) => {
    const name = keyMap[e.code];
    if (name) {
      if (e.code === 'Space') e.preventDefault();
      if (!input.pressedKeys.has(e.code)) {
        input.pressedKeys.add(e.code);
        input.justPressed.push(e.code);
      }
      input[name] = true;
    }
    // One-shot keys (build select, eat, cook, build, pause, restart):
    // queue them on a fresh press so a fast tap is never lost.
    const oneShot = ['KeyQ', 'KeyC', 'KeyB', 'KeyP', 'KeyR', 'Digit1', 'Digit2', 'Digit3'];
    if (oneShot.includes(e.code) && !input.pressedKeys.has(e.code)) {
      input.pressedKeys.add(e.code);
      input.justPressed.push(e.code);
    }
  });
  window.addEventListener('keyup', (e) => {
    const name = keyMap[e.code];
    if (name) input[name] = false;
    input.pressedKeys.delete(e.code);
  });
  window.addEventListener('blur', () => {
    for (const k of Object.keys(input)) if (typeof input[k] === 'boolean') input[k] = false;
  });

  canvas.addEventListener('mousemove', (e) => {
    const r = canvas.getBoundingClientRect();
    input.mouseX = e.clientX - r.left;
    input.mouseY = e.clientY - r.top;
  });
  canvas.addEventListener('mousedown', (e) => {
    const r = canvas.getBoundingClientRect();
    input.mouseX = e.clientX - r.left;
    input.mouseY = e.clientY - r.top;
    input.actionHeld = true;
    input.clicked = { x: input.mouseX, y: input.mouseY };
  });
  window.addEventListener('mouseup', () => { input.actionHeld = false; });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  return input;
}
