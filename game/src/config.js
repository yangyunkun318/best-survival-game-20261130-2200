// Emberwood — shared tuning constants and recipes.
// One place for every number the rest of the game reads, so balance
// changes never need a hunt through the modules.
export const VIEW_W = 1280;
export const VIEW_H = 800;
export const WORLD_W = 2600;
export const WORLD_H = 1800;

// A full day lasts 150 seconds: 95 s of daylight, 55 s of night.
export const DAY_LENGTH = 150;
export const NIGHT_START = 95; // seconds into the day cycle

export const PLAYER = {
  radius: 18,
  speed: 205,          // px per second
  maxHealth: 100,
  maxHunger: 100,
  hungerPerSec: 0.55,  // hunger drains slowly; faster at night
  hungerNightMult: 1.6,
  starveDps: 3,        // health lost per second while hunger is 0
  healNearFirePerSec: 2.5,
  attackRange: 78,
  attackDamage: 34,
  attackCooldown: 0.42,
  gatherRange: 92,
  gatherTime: 0.55,    // seconds of holding the action to finish a gather
};

export const WOLF = {
  radius: 16,
  speed: 132,
  maxHealth: 60,
  damage: 9,
  attackRange: 40,
  attackCooldown: 1.1,
  // Wolves will not step inside a lit campfire's glow unless the player
  // is already inside it and very close.
  fireKeepOut: 150,
  spawnPerNight: 3,    // +1 per day survived
  spawnInterval: 9,    // seconds between spawns at night
};

export const NODES = {
  tree:   { hp: 3, yield: { wood: 3 }, respawnSec: 45 },
  rock:   { hp: 3, yield: { stone: 3 }, respawnSec: 60 },
  bush:   { hp: 2, yield: { berry: 4 }, respawnSec: 35 },
  // Fiber grass is everywhere; it is the cheap early-game filler.
  grass:  { hp: 1, yield: { fiber: 2 }, respawnSec: 20 },
};

// What it costs to build each structure. campfire light is the only
// reliable wolf repellent, so it is deliberately the cheapest build.
export const RECIPES = {
  campfire: { wood: 5, stone: 3, label: 'Campfire', key: '1',
    desc: 'Warm light — wolves keep their distance. Stand close to heal and cook.' },
  wall:     { wood: 4, label: 'Wood Wall', key: '2',
    desc: 'Blocks wolves. Build a ring around your fire.' },
  shelter:  { wood: 8, stone: 4, label: 'Shelter', key: '3',
    desc: 'A roof over your head. Resting inside heals you faster.' },
};

export const FOOD = {
  berry:  { hunger: 14, health: 0,  label: 'Berry' },
  cooked: { hunger: 42, health: 10, label: 'Roast Berry Meal' },
};

// Cooking: stand near a lit campfire with berries and press C (or the
// Cook button) to turn 2 berries into 1 cooked meal.
export const COOK_COST = { berry: 2 };

export const COLORS = {
  grassDay: '#5d8a46', grassNight: '#1d2f1a',
  dirt: '#8a6b45',
  skyDay: '#8ec9e8', skyDusk: '#e8975a', skyNight: '#0d1526',
  wood: '#7a5230', leaf: '#2f6b2a', leafDark: '#24521f',
  stone: '#8d8d94', berry: '#c0392b',
  fire: '#ff9a2a', fireCore: '#ffd23e',
  player: '#e8b04b', playerShirt: '#3f6fb5',
  wolf: '#5a5a66', wolfEye: '#ff5040',
  hudBg: 'rgba(12, 18, 12, 0.72)',
  hudText: '#f2ead8',
};
