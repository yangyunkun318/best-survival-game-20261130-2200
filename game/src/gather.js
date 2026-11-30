// Emberwood — gathering: chopping trees, mining rock, picking berries.
// Hold the action on a node (mouse click or E) and it yields its goods.
import { PLAYER, NODES } from './config.js';
import { add } from './inventory.js';
import { addFloatText } from './world.js';

export function nearestNode(world, x, y, maxDist = PLAYER.gatherRange) {
  let best = null, bestD = Infinity;
  for (const n of world.nodes) {
    if (!n.alive) continue;
    const d = Math.hypot(n.x - x, n.y - y);
    if (d < maxDist + 30 && d < bestD) { best = n; bestD = d; }
  }
  return best;
}

export function updateGathering(player, world, inv, input, dt, audio) {
  const acting = input.actionHeld || input.keyE;
  if (!acting || player.dead) {
    player.gatherTarget = null;
    player.gatherProgress = 0;
    return;
  }
  const node = player.gatherTarget && player.gatherTarget.alive
    ? player.gatherTarget
    : nearestNode(world, player.x, player.y);
  if (!node) {
    player.gatherTarget = null;
    player.gatherProgress = 0;
    return;
  }
  player.gatherTarget = node;
  player.gatherProgress += dt / PLAYER.gatherTime;
  player.facing = node.x >= player.x ? 1 : -1;
  if (player.gatherProgress >= 1) {
    player.gatherProgress = 0;
    node.hp -= 1;
    audio?.chop();
    if (node.hp <= 0) {
      node.alive = false;
      node.respawnAt = world.time + NODES[node.kind].respawnSec;
      for (const [item, n] of Object.entries(NODES[node.kind].yield)) {
        add(inv, item, n);
        addFloatText(world, node.x, node.y - 20, `+${n} ${item[0].toUpperCase() + item.slice(1)}`);
      }
      audio?.pickup();
      player.gatherTarget = null;
    }
  }
}

/** Bring dead nodes back after their respawn delay (clock wraps at dawn). */
export function tickRespawns(world, dt) {
  for (const n of world.nodes) {
    if (n.alive) continue;
    n.respawnAt -= dt;
    if (n.respawnAt <= 0) {
      n.alive = true;
      n.hp = n.maxHp;
    }
  }
}
