// Emberwood — the world: terrain, resource nodes, and the day/night clock.
// Seeded so a fresh run always starts from the same meadow, which keeps
// the screenshot scenes deterministic.
import { WORLD_W, WORLD_H, DAY_LENGTH, NIGHT_START, NODES } from './config.js';

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createWorld(seed = 20261130) {
  const rand = mulberry32(seed);
  const nodes = [];
  const clearings = [];

  // A safe clearing in the middle: the player spawns here, with one tree,
  // one rock and one berry bush close by so the first minute is playable.
  const cx = WORLD_W / 2, cy = WORLD_H / 2;
  clearings.push({ x: cx, y: cy, r: 190 });
  const near = (dx, dy) => ({ x: cx + dx, y: cy + dy });
  nodes.push(makeNode('tree', near(-120, -70), rand));
  nodes.push(makeNode('rock', near(130, -40), rand));
  nodes.push(makeNode('bush', near(-40, 110), rand));
  nodes.push(makeNode('grass', near(90, 90), rand));

  const count = { tree: 46, rock: 30, bush: 26, grass: 70 };
  for (const kind of Object.keys(count)) {
    let placed = 0, tries = 0;
    while (placed < count[kind] && tries++ < 600) {
      const x = 60 + rand() * (WORLD_W - 120);
      const y = 60 + rand() * (WORLD_H - 120);
      if (clearings.some((c) => Math.hypot(x - c.x, y - c.y) < c.r)) continue;
      if (nodes.some((n) => Math.hypot(n.x - x, n.y - y) < 74)) continue;
      nodes.push(makeNode(kind, { x, y }, rand));
      placed++;
    }
  }

  // Decorative ground tufts (no gameplay), scattered for texture.
  const tufts = [];
  for (let i = 0; i < 420; i++) {
    tufts.push({ x: rand() * WORLD_W, y: rand() * WORLD_H, s: 2 + rand() * 4 });
  }

  return {
    seed, nodes, tufts, clearings,
    time: 8,            // seconds into the current day cycle; starts in morning
    day: 1,
    built: [],          // campfires, walls, shelters placed by the player
    floatingTexts: [],  // "+3 Wood" popups
  };
}

function makeNode(kind, pos, rand) {
  return {
    kind, x: pos.x, y: pos.y,
    hp: NODES[kind].hp, maxHp: NODES[kind].hp,
    alive: true, respawnAt: 0,
    sway: rand() * Math.PI * 2,
    size: 0.85 + rand() * 0.4,
  };
}

/** Advance the clock; returns true when a new day dawns. */
export function tickClock(world, dt) {
  world.time += dt;
  if (world.time >= DAY_LENGTH) {
    world.time -= DAY_LENGTH;
    world.day += 1;
    return true;
  }
  return false;
}

export function isNight(world) {
  return world.time >= NIGHT_START;
}

/** 0 = full daylight, 1 = deepest night. Smooth through dusk and dawn. */
export function darkness(world) {
  const t = world.time;
  if (t < NIGHT_START - 12) return 0;
  if (t < NIGHT_START) return (t - (NIGHT_START - 12)) / 12 * 0.85;
  if (t < DAY_LENGTH - 10) return 0.92;
  return 0.92 * (1 - (t - (DAY_LENGTH - 10)) / 10);
}

/** Where the sun (day) or moon (night) sits in the sky, 0..1 across. */
export function skyBody(world) {
  const t = world.time;
  if (t < NIGHT_START) return { kind: 'sun', x: 0.08 + 0.84 * (t / NIGHT_START), y: 0.62 - 0.5 * Math.sin(Math.PI * t / NIGHT_START) };
  const nt = (t - NIGHT_START) / (DAY_LENGTH - NIGHT_START);
  return { kind: 'moon', x: 0.08 + 0.84 * nt, y: 0.6 - 0.42 * Math.sin(Math.PI * nt) };
}

export function addFloatText(world, x, y, text, color = '#ffe9a8') {
  world.floatingTexts.push({ x, y, text, color, life: 1.4 });
}

export function tickFloatTexts(world, dt) {
  for (const f of world.floatingTexts) { f.y -= 26 * dt; f.life -= dt; }
  world.floatingTexts = world.floatingTexts.filter((f) => f.life > 0);
}
