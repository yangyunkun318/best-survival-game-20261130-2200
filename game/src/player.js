// Emberwood — the player: movement, health, hunger, and the axe swing.
import { PLAYER, WORLD_W, WORLD_H, FOOD } from './config.js';

export function createPlayer() {
  return {
    x: WORLD_W / 2, y: WORLD_H / 2 + 40,
    vx: 0, vy: 0,
    facing: 1,            // -1 left, 1 right
    moving: false,
    health: PLAYER.maxHealth,
    hunger: PLAYER.maxHunger,
    attackCd: 0,
    swing: 0,             // swing animation timer
    gatherTarget: null,   // node being gathered
    gatherProgress: 0,
    dead: false,
    walkPhase: 0,
  };
}

export function updatePlayer(p, input, dt, world, audio) {
  if (p.dead) return;
  let mx = 0, my = 0;
  if (input.left) mx -= 1;
  if (input.right) mx += 1;
  if (input.up) my -= 1;
  if (input.down) my += 1;
  const len = Math.hypot(mx, my);
  p.moving = len > 0;
  if (len > 0) {
    mx /= len; my /= len;
    p.x += mx * PLAYER.speed * dt;
    p.y += my * PLAYER.speed * dt;
    p.facing = mx !== 0 ? Math.sign(mx) : p.facing;
    p.walkPhase += dt * 9;
  }
  // Keep the player inside the meadow, and out of solid trees/rocks/walls.
  p.x = Math.max(28, Math.min(WORLD_W - 28, p.x));
  p.y = Math.max(28, Math.min(WORLD_H - 28, p.y));
  for (const n of world.nodes) {
    if (!n.alive || n.kind === 'bush' || n.kind === 'grass') continue;
    const d = Math.hypot(p.x - n.x, p.y - n.y);
    const min = PLAYER.radius + (n.kind === 'tree' ? 20 : 24) * n.size;
    if (d < min && d > 0.01) {
      p.x = n.x + (p.x - n.x) / d * min;
      p.y = n.y + (p.y - n.y) / d * min;
    }
  }
  for (const b of world.built) {
    if (b.kind !== 'wall') continue;
    const d = Math.hypot(p.x - b.x, p.y - b.y);
    if (d < PLAYER.radius + 26 && d > 0.01) {
      p.x = b.x + (p.x - b.x) / d * (PLAYER.radius + 26);
      p.y = b.y + (p.y - b.y) / d * (PLAYER.radius + 26);
    }
  }

  // Hunger drains; at zero hunger the body starts to fail.
  const night = world.time >= 95;
  p.hunger -= PLAYER.hungerPerSec * (night ? PLAYER.hungerNightMult : 1) * dt;
  if (p.hunger <= 0) {
    p.hunger = 0;
    p.health -= PLAYER.starveDps * dt;
  }
  // Warmth heals: standing by a lit campfire (or resting in a shelter).
  const nearFire = world.built.some((b) => b.kind === 'campfire' && b.lit && Math.hypot(p.x - b.x, p.y - b.y) < 170);
  const inShelter = world.built.some((b) => b.kind === 'shelter' && Math.hypot(p.x - b.x, p.y - b.y) < 90);
  if ((nearFire || inShelter) && p.health < PLAYER.maxHealth && p.hunger > 5) {
    p.health = Math.min(PLAYER.maxHealth, p.health + PLAYER.healNearFirePerSec * (inShelter ? 1.8 : 1) * dt);
  }
  if (p.health <= 0) { p.health = 0; p.dead = true; }
  if (p.attackCd > 0) p.attackCd -= dt;
  if (p.swing > 0) p.swing -= dt;
}

export function eat(p, inv, kind, audio) {
  const food = FOOD[kind];
  if (!food || inv[kind] <= 0) return false;
  if (p.hunger >= 100 && food.health <= 0) return false;
  inv[kind] -= 1;
  p.hunger = Math.min(100, p.hunger + food.hunger);
  p.health = Math.min(100, p.health + food.health);
  audio?.blip(660, 0.12, 'sine');
  return true;
}

/** Swing the axe at a world point (mouse click or Space). Returns 'wolf' | 'node' | null. */
export function attack(p, wx, wy, world, wolves, audio) {
  if (p.dead || p.attackCd > 0) return null;
  p.attackCd = PLAYER.attackCooldown;
  p.swing = 0.28;
  p.facing = wx >= p.x ? 1 : -1;
  audio?.chop();
  // Nearest wolf in range and roughly in the swing direction wins.
  let best = null, bestD = Infinity;
  for (const w of wolves) {
    const d = Math.hypot(w.x - p.x, w.y - p.y);
    if (d < PLAYER.attackRange + 14 && d < bestD) { best = w; bestD = d; }
  }
  if (best) {
    best.hp -= PLAYER.attackDamage;
    best.flash = 0.2;
    best.kx = (best.x - p.x) / (bestD || 1) * 220;
    best.ky = (best.y - p.y) / (bestD || 1) * 220;
    return 'wolf';
  }
  return null;
}
