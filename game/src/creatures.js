// Emberwood — the threat: grey wolves that hunt at night.
// They stalk from the dark, circle just out of axe range, then lunge.
// A lit campfire's glow holds them back — the game's central trade-off.
import { WOLF, WORLD_W, WORLD_H } from './config.js';
import { isNight } from './world.js';

export function createWolves() {
  return { list: [], spawnTimer: 4, spawnedTonight: 0 };
}

export function spawnWolf(wolves, world, rand) {
  const angle = rand() * Math.PI * 2;
  const px = world.playerRef ? world.playerRef.x : WORLD_W / 2;
  const py = world.playerRef ? world.playerRef.y : WORLD_H / 2;
  const dist = 620 + rand() * 220;
  const x = Math.max(40, Math.min(WORLD_W - 40, px + Math.cos(angle) * dist));
  const y = Math.max(40, Math.min(WORLD_H - 40, py + Math.sin(angle) * dist));
  wolves.list.push({
    x, y, hp: WOLF.maxHealth, state: 'stalk', stateT: 1.5 + rand() * 2,
    attackCd: 0, flash: 0, kx: 0, ky: 0, phase: rand() * Math.PI * 2,
    howl: false,
  });
}

export function updateWolves(wolves, world, player, dt, rand, audio) {
  // Spawn at night, a few at a time, more each day survived.
  if (isNight(world) && !player.dead) {
    const want = WOLF.spawnPerNight + Math.min(4, world.day - 1);
    wolves.spawnTimer -= dt;
    if (wolves.spawnTimer <= 0 && wolves.list.length < want) {
      spawnWolf(wolves, world, rand);
      wolves.spawnTimer = WOLF.spawnInterval;
      audio?.howl();
    }
  } else if (!isNight(world)) {
    wolves.spawnTimer = 3;
  }

  const fires = world.built.filter((b) => b.kind === 'campfire' && b.lit);
  for (const w of wolves.list) {
    if (w.flash > 0) w.flash -= dt;
    w.phase += dt * 6;
    // Knockback from the axe.
    w.x += w.kx * dt; w.y += w.ky * dt;
    w.kx *= Math.max(0, 1 - dt * 6); w.ky *= Math.max(0, 1 - dt * 6);
    if (w.attackCd > 0) w.attackCd -= dt;

    const dx = player.x - w.x, dy = player.y - w.y;
    const d = Math.hypot(dx, dy) || 1;
    const nearFire = fires.some((f) => Math.hypot(w.x - f.x, w.y - f.y) < WOLF.fireKeepOut);
    const playerNearFire = fires.some((f) => Math.hypot(player.x - f.x, player.y - f.y) < WOLF.fireKeepOut - 20);

    if (player.dead) { w.state = 'wander'; }
    else if (w.state === 'stalk') {
      w.stateT -= dt;
      // Circle in at stalking pace until close, then lunge.
      const target = nearFire && !playerNearFire ? WOLF.fireKeepOut + 30 : 120;
      if (d > target) {
        w.x += (dx / d) * WOLF.speed * 0.55 * dt;
        w.y += (dy / d) * WOLF.speed * 0.55 * dt;
      } else {
        w.x += (-dy / d) * WOLF.speed * 0.4 * dt;
        w.y += (dx / d) * WOLF.speed * 0.4 * dt;
      }
      if (w.stateT <= 0 && !(nearFire && !playerNearFire)) w.state = 'lunge';
    } else if (w.state === 'lunge') {
      w.x += (dx / d) * WOLF.speed * 1.75 * dt;
      w.y += (dy / d) * WOLF.speed * 1.75 * dt;
      if (d < WOLF.attackRange) {
        if (w.attackCd <= 0) {
          w.attackCd = WOLF.attackCooldown;
          player.health -= WOLF.damage;
          audio?.hurt();
        }
        w.state = 'stalk'; w.stateT = 1.2 + rand() * 1.5;
      }
      if (nearFire && !playerNearFire && d < WOLF.fireKeepOut + 40) {
        // The fire's light turns them away mid-lunge.
        w.state = 'stalk'; w.stateT = 2.5;
      }
    } else {
      // Wander off when the player is dead or dawn breaks.
      w.x += Math.cos(w.phase * 0.3) * 40 * dt;
      w.y += Math.sin(w.phase * 0.3) * 40 * dt;
    }

    w.x = Math.max(30, Math.min(WORLD_W - 30, w.x));
    w.y = Math.max(30, Math.min(WORLD_H - 30, w.y));
    // Walls block wolves too.
    for (const b of world.built) {
      if (b.kind !== 'wall') continue;
      const bd = Math.hypot(w.x - b.x, w.y - b.y);
      if (bd < 16 + 26 && bd > 0.01) {
        w.x = b.x + (w.x - b.x) / bd * 42;
        w.y = b.y + (w.y - b.y) / bd * 42;
      }
    }
  }

  // Daylight sends surviving wolves slinking back into the trees.
  if (!isNight(world)) {
    for (const w of wolves.list) {
      const dx = w.x - player.x, dy = w.y - player.y;
      const d = Math.hypot(dx, dy) || 1;
      w.x += (dx / d) * 60 * dt;
      w.y += (dy / d) * 60 * dt;
    }
    wolves.list = wolves.list.filter((w) => Math.hypot(w.x - player.x, w.y - player.y) < 900);
  }
  wolves.list = wolves.list.filter((w) => w.hp > 0);
}
