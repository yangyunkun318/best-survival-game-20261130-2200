// Emberwood — deterministic screenshot scenes (?shot=cover|night|build|hunt).
// Each scene stages a complete, readable moment of the game: character,
// day or night, health and hunger, inventory, gathered goods, something
// built, and a threat. The game loop freezes while a shot is staged.
import { WORLD_W, WORLD_H } from './config.js';

function placeCampfire(world, x, y) {
  world.built.push({ kind: 'campfire', x, y, lit: true, flame: 1.2 });
}
function placeWall(world, x, y) {
  world.built.push({ kind: 'wall', x, y, lit: false, flame: 0 });
}
function placeShelter(world, x, y) {
  world.built.push({ kind: 'shelter', x, y, lit: false, flame: 0 });
}
function placeWolf(wolves, x, y, hp = 60) {
  wolves.list.push({ x, y, hp, state: 'stalk', stateT: 3, attackCd: 0, flash: 0, kx: 0, ky: 0, phase: 1.1, howl: false });
}

export function applyShot(name, s) {
  const { world, player, inv, wolves } = s;
  const cx = WORLD_W / 2, cy = WORLD_H / 2;
  // The player stands in the clearing, where trees, rock and bush are near.
  player.x = cx; player.y = cy + 40;
  player.health = 100; player.hunger = 100;

  if (name === 'cover') {
    // Daytime: the player, a lit campfire, a wall, and a full hotbar.
    world.time = 30;
    inv.wood = 12; inv.stone = 8; inv.berry = 6; inv.cooked = 2; inv.fiber = 5;
    placeCampfire(world, cx + 110, cy + 90);
    placeWall(world, cx + 170, cy + 40);
    placeWall(world, cx + 60, cy + 140);
    placeShelter(world, cx - 170, cy + 110);
    const node = world.nodes.find((n) => n.kind === 'tree' && n.alive);
    if (node) { player.gatherTarget = node; player.gatherProgress = 0.4; }
  } else if (name === 'night') {
    // Deep night: three wolves closing in, the campfire holding them back.
    world.time = 118;
    player.health = 72; player.hunger = 54;
    inv.wood = 9; inv.stone = 5; inv.berry = 3; inv.cooked = 1; inv.fiber = 2;
    placeCampfire(world, cx + 100, cy + 80);
    placeWall(world, cx + 160, cy + 30);
    placeWolf(wolves, cx + 250, cy - 60);
    placeWolf(wolves, cx + 300, cy + 130);
    placeWolf(wolves, cx - 220, cy + 190);
  } else if (name === 'build') {
    // Midday building: a campfire already lit, walls going up, axe at work.
    world.time = 55;
    player.health = 88; player.hunger = 76;
    inv.wood = 10; inv.stone = 6; inv.berry = 4; inv.cooked = 0; inv.fiber = 3;
    inv.selected = 'wall';
    placeCampfire(world, cx + 110, cy + 90);
    placeWall(world, cx + 170, cy + 40);
    placeWall(world, cx + 60, cy + 150);
    const node = world.nodes.find((n) => n.kind === 'tree' && n.alive);
    if (node) { player.gatherTarget = node; player.gatherProgress = 0.55; }
  } else if (name === 'hunt') {
    // Night combat: the player swings at a wounded wolf by the fire.
    world.time = 108;
    player.health = 64; player.hunger = 48;
    player.swing = 0.2; player.facing = 1;
    inv.wood = 7; inv.stone = 4; inv.berry = 2; inv.cooked = 2; inv.fiber = 1;
    placeCampfire(world, cx - 120, cy + 100);
    placeWolf(wolves, cx + 90, cy + 20, 26);
    const w = wolves.list[wolves.list.length - 1];
    if (w) w.flash = 0.15;
    placeWolf(wolves, cx + 280, cy - 120);
    placeWolf(wolves, cx - 260, cy - 40);
  } else {
    world.time = 20;
  }
}
