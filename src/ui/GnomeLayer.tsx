/**
 * GnomeLayer — the Gnome delivery banner + the magic-seed grow mini-game.
 *
 * Grow game: the seed floats centre like a Pokémon-GO egg. The player
 * press-and-holds a watering can; while held, the can pours and growth
 * accrues (GROW_GAME.pointsPerSecond) from a limited reservoir that refills
 * between holds. As growth passes each form's threshold the seed visibly
 * sprouts to that form. Releasing pauses (with a gentle idle drain). "Harvest"
 * locks in the highest form reached; the seed's rarity then biases whether it
 * lucks even higher (FORM_ODDS), and the reveal pays out the loot.
 */
import { useEffect, useRef, useState } from 'react';
import { GROWN_FORMS, GROW_GAME, type GrownForm } from '../config/balance';
import {
  COSMETIC_BY_ID,
  GNOME,
  GROWN_FORM_DEF,
  MAGIC_SEED_RARITY,
  OBJECT_BY_ID,
  PLANT_BY_ID,
} from '../config/content';
import { useStore } from '../state/store';
import { Sprite } from './art';

export function GnomeLayer() {
  return (
    <>
      <GnomeBanner />
      <GrowGame />
    </>
  );
}

function GnomeBanner() {
  const banner = useStore((s) => s.seedBanner);
  const clear = useStore((s) => s.clearSeedBanner);
  const setPanel = useStore((s) => s.setPanel);

  useEffect(() => {
    if (!banner) return;
    const t = setTimeout(clear, 5000);
    return () => clearTimeout(t);
  }, [banner, clear]);

  if (!banner) return null;
  const r = MAGIC_SEED_RARITY[banner.rarity];
  return (
    <div className="absolute right-4 bottom-24 left-4 z-30 flex justify-center">
      <button
        className="ds-card anim-pop flex items-center gap-3 px-4 py-3 text-left"
        onClick={() => {
          clear();
          setPanel('magicseeds');
        }}
      >
        <span className="anim-bob">
          <Sprite id={GNOME.art} size={52} />
        </span>
        <div>
          <div className="font-display text-sm">{GNOME.name}</div>
          <div className="max-w-60 text-xs opacity-75">{GNOME.arrival}</div>
          <div className="text-xs font-bold" style={{ color: r.color }}>
            A {r.label} magic seed — tap to grow it →
          </div>
        </div>
      </button>
    </div>
  );
}

/** Which form a given growth-point total has reached. */
function formForPoints(points: number): GrownForm {
  let form: GrownForm = 'seedling';
  for (const f of GROWN_FORMS) {
    if (points >= GROW_GAME.formThreshold[f]) form = f;
  }
  return form;
}

function GrowGame() {
  const flow = useStore((s) => s.growing);
  if (!flow) return null;
  return <GrowGameInner key={flow.seed.id} />;
}

function GrowGameInner() {
  const flow = useStore((s) => s.growing)!;
  const finishGrowing = useStore((s) => s.finishGrowing);
  const closeGrowing = useStore((s) => s.closeGrowing);

  // Growth state lives in refs so the RAF loop is created ONCE and never
  // tears down mid-grow; component state mirrors it for rendering.
  const pointsRef = useRef(0);
  const canRef = useRef(GROW_GAME.canCapacityMs);
  const holding = useRef(false);
  const [points, setPoints] = useState(0);
  const [can, setCan] = useState(GROW_GAME.canCapacityMs);
  const [heldNow, setHeldNow] = useState(false);
  const last = useRef(0);

  const r = MAGIC_SEED_RARITY[flow.seed.rarity];
  const reached = formForPoints(points);
  const result = flow.result;

  useEffect(() => {
    if (result) return;
    // A short interval (not rAF) drives growth: rAF is paused when the tab
    // isn't visible, which would stall the mini-game; setInterval keeps
    // ticking, and the performance.now() delta keeps the rate accurate.
    last.current = performance.now();
    const iv = setInterval(() => {
      const now = performance.now();
      const dt = Math.min(0.2, (now - last.current) / 1000);
      last.current = now;
      if (holding.current && canRef.current > 0) {
        pointsRef.current += GROW_GAME.pointsPerSecond * dt;
        canRef.current = Math.max(0, canRef.current - dt * 1000);
      } else {
        pointsRef.current = Math.max(0, pointsRef.current - GROW_GAME.idleDrainPerSecond * dt);
        canRef.current = Math.min(
          GROW_GAME.canCapacityMs,
          canRef.current + (dt * 1000 * GROW_GAME.canCapacityMs) / GROW_GAME.canRefillMs,
        );
      }
      setPoints(pointsRef.current);
      setCan(canRef.current);
    }, 40);
    return () => clearInterval(iv);
  }, [result]);

  const press = () => {
    holding.current = true;
    setHeldNow(true);
  };
  const release = () => {
    holding.current = false;
    setHeldNow(false);
  };

  const maxThreshold = GROW_GAME.formThreshold.huge_tree;
  const barPct = Math.min(100, (points / maxThreshold) * 100);
  const formDef = GROWN_FORM_DEF[reached];
  const formArt = points < GROW_GAME.formThreshold.seedling ? 'magic_seed' : formDef.art;
  const canEmptyPct = Math.round((can / GROW_GAME.canCapacityMs) * 100);

  return (
    <div className="absolute inset-0 z-40 flex flex-col items-center justify-center overflow-hidden bg-night/95 select-none">
      {/* rays */}
      <div className="pointer-events-none absolute top-[42%] left-1/2" style={{ animation: 'rays-spin 50s linear infinite', transformOrigin: 'center' }}>
        <svg width="1200" height="1200" viewBox="-600 -600 1200 1200" style={{ transform: 'translate(-50%,-50%)' }}>
          {Array.from({ length: 12 }, (_, i) => (
            <path key={i} d="M0 0 L110 -600 L-110 -600 Z" fill="rgba(245,239,216,0.07)" transform={`rotate(${i * 30})`} />
          ))}
        </svg>
      </div>

      {result ? (
        <Reveal
          form={result.form}
          rewards={result.rewards}
          rarity={flow.seed.rarity}
          onClose={closeGrowing}
        />
      ) : (
        <div className="relative flex h-full w-full flex-col items-center justify-between py-10">
          <div className="text-center">
            <div className="flex items-center justify-center gap-2 text-sm font-bold text-cream/90">
              <Sprite id={GNOME.art} size={28} /> Growing a
              <span style={{ color: r.color }}>{r.label}</span> seed
            </div>
            <div className="mt-1 font-display text-2xl text-cream">{formDef.name}</div>
            <div className="text-xs text-cream/60">{formDef.tierLabel}</div>
          </div>

          {/* the egg-like seed, centre */}
          <div className="relative flex items-center justify-center">
            <div
              className="absolute h-56 w-56 rounded-full"
              style={{ background: `radial-gradient(circle, ${r.glow} 0%, transparent 70%)` }}
            />
            <div className={heldNow ? 'anim-glow' : undefined} style={{ transform: `scale(${0.9 + Math.min(0.5, points / maxThreshold)})`, transition: 'transform 0.2s' }}>
              <Sprite id={formArt} size={130} />
            </div>
            {/* pour droplets when holding */}
            {heldNow && (
              <div className="pointer-events-none absolute -top-2 left-1/2 -translate-x-1/2">
                {[0, 1, 2].map((i) => (
                  <span
                    key={i}
                    className="absolute h-2 w-2 rounded-full bg-pond"
                    style={{ left: (i - 1) * 12, animation: `droplet 0.6s ease-in ${i * 0.12}s infinite` }}
                  />
                ))}
              </div>
            )}
          </div>

          {/* growth bar with form ticks */}
          <div className="w-72">
            <div className="relative h-4 w-full rounded-full border-2 border-cream/40 bg-black/30">
              <div className="h-full rounded-full bg-gradient-to-r from-leaf-mist to-leaf" style={{ width: `${barPct}%`, transition: 'width 0.1s' }} />
              {GROWN_FORMS.map((f) => (
                <span
                  key={f}
                  className="absolute top-1/2 h-3 w-0.5 -translate-y-1/2 bg-cream/40"
                  style={{ left: `${(GROW_GAME.formThreshold[f] / maxThreshold) * 100}%` }}
                />
              ))}
            </div>
            <div className="mt-1 flex justify-between text-[9px] font-bold text-cream/50 uppercase">
              <span>seedling</span>
              <span>sapling</span>
              <span>tree</span>
              <span>huge</span>
            </div>
          </div>

          {/* the watering can — press & hold (all input kinds, capture) */}
          <div className="flex flex-col items-center gap-2">
            <button
              className="flex h-24 w-24 touch-none items-center justify-center rounded-full border-4 border-cream/60 bg-paper/95 shadow-lg select-none active:scale-95"
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture?.(e.pointerId);
                press();
              }}
              onPointerUp={release}
              onPointerCancel={release}
              onMouseDown={press}
              onMouseUp={release}
              onMouseLeave={release}
              onTouchStart={press}
              onTouchEnd={release}
              style={{ opacity: can <= 0 ? 0.5 : 1 }}
            >
              <span className={heldNow ? 'anim-shake' : undefined}>
                <Sprite id="watering_can" size={64} />
              </span>
            </button>
            <div className="h-1.5 w-24 rounded-full bg-black/30">
              <div className="h-1.5 rounded-full bg-pond" style={{ width: `${canEmptyPct}%` }} />
            </div>
            <div className="text-xs font-bold text-cream/70">Press & hold to water</div>
          </div>

          <button
            className="ds-pill bg-leaf px-6 py-2.5 font-bold text-white shadow-md hover:brightness-105 disabled:opacity-40"
            disabled={points < GROW_GAME.formThreshold.seedling}
            onClick={() => finishGrowing(reached)}
          >
            Harvest {formDef.name}
          </button>
        </div>
      )}
    </div>
  );
}

function Reveal({
  form,
  rewards,
  rarity,
  onClose,
}: {
  form: GrownForm;
  rewards: import('../engine/types').LootResult[];
  rarity: import('../config/balance').SeedRarity;
  onClose: () => void;
}) {
  const def = GROWN_FORM_DEF[form];
  const r = MAGIC_SEED_RARITY[rarity];
  return (
    <div className="relative flex flex-col items-center px-6 text-center" onClick={onClose}>
      <span className="rounded-full bg-black/25 px-4 py-1.5 text-[10px] font-bold tracking-[0.15em] text-cream/85 uppercase" style={{ color: r.color }}>
        {r.label} seed grew a…
      </span>
      <h1 className="font-display mt-3 text-4xl text-cream drop-shadow-[0_2px_0_rgba(0,0,0,0.3)]">{def.name}!</h1>
      <div className="anim-pop mt-4">
        <Sprite id={def.art} size={140} className={form === 'huge_tree' ? 'anim-glow' : undefined} />
      </div>

      <div className="mt-6 flex flex-wrap items-stretch justify-center gap-2">
        {rewards.map((loot, i) => (
          <RewardCard key={i} loot={loot} />
        ))}
      </div>
      {rewards.length > 1 && (
        <span className="mt-3 rounded-full bg-sun/25 px-4 py-1.5 text-xs font-bold text-sun">
          {rewards.length} rewards!
        </span>
      )}

      <button className="ds-pill bg-leaf mt-6 px-6 py-2.5 font-bold text-white hover:brightness-105" onClick={onClose}>
        Take it all
      </button>
    </div>
  );
}

function RewardCard({ loot }: { loot: import('../engine/types').LootResult }) {
  const card = (() => {
    switch (loot.kind) {
      case 'seed': {
        const s = PLANT_BY_ID[loot.id!];
        return { art: s.id, badge: 'stage_seed', title: `${s.name} seed`, sub: `${loot.rarity} plant`, big: loot.rarity === 'legendary' };
      }
      case 'coins':
        return { art: 'icon_coin', title: `+${loot.amount}`, sub: 'coins', big: false };
      case 'object': {
        const o = OBJECT_BY_ID[loot.id!];
        return { art: o.id, title: o.name, sub: 'on your shelf', big: false };
      }
      case 'cosmetic': {
        const c = COSMETIC_BY_ID[loot.id!];
        return { art: c.id, title: c.name, sub: 'decor', big: false };
      }
    }
  })();
  return (
    <div className={`ds-card w-28 p-3 ${card.big ? 'ring-4 ring-sun' : ''}`}>
      <div className="relative inline-block">
        <Sprite id={card.art} size={52} />
        {'badge' in card && card.badge && (
          <span className="border-ink bg-paper absolute -right-2 -bottom-1 rounded-full border-2 p-0.5">
            <Sprite id={card.badge} size={18} />
          </span>
        )}
      </div>
      <div className="mt-1 text-xs leading-4 font-bold">{card.title}</div>
      <div className="text-[10px] opacity-60">{card.sub}</div>
    </div>
  );
}
