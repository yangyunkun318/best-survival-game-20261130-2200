// Emberwood — crafting and building: campfires, walls, shelters, cooking.
// Building is the answer to the night: light keeps wolves back, a wall
// holds them, a shelter heals. Every build spends gathered goods.
import { RECIPES, COOK_COST } from './config.js';
import { canAfford, pay } from './inventory.js';
import { addFloatText } from './world.js';

// A recipe mixes resource costs with display fields (label, key, desc),
// so pull out only the resource entries before paying for a build.
const RESOURCE_KEYS = ['wood', 'stone', 'fiber', 'berry', 'cooked'];
function costOf(recipe) {
  const cost = {};
  for (const k of RESOURCE_KEYS) if (recipe[k] != null) cost[k] = recipe[k];
  return cost;
}

export function tryBuild(world, inv, kind, x, y, audio) {
  const recipe = RECIPES[kind];
  if (!recipe) return { ok: false, why: 'Nothing selected' };
  // Campfires and shelters need a little elbow room.
  if (world.built.some((b) => Math.hypot(b.x - x, b.y - y) < 64)) {
    return { ok: false, why: 'Too close to another build' };
  }
  if (world.nodes.some((n) => n.alive && Math.hypot(n.x - x, n.y - y) < 52)) {
    return { ok: false, why: 'Something is in the way' };
  }
  const cost = costOf(recipe);
  if (!canAfford(inv, cost)) {
    const missing = Object.entries(cost)
      .filter(([k, v]) => (inv[k] || 0) < v)
      .map(([k, v]) => `${v - (inv[k] || 0)} more ${k}`).join(', ');
    return { ok: false, why: `Need ${missing || 'more resources'}` };
  }
  pay(inv, cost);
  const built = { kind, x, y, lit: kind === 'campfire', flame: Math.random() * 10 };
  world.built.push(built);
  addFloatText(world, x, y - 34, recipe.label + ' built!', '#ffd23e');
  audio?.build();
  return { ok: true, built };
}

/** Turn berries into a cooked meal at a lit campfire. */
export function tryCook(world, inv, player, audio) {
  const nearFire = world.built.some((b) => b.kind === 'campfire' && b.lit &&
    Math.hypot(player.x - b.x, player.y - b.y) < 170);
  if (!nearFire) return { ok: false, why: 'Stand by a lit campfire to cook' };
  if ((inv.berry || 0) < COOK_COST.berry) return { ok: false, why: `Need ${COOK_COST.berry} berries to cook` };
  inv.berry -= COOK_COST.berry;
  inv.cooked = (inv.cooked || 0) + 1;
  addFloatText(world, player.x, player.y - 34, 'Cooked a meal!', '#ffb347');
  audio?.cook();
  return { ok: true };
}

export function tickBuilds(world, dt) {
  for (const b of world.built) b.flame = (b.flame || 0) + dt;
}
