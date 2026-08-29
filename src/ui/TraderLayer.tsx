/**
 * TraderLayer — arrival banner + the package-opening ceremony.
 *
 * One parameterised component covers all four tiers (per the build notes:
 * never four bespoke animations). Timing scales with OPENING_ANIMATION_MS —
 * the escalation IS the reward (scheme §11: never skip to a contents list).
 */
import { useEffect, useState } from 'react';
import { OPENING_ANIMATION_MS } from '../config/balance';
import { COSMETIC_BY_ID, OBJECT_BY_ID, PLANT_BY_ID, TRADERS } from '../config/content';
import { useStore } from '../state/store';
import { Sprite } from './art';

export function TraderLayer() {
  return (
    <>
      <TraderBanner />
      <PackageOpening />
    </>
  );
}

function TraderBanner() {
  const banner = useStore((s) => s.traderBanner);
  const clear = useStore((s) => s.clearTraderBanner);

  useEffect(() => {
    if (!banner) return;
    const t = setTimeout(clear, 5000);
    return () => clearTimeout(t);
  }, [banner, clear]);

  if (!banner) return null;
  const trader = TRADERS[banner.tier];
  return (
    <div className="pointer-events-none absolute right-4 bottom-28 left-4 z-30 flex justify-center">
      <div className="anim-pop flex items-center gap-3 rounded-2xl bg-white/95 px-4 py-3 shadow-xl ring-2 ring-amber-300">
        <span className="anim-bob">
          <Sprite id={trader.art} size={52} />
        </span>
        <div>
          <div className="text-sm font-bold">{trader.name}</div>
          <div className="max-w-60 text-xs opacity-75">{trader.arrival}</div>
          <div className="text-xs font-bold text-amber-600">A package waits at the gate →</div>
        </div>
      </div>
    </div>
  );
}

/** Ceremony phases, timed off the tier's total duration. */
type Phase = 'arrive' | 'shake' | 'reveal';

function PackageOpening() {
  const opening = useStore((s) => s.opening);
  if (!opening) return null;
  // Key by package id: a fresh ceremony starts at 'arrive' with no state juggling.
  return <Ceremony key={opening.pkg.id} />;
}

function Ceremony() {
  const opening = useStore((s) => s.opening);
  const close = useStore((s) => s.closeOpening);
  const [phase, setPhase] = useState<Phase>('arrive');

  const tier = opening?.pkg.tier;

  useEffect(() => {
    if (!tier) return;
    const total = OPENING_ANIMATION_MS[tier];
    const t1 = setTimeout(() => setPhase('shake'), total * 0.35);
    const t2 = setTimeout(() => setPhase('reveal'), total);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [tier]);

  if (!opening || !tier) return null;
  const trader = TRADERS[tier];
  const wizard = tier === 'wizard';
  const epic = tier === 'night_market' || wizard;
  const loot = opening.loot;

  const lootCard = (() => {
    switch (loot.kind) {
      case 'seed': {
        const s = PLANT_BY_ID[loot.id!];
        return { art: s.id, badge: 'stage_seed', title: `${s.name} seed`, sub: `${loot.rarity} plant — grow it in the garden` };
      }
      case 'coins':
        return { art: 'icon_coin', title: `${loot.amount} coins`, sub: 'Straight into the watering fund' };
      case 'object': {
        const o = OBJECT_BY_ID[loot.id!];
        return { art: o.id, title: o.name, sub: 'On your shelf — place it from the Inventory' };
      }
      case 'cosmetic': {
        const c = COSMETIC_BY_ID[loot.id!];
        return { art: c.id, title: c.name, sub: 'Decor for your profile shelf' };
      }
    }
  })();

  return (
    <div
      className={`absolute inset-0 z-40 flex items-center justify-center transition-colors duration-700 ${
        wizard ? 'bg-[#101b33]/90' : epic ? 'bg-black/60' : 'bg-black/40'
      }`}
      onClick={phase === 'reveal' ? close : undefined}
    >
      {/* wizard light beam */}
      {wizard && phase !== 'arrive' && (
        <div
          className="pointer-events-none absolute top-0 left-1/2 h-full w-36 -translate-x-1/2 bg-gradient-to-b from-amber-200/70 to-transparent"
          style={{ animation: 'beam 1.2s ease-out both', transformOrigin: 'top' }}
        />
      )}
      <div className="relative px-6 text-center" onClick={(e) => e.stopPropagation()}>
        <div className="mb-3 flex items-center justify-center gap-2 text-sm font-bold text-white/90">
          <Sprite id={trader.art} size={34} /> {trader.name}
        </div>

        {phase !== 'reveal' ? (
          <div className={`inline-block ${phase === 'arrive' ? 'anim-drop' : 'anim-shake'} ${epic ? 'anim-glow' : ''}`}>
            <Sprite id={trader.packageArt} size={150} />
          </div>
        ) : (
          <div className="anim-pop w-72 rounded-3xl bg-white p-6 shadow-2xl">
            <div className={`relative inline-block ${loot.rarity === 'legendary' ? 'anim-glow' : ''}`}>
              <Sprite id={lootCard.art} size={100} />
              {'badge' in lootCard && lootCard.badge && (
                <span className="absolute -right-2 -bottom-1 rounded-full bg-white p-0.5 ring-1 ring-stone-200">
                  <Sprite id={lootCard.badge} size={30} />
                </span>
              )}
            </div>
            <div className="mt-2 text-lg font-bold">{lootCard.title}</div>
            <div className="text-sm opacity-70">{lootCard.sub}</div>
            {loot.rarity === 'legendary' && (
              <div className="mt-2 rounded-xl bg-amber-50 px-3 py-1.5 text-xs font-bold text-amber-700 ring-1 ring-amber-200">
                A month of behaviour, visible in your garden.
              </div>
            )}
            <button
              className="bg-leaf mt-4 w-full rounded-xl px-4 py-2.5 font-bold text-white shadow hover:brightness-105"
              onClick={close}
            >
              Take it
            </button>
          </div>
        )}

        {phase !== 'reveal' && (
          <div className="mt-4 text-xs font-semibold text-white/60">
            {phase === 'arrive' ? trader.arrival : wizard ? 'The chest hums…' : 'Something inside is moving…'}
          </div>
        )}
      </div>
    </div>
  );
}
