/**
 * ShopPanel — seed packs (base tier only!), objects, and the coin-sink
 * overview. Rare+ seeds are deliberately absent: packages are their only
 * source.
 */
import { SEED_PRICES, EXPANSION_SLOT_COST } from '../config/balance';
import { OBJECTS, PLANTS } from '../config/content';
import { nextOvergrownPrice } from '../engine/actions';
import { useStore } from '../state/store';
import { Sprite } from './art';
import { Coin, TagChips } from './GardenScene';
import { Card, SectionTitle } from './Panels';

export function ShopPanel() {
  const game = useStore((s) => s.game);
  const buySeed_ = useStore((s) => s.buySeed_);
  const buyObject_ = useStore((s) => s.buyObject_);

  const shopSeeds = PLANTS.filter((p) => p.inShop);
  const brambles = game.slots.filter((s) => s.status === 'overgrown').length;
  const expansions = game.slots.filter((s) => s.status === 'expansion').length;

  return (
    <>
      <div className="bg-sun/25 flex items-center gap-2 rounded-2xl p-3 text-xs font-semibold ring-1 ring-amber-200">
        <Coin n={game.coins} /> — coins come only from real-world actions. The shop just spends them well.
      </div>

      <SectionTitle>Seed packs</SectionTitle>
      <div className="flex flex-col gap-2">
        {shopSeeds.map((s) => {
          const price = SEED_PRICES[s.rarity]!;
          return (
            <Card key={s.id} className="flex items-center gap-3">
              <Sprite id={s.id} size={44} />
              <div className="flex-1">
                <div className="text-sm font-bold">
                  {s.name} <span className="text-[10px] uppercase opacity-50">{s.rarity}</span>
                </div>
                <TagChips tags={s.tags} />
              </div>
              <button
                className="bg-leaf flex items-center gap-1 rounded-xl px-3 py-2 text-sm font-bold text-white shadow hover:brightness-105 disabled:opacity-40"
                disabled={game.coins < price}
                onClick={() => buySeed_(s.id)}
              >
                <Coin n={price} light />
              </button>
            </Card>
          );
        })}
      </div>
      <p className="mt-2 rounded-xl bg-white/60 p-2.5 text-[11px] opacity-70 ring-1 ring-stone-200">
        Rare and legendary seeds are never sold. They arrive in trader packages — and traders only come
        when you've done something real.
      </p>

      <SectionTitle>Objects — one-time, no upkeep</SectionTitle>
      <div className="flex flex-col gap-2">
        {OBJECTS.map((o) => (
          <Card key={o.id} className="flex items-center gap-3">
            <Sprite id={o.id} size={44} />
            <div className="flex-1">
              <div className="text-sm font-bold">{o.name}</div>
              <div className="text-[11px] opacity-60">{o.blurb}</div>
              <TagChips tags={{ ...o.tags, ...(o.tagsAtNight ?? {}) }} />
            </div>
            <button
              className="bg-leaf flex items-center gap-1 rounded-xl px-3 py-2 text-sm font-bold text-white shadow hover:brightness-105 disabled:opacity-40"
              disabled={game.coins < o.cost}
              onClick={() => buyObject_(o.id)}
            >
              <Coin n={o.cost} light />
            </button>
          </Card>
        ))}
      </div>

      <SectionTitle>Your grounds</SectionTitle>
      <Card>
        <div className="flex items-center gap-1.5 text-sm font-bold">
          <Sprite id="icon_scissors" size={18} /> Overgrown corners
        </div>
        <p className="mt-0.5 text-xs opacity-70">
          {brambles > 0 ? (
            <>
              {brambles} bramble patch{brambles === 1 ? '' : 'es'} left — tap one in the garden to clear it.
              Next: <Coin n={nextOvergrownPrice(game)} />.
            </>
          ) : (
            'All clear! The whole base garden is yours.'
          )}
        </p>
        {expansions > 0 && (
          <p className="mt-1.5 text-xs opacity-70">
            {expansions} designated expansion area{expansions === 1 ? '' : 's'} (dashed circles) —{' '}
            <Coin n={EXPANSION_SLOT_COST} /> each, for running two builds at once.
          </p>
        )}
      </Card>
    </>
  );
}
