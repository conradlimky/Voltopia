/**
 * TraderLayer — arrival banner + the parcel-opening ceremony, staged per the
 * design's seed-pack board: the trader's parcel drops and shakes, then the
 * deep-olive rays screen with the source chip, big display title, reward
 * card and "tap anywhere to continue". One parameterised component covers
 * all four tiers; timing scales with OPENING_ANIMATION_MS (scheme §11 —
 * never skip straight to a contents list).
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
  const setPanel = useStore((s) => s.setPanel);

  useEffect(() => {
    if (!banner) return;
    const t = setTimeout(clear, 5000);
    return () => clearTimeout(t);
  }, [banner, clear]);

  if (!banner) return null;
  const trader = TRADERS[banner.tier];
  return (
    <div className="absolute right-4 bottom-24 left-4 z-30 flex justify-center">
      <button
        className="ds-card anim-pop flex items-center gap-3 px-4 py-3 text-left"
        onClick={() => {
          clear();
          setPanel('parcels');
        }}
      >
        <span className="anim-bob">
          <Sprite id={trader.art} size={52} />
        </span>
        <div>
          <div className="font-display text-sm">{trader.name}</div>
          <div className="max-w-60 text-xs opacity-75">{trader.arrival}</div>
          <div className="text-xs font-bold text-terra">A parcel is waiting — tap to open Parcels →</div>
        </div>
      </button>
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

const SOURCE_CHIP = (source: string): string => {
  if (source.startsWith('daily:')) return source.replace('daily:', '').replace(/_/g, ' ') + ' · mission';
  if (source.startsWith('benchmark:')) return source.replace('benchmark:', '').replace(/_/g, ' ') + ' · benchmark';
  if (source.startsWith('first_record:')) return 'first record · ' + source.replace('first_record:', '').replace(/_/g, ' ');
  return 'special delivery';
};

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
        return { art: s.id, badge: 'stage_seed', title: `${s.name} seed`, sub: `${loot.rarity} plant`, isNew: true };
      }
      case 'coins':
        return { art: 'icon_coin', title: `+${loot.amount} coins`, sub: 'into the watering fund', isNew: false };
      case 'object': {
        const o = OBJECT_BY_ID[loot.id!];
        return { art: o.id, title: o.name, sub: 'now on your shelf', isNew: true };
      }
      case 'cosmetic': {
        const c = COSMETIC_BY_ID[loot.id!];
        return { art: c.id, title: c.name, sub: 'decor for your profile', isNew: true };
      }
    }
  })();

  if (phase !== 'reveal') {
    return (
      <div className={`absolute inset-0 z-40 flex items-center justify-center ${epic ? 'bg-black/60' : 'bg-black/40'}`}>
        <div className="px-6 text-center">
          <div className="mb-3 flex items-center justify-center gap-2 text-sm font-bold text-white/90">
            <Sprite id={trader.art} size={34} /> {trader.name}
          </div>
          <div className={`inline-block ${phase === 'arrive' ? 'anim-drop' : 'anim-shake'} ${epic ? 'anim-glow' : ''}`}>
            <Sprite id={trader.packageArt} size={150} />
          </div>
          <div className="mt-4 text-xs font-semibold text-white/60">
            {phase === 'arrive' ? trader.arrival : wizard ? 'The chest hums…' : 'Something inside is moving…'}
          </div>
        </div>
      </div>
    );
  }

  // ── the rays reveal (design board: seed-pack opening) ──
  return (
    <div className="absolute inset-0 z-40 overflow-hidden bg-night" onClick={close}>
      {/* rotating rays */}
      <div
        className="pointer-events-none absolute top-[32%] left-1/2"
        style={{ animation: 'rays-spin 40s linear infinite', transformOrigin: 'center' }}
      >
        <svg width="1400" height="1400" viewBox="-700 -700 1400 1400" style={{ transform: 'translate(-50%,-50%)' }}>
          {Array.from({ length: 12 }, (_, i) => (
            <path
              key={i}
              d="M0 0 L120 -700 L-120 -700 Z"
              fill="rgba(245,239,216,0.10)"
              transform={`rotate(${i * 30})`}
            />
          ))}
        </svg>
      </div>

      <div className="relative flex h-full flex-col items-center justify-start pt-[10%] text-center">
        <span className="rounded-full bg-black/25 px-4 py-1.5 text-[10px] font-bold tracking-[0.15em] text-cream/85 uppercase">
          {SOURCE_CHIP(opening.pkg.source)}
        </span>
        <h1 className="font-display mt-3 text-4xl text-cream drop-shadow-[0_2px_0_rgba(0,0,0,0.3)]">
          {wizard ? 'Sealed Chest!' : tier === 'night_market' ? 'Night Parcel!' : tier === 'peddler' ? 'Trader Crate!' : 'Parcel!'}
        </h1>

        <div className="anim-pop mt-5">
          <Sprite id={trader.packageArt} size={140} className="anim-glow" />
        </div>

        {/* rewards row */}
        <div className="mt-6 flex items-stretch justify-center gap-2 px-6">
          <div className={`ds-card relative w-32 p-3 ${lootCard.isNew && loot.rarity === 'legendary' ? 'ring-4 ring-sun' : ''}`}>
            {lootCard.isNew && (
              <span className="absolute -top-2.5 left-1/2 -translate-x-1/2 rounded-full border-2 border-ink bg-sun px-2 py-0.5 text-[9px] font-bold">
                NEW!
              </span>
            )}
            <div className="relative inline-block">
              <Sprite id={lootCard.art} size={64} />
              {'badge' in lootCard && lootCard.badge && (
                <span className="absolute -right-2 -bottom-1 rounded-full border-2 border-ink bg-paper p-0.5">
                  <Sprite id={lootCard.badge} size={20} />
                </span>
              )}
            </div>
            <div className="mt-1 text-sm leading-4 font-bold">{lootCard.title}</div>
            <div className="text-[10px] opacity-60">{lootCard.sub}</div>
          </div>
        </div>

        {loot.rarity === 'legendary' && (
          <span className="mt-4 rounded-full bg-sun/25 px-4 py-1.5 text-xs font-bold text-sun">
            A month of behaviour, visible in your garden.
          </span>
        )}

        <div className="absolute bottom-8 left-1/2 -translate-x-1/2 text-xs font-bold text-cream/60">
          tap anywhere to continue
        </div>
      </div>
    </div>
  );
}
