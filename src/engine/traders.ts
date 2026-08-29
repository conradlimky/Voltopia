/**
 * traders.ts — packages: the only source of rare seeds, never purchasable.
 *
 * Arrival is instant on verification (scheme §11) — granting a package is a
 * synchronous state change; the ceremony lives in the UI. Loot rolls use the
 * persisted RNG so a demo run reproduces exactly.
 */
import { PACKAGE_COINS, PACKAGE_LOOT, type Rarity, type TraderTier } from '../config/balance';
import { COSMETICS, OBJECTS, PLANTS, TRADERS } from '../config/content';
import { Draws } from './rng';
import type { GameState, LootResult, PackageInstance } from './types';

export function grantPackage(
  state: GameState,
  tier: TraderTier,
  source: string,
  now: number,
): { state: GameState; pkg: PackageInstance } {
  const pkg: PackageInstance = { id: `p${state.nextId}`, tier, arrivedAt: now, source };
  return {
    state: {
      ...state,
      nextId: state.nextId + 1,
      packages: [...state.packages, pkg],
      log: [...state.log, { at: now, kind: 'trader', text: TRADERS[tier].arrival }],
    },
    pkg,
  };
}

function seedOfRarity(draws: Draws, rarity: Rarity, shopOnly = false): string {
  const pool = PLANTS.filter((p) => p.rarity === rarity && (!shopOnly || p.inShop));
  return draws.pick(pool).id;
}

/** Open a package: remove it, roll and apply its contents. */
export function openPackage(
  state: GameState,
  packageId: string,
): { state: GameState; loot: LootResult | null } {
  const pkg = state.packages.find((p) => p.id === packageId);
  if (!pkg) return { state, loot: null };

  const draws = new Draws(state.rng.seed, state.rng.counter);
  const table = PACKAGE_LOOT[pkg.tier];
  const rolled = draws.weighted(table.map(({ item, p }) => ({ item, weight: p })))!;

  let draft: GameState = {
    ...state,
    packages: state.packages.filter((p) => p.id !== packageId),
    seeds: { ...state.seeds },
    objects: { ...state.objects },
    cosmetics: [...state.cosmetics],
  };
  let loot: LootResult;

  switch (rolled) {
    case 'base_seed': {
      const id = seedOfRarity(draws, 'common', true);
      draft.seeds[id] = (draft.seeds[id] ?? 0) + 1;
      loot = { kind: 'seed', id, rarity: 'common' };
      break;
    }
    case 'uncommon_seed':
    case 'rare_seed':
    case 'legendary_seed': {
      const rarity = rolled.replace('_seed', '') as Rarity;
      const id = seedOfRarity(draws, rarity);
      draft.seeds[id] = (draft.seeds[id] ?? 0) + 1;
      loot = { kind: 'seed', id, rarity };
      break;
    }
    case 'coins': {
      const amount = draws.int(PACKAGE_COINS.min, PACKAGE_COINS.max);
      draft.coins += amount;
      loot = { kind: 'coins', amount };
      break;
    }
    case 'common_object':
    case 'object': {
      const species = draws.pick(OBJECTS);
      const id = `o${draft.nextId++}`;
      draft.objects[id] = { id, speciesId: species.id, location: 'shelf' };
      loot = { kind: 'object', id: species.id };
      break;
    }
    case 'cosmetic': {
      const unowned = COSMETICS.filter((c) => c.class === 'decor' && !draft.cosmetics.includes(c.id));
      if (unowned.length === 0) {
        const amount = draws.int(PACKAGE_COINS.min, PACKAGE_COINS.max);
        draft.coins += amount;
        loot = { kind: 'coins', amount };
      } else {
        const c = draws.pick(unowned);
        draft.cosmetics.push(c.id);
        loot = { kind: 'cosmetic', id: c.id };
      }
      break;
    }
    default: {
      const amount = PACKAGE_COINS.min;
      draft.coins += amount;
      loot = { kind: 'coins', amount };
    }
  }

  draft.rng = { ...draft.rng, counter: draws.counter };
  return { state: draft, loot };
}
