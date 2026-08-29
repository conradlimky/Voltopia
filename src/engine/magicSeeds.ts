/**
 * magicSeeds.ts — the reworked reward system (replaces traders/packages).
 *
 * The Gnome delivers a MAGIC SEED whenever a real-world action verifies. Its
 * rarity (common/rare/epic/legendary) is set by which action earned it. The
 * player grows the seed in the Magic Seed tab: a hold-to-water mini-game where
 * the seed sprouts through forms (seedling → sapling → tree → huge tree). The
 * grown FORM decides the loot; the seed's rarity biases how high it reaches
 * (FORM_ODDS). Higher forms pay better AND pay multiple rewards.
 *
 * All randomness comes from the persisted seed+counter, so a demo run
 * reproduces exactly (scheme §7).
 */
import {
  FORM_LOOT,
  FORM_ODDS,
  GROWN_FORMS,
  LOOT_COINS,
  type GrownForm,
  type SeedRarity,
} from '../config/balance';
import { COSMETICS, OBJECTS, PLANTS } from '../config/content';
import { Draws } from './rng';
import type { GameState, GrowResult, LootResult, MagicSeedInstance } from './types';

/** Give the player a magic seed of the given rarity. */
export function grantMagicSeed(
  state: GameState,
  rarity: SeedRarity,
  source: string,
  now: number,
): { state: GameState; seed: MagicSeedInstance } {
  const seed: MagicSeedInstance = { id: `ms${state.nextId}`, rarity, arrivedAt: now, source };
  return {
    state: {
      ...state,
      nextId: state.nextId + 1,
      magicSeeds: [...state.magicSeeds, seed],
      log: [...state.log, { at: now, kind: 'seed', text: `The Gnome left a ${rarity} magic seed.` }],
    },
    seed,
  };
}

/** Roll which form a seed of this rarity reaches, biased by achieved growth. */
export function rollForm(rarity: SeedRarity, draws: Draws, reached: GrownForm): GrownForm {
  // The mini-game guarantees at least `reached`; odds decide if it lucks higher.
  const odds = FORM_ODDS[rarity];
  const reachedIdx = GROWN_FORMS.indexOf(reached);
  // Re-normalise odds over forms >= reached (you never drop below what you grew).
  const eligible = GROWN_FORMS.slice(reachedIdx);
  const total = eligible.reduce((s, f) => s + odds[f], 0);
  if (total <= 0) return reached;
  let r = draws.next() * total;
  for (const f of eligible) {
    r -= odds[f];
    if (r <= 0) return f;
  }
  return eligible[eligible.length - 1];
}

function seedOfRarity(draws: Draws, rarity: 'common' | 'uncommon' | 'rare' | 'legendary', shopOnly = false): string {
  const pool = PLANTS.filter((p) => p.rarity === rarity && (!shopOnly || p.inShop));
  return draws.pick(pool).id;
}

/** Resolve one loot-pool entry into an applied reward + updated draft. */
function applyLootEntry(draft: GameState, entry: string, draws: Draws): LootResult {
  switch (entry) {
    case 'base_seed': {
      const id = seedOfRarity(draws, 'common', true);
      draft.seeds[id] = (draft.seeds[id] ?? 0) + 1;
      return { kind: 'seed', id, rarity: 'common' };
    }
    case 'uncommon_seed': {
      const id = seedOfRarity(draws, 'uncommon');
      draft.seeds[id] = (draft.seeds[id] ?? 0) + 1;
      return { kind: 'seed', id, rarity: 'uncommon' };
    }
    case 'rare_seed': {
      const id = seedOfRarity(draws, 'rare');
      draft.seeds[id] = (draft.seeds[id] ?? 0) + 1;
      return { kind: 'seed', id, rarity: 'rare' };
    }
    case 'legendary_seed': {
      const id = seedOfRarity(draws, 'legendary');
      draft.seeds[id] = (draft.seeds[id] ?? 0) + 1;
      return { kind: 'seed', id, rarity: 'legendary' };
    }
    case 'coins_small':
    case 'coins_med':
    case 'coins_big': {
      const band = LOOT_COINS[entry];
      const amount = draws.int(band.min, band.max);
      draft.coins += amount;
      return { kind: 'coins', amount };
    }
    case 'common_object':
    case 'object': {
      const species = draws.pick(OBJECTS);
      const id = `o${draft.nextId++}`;
      draft.objects[id] = { id, speciesId: species.id, location: 'shelf' };
      return { kind: 'object', id: species.id };
    }
    case 'cosmetic': {
      const unowned = COSMETICS.filter((c) => c.class === 'decor' && !draft.cosmetics.includes(c.id));
      if (unowned.length === 0) {
        const amount = draws.int(LOOT_COINS.coins_med.min, LOOT_COINS.coins_med.max);
        draft.coins += amount;
        return { kind: 'coins', amount };
      }
      const c = draws.pick(unowned);
      draft.cosmetics.push(c.id);
      return { kind: 'cosmetic', id: c.id };
    }
    default: {
      draft.coins += LOOT_COINS.coins_small.min;
      return { kind: 'coins', amount: LOOT_COINS.coins_small.min };
    }
  }
}

/**
 * Finish growing a magic seed: remove it, roll its final form from the growth
 * the player achieved, then pay out that form's loot (one or more rewards).
 */
export function growMagicSeed(
  state: GameState,
  seedId: string,
  reached: GrownForm,
): { state: GameState; result: GrowResult | null } {
  const seed = state.magicSeeds.find((s) => s.id === seedId);
  if (!seed) return { state, result: null };

  const draws = new Draws(state.rng.seed, state.rng.counter);
  const form = rollForm(seed.rarity, draws, reached);

  const draft: GameState = {
    ...state,
    magicSeeds: state.magicSeeds.filter((s) => s.id !== seedId),
    seeds: { ...state.seeds },
    objects: { ...state.objects },
    cosmetics: [...state.cosmetics],
  };

  const loot = FORM_LOOT[form];
  const rewards: LootResult[] = [];
  for (let i = 0; i < loot.rolls; i++) {
    const entry = draws.weighted(loot.pool.map(({ item, p }) => ({ item, weight: p })))!;
    rewards.push(applyLootEntry(draft, entry, draws));
  }

  draft.rng = { ...draft.rng, counter: draws.counter };
  return { state: draft, result: { form, rewards } };
}
