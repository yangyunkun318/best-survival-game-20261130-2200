// Emberwood — inventory and the hotbar: gathered goods and build choices.
import { RECIPES } from './config.js';

export function createInventory() {
  return {
    wood: 0, stone: 0, berry: 0, cooked: 0, fiber: 0,
    // Hotbar slots: the three buildables, in build order.
    selected: 'campfire',
  };
}

export const ITEM_LABELS = {
  wood: 'Wood', stone: 'Stone', berry: 'Berry', cooked: 'Meal', fiber: 'Fiber',
};

export function add(inv, item, n) {
  inv[item] = (inv[item] || 0) + n;
}

export function canAfford(inv, cost) {
  return Object.entries(cost).every(([k, v]) => (inv[k] || 0) >= v);
}

export function pay(inv, cost) {
  if (!canAfford(inv, cost)) return false;
  for (const [k, v] of Object.entries(cost)) inv[k] -= v;
  return true;
}

export function selectBuild(inv, kind) {
  if (RECIPES[kind]) inv.selected = kind;
}

export function totalItems(inv) {
  return inv.wood + inv.stone + inv.berry + inv.cooked + inv.fiber;
}
