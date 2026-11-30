// Emberwood — the loop: states, camera, clicks, and the tick that ties
// the modules together. Title -> playing -> paused -> game over -> restart.
import { VIEW_W, VIEW_H, WORLD_W, WORLD_H, PLAYER } from './config.js';
import { createWorld, tickClock, tickFloatTexts, isNight } from './world.js';
import { createPlayer, updatePlayer, eat, attack } from './player.js';
import { createInventory, selectBuild, totalItems } from './inventory.js';
import { createWolves, updateWolves } from './creatures.js';
import { updateGathering, tickRespawns, nearestNode } from './gather.js';
import { tryBuild, tryCook, tickBuilds } from './craft.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { draw } from './render.js';
import { applyShot } from './shots.js';
import { mulberry32 } from './world.js';

const canvas = document.getElementById('game');
canvas.width = VIEW_W;
canvas.height = VIEW_H;
const ctx = canvas.getContext('2d');

const audio = createAudio();
const input = createInput(canvas);
const rand = mulberry32(20261130);

let world, player, inv, wolves;
let mode = 'title';       // title | playing | paused | over
let started = false;
let kills = 0, gathered = 0;
let toast = '', toastT = 0;
let frozen = false;       // shot scenes render but do not simulate
let time = 0;
let last = performance.now();

function newGame() {
  world = createWorld(20261130);
  player = createPlayer();
  inv = createInventory();
  wolves = createWolves();
  world.playerRef = player;
  kills = 0; gathered = 0;
  toast = ''; toastT = 0;
  mode = 'playing';
  started = true;
}

function showToast(msg, secs = 2.6) {
  toast = msg; toastT = secs;
}

function screenToWorld(sx, sy) {
  const r = canvas.getBoundingClientRect();
  const scaleX = VIEW_W / r.width, scaleY = VIEW_H / r.height;
  const cam = camera();
  return { x: (sx * scaleX) + cam.x, y: (sy * scaleY) + cam.y };
}

function camera() {
  const cx = Math.max(0, Math.min(WORLD_W - VIEW_W, player.x - VIEW_W / 2));
  const cy = Math.max(0, Math.min(WORLD_H - VIEW_H, player.y - VIEW_H / 2));
  return { x: cx, y: cy };
}

function handleClick() {
  if (!input.clicked) return;
  const c = input.clicked;
  input.clicked = null;
  const w = screenToWorld(c.x, c.y);
  if (mode === 'title') { newGame(); return; }
  if (mode === 'over') return;
  if (mode !== 'playing') return;
  audio.ensure();
  // A wolf near the click, within axe reach of the player: swing at it.
  const wolf = wolves.list.find((wo) => Math.hypot(wo.x - w.x, wo.y - w.y) < 46);
  if (wolf && Math.hypot(wolf.x - player.x, wolf.y - player.y) < PLAYER.attackRange + 30) {
    const before = wolves.list.length;
    attack(player, w.x, w.y, world, wolves.list, audio);
    if (wolves.list.length < before) { kills += 1; showToast('Wolf driven off! +1'); }
    return;
  }
  // A node near the click, within gather reach: start working it.
  const node = nearestNode(world, w.x, w.y, 60);
  if (node && Math.hypot(node.x - player.x, node.y - player.y) < PLAYER.gatherRange + 40) {
    player.gatherTarget = node;
    player.gatherProgress = 0;
  }
}

function handleKeys() {
  const pressed = input.justPressed.splice(0);
  for (const code of pressed) {
    if (code === 'Digit1' || code === 'Digit2' || code === 'Digit3') {
      const kind = code === 'Digit1' ? 'campfire' : code === 'Digit2' ? 'wall' : 'shelter';
      selectBuild(inv, kind);
      showToast(`Selected: ${inv.selected}`);
      continue;
    }
    if (mode !== 'playing' && code !== 'KeyP' && code !== 'KeyR') continue;
    if (code === 'KeyQ') {
      if (eat(player, inv, 'berry', audio)) showToast('Ate a berry (+14 hunger)');
      else if (eat(player, inv, 'cooked', audio)) showToast('Ate a meal (+42 hunger, +10 health)');
    } else if (code === 'KeyC') {
      const r = tryCook(world, inv, player, audio);
      showToast(r.ok ? 'Cooked a meal at the fire!' : r.why);
    } else if (code === 'KeyB') {
      // Place the selected build a step in front of the player, toward the mouse.
      const w = screenToWorld(input.mouseX, input.mouseY);
      const dx = w.x - player.x, dy = w.y - player.y;
      const d = Math.hypot(dx, dy) || 1;
      const bx = player.x + (dx / d) * 62, by = player.y + (dy / d) * 62;
      const r = tryBuild(world, inv, inv.selected, bx, by, audio);
      showToast(r.ok ? `${r.built.kind} built!` : r.why);
    } else if (code === 'KeyP') {
      if (mode === 'playing') mode = 'paused';
      else if (mode === 'paused') mode = 'playing';
    } else if (code === 'KeyR') {
      if (mode === 'over') newGame();
    }
  }
}

function tick(dt) {
  time += dt;
  // Keys and clicks are always processed — otherwise P could pause the
  // game but never unpause it, and R could never restart after game over.
  handleClick();
  handleKeys();
  if (mode !== 'playing' || frozen) return;
  const wasNight = isNight(world);
  const dawned = tickClock(world, dt);
  if (dawned) { showToast(`Day ${world.day} — you survived the night!`); audio.dawn(); }
  if (!wasNight && isNight(world)) showToast('Night falls — the wolves are coming. Stay near your fire!');
  updatePlayer(player, input, dt, world, audio);
  updateGathering(player, world, inv, input, dt, audio);
  updateWolves(wolves, world, player, dt, rand, audio);
  tickRespawns(world, dt);
  tickBuilds(world, dt);
  tickFloatTexts(world, dt);
  gathered = totalItems(inv);
  if (player.dead && mode === 'playing') {
    mode = 'over';
    audio.gameover();
  }
  if (toastT > 0) toastT -= dt;
}

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  tick(dt);
  draw(ctx, {
    world, player, wolves, inv, mode, time,
    camera: camera(), kills, gathered, toast, toastT, started,
  });
  requestAnimationFrame(frame);
}

// --- Boot: a fresh meadow behind the title screen. ---
world = createWorld(20261130);
player = createPlayer();
inv = createInventory();
wolves = createWolves();
world.playerRef = player;

window.addEventListener('keydown', (e) => {
  if (e.code === 'Enter') {
    if (mode === 'title') newGame();
    else if (mode === 'over') newGame();
  }
});

const shot = new URLSearchParams(location.search).get('shot');
// Read-only state handle for automated playtests.
window.__emberwood = {
  get mode() { return mode; },
  get player() { return { x: player.x, y: player.y, health: player.health, hunger: player.hunger, dead: player.dead }; },
  get inv() { return { ...inv }; },
  get world() { return { time: world.time, day: world.day, built: world.built.length, wolves: wolves.list.length }; },
  get camera() { return camera(); },
  get toast() { return toast; },
};
if (shot) {
  // Deterministic staged scene for screenshots: build it, freeze it,
  // render a few frames, then signal the shot driver.
  newGame();
  applyShot(shot, { world, player, inv, wolves, rand });
  frozen = true;
  mode = 'playing';
  requestAnimationFrame(frame);
  setTimeout(() => { window.__shotReady = true; }, 900);
} else {
  requestAnimationFrame(frame);
  setTimeout(() => { window.__shotReady = true; }, 600);
}
