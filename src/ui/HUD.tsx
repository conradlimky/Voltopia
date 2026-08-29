/**
 * HUD — mobile layout: coins + guide up top, the persistent tag strip
 * (scheme §6: players must see cause and effect), Water-all with its
 * confirmation (ECONOMY.md open item), and the tree button that expands
 * into the tabs from the mockups: Shop · Social · Profile · Field Guide
 * (+ Quests). Inventory keeps its own always-visible button (scheme §3).
 */
import { useMemo, useState } from 'react';
import { TAGS, TAG_ICON } from '../config/content';
import { guideCompletion } from '../engine/guide';
import { waterAllPlan } from '../engine/plants';
import { computeGardenTags } from '../engine/tags';
import { useStore, type Panel } from '../state/store';
import { Sprite } from './art';
import { Coin } from './GardenScene';

export function HUD() {
  const game = useStore((s) => s.game);
  const now = useStore((s) => s.now);
  const setPanel = useStore((s) => s.setPanel);
  const panel = useStore((s) => s.panel);
  const [menuOpen, setMenuOpen] = useState(false);
  const [waterConfirm, setWaterConfirm] = useState(false);

  const tags = useMemo(() => computeGardenTags(game, now), [game, now]);
  const guide = guideCompletion(game);
  const thirstyPlan = waterAllPlan(game, now, true);
  const scale = game.clock.scale;

  const open = (p: Panel) => {
    setPanel(panel === p ? null : p);
    setMenuOpen(false);
  };

  return (
    <>
      {/* top bar */}
      <div className="pointer-events-none absolute top-3 right-3 left-3 z-20 flex items-center gap-1.5">
        <Chip>
          <Sprite id="icon_coin" size={17} /> {game.coins}
        </Chip>
        <Chip>
          <Sprite id="icon_book" size={17} /> {guide.pct}%
        </Chip>
        {scale !== 1 && (
          <Chip className="bg-amber-100 ring-amber-300">
            <Sprite id="icon_fast" size={15} /> ×{scale}
          </Chip>
        )}
        <div className="flex-1" />
        <button
          className="bg-pond pointer-events-auto flex items-center gap-1.5 rounded-full py-1.5 pr-3 pl-2 text-xs font-bold text-white shadow-md ring-1 ring-sky-700/30 hover:brightness-105 disabled:opacity-50"
          disabled={thirstyPlan.plantIds.length === 0}
          onClick={() => setWaterConfirm(true)}
        >
          <Sprite id="tag_wet" size={16} />
          Water all{thirstyPlan.plantIds.length > 0 ? ` (${thirstyPlan.plantIds.length})` : ''}
        </button>
      </div>

      {/* the persistent garden profile — compact tag strip */}
      <div className="pointer-events-none absolute bottom-24 left-1/2 z-20 flex -translate-x-1/2 gap-1 rounded-2xl bg-white/85 px-2 py-1.5 shadow-lg ring-1 ring-stone-200 backdrop-blur">
        {TAGS.map((t) => (
          <span
            key={t}
            title={t}
            className={`flex items-center gap-0.5 rounded-full px-1 text-[11px] font-bold ${tags[t] > 0 ? 'text-ink' : 'opacity-30'}`}
          >
            <Sprite id={TAG_ICON[t]} size={15} />
            {Math.round(tags[t] * 10) / 10}
          </span>
        ))}
      </div>

      {/* bottom-left: inventory — the one always-visible button (scheme §3) */}
      <div className="absolute bottom-5 left-4 z-20">
        <button
          className="flex items-center gap-1.5 rounded-2xl bg-white/95 px-3.5 py-2.5 shadow-lg ring-1 ring-stone-200 hover:bg-white"
          onClick={() => open('inventory')}
        >
          <Sprite id="icon_bag" size={26} />
          <span className="text-xs font-bold">Inventory</span>
        </button>
      </div>

      {/* bottom-right: the tree menu → tabs (per mockups) */}
      <div className="absolute right-4 bottom-5 z-20 flex flex-col items-end gap-2">
        {menuOpen && (
          <div className="anim-pop flex flex-col gap-1.5">
            <MenuButton onClick={() => open('shop')} label="Shop" icon="icon_seedpack" />
            <MenuButton onClick={() => open('quests')} label="Quests" icon="icon_quests" />
            <MenuButton onClick={() => open('social')} label="Social" icon="icon_social" />
            <MenuButton onClick={() => open('profile')} label="Profile" icon="icon_profile" />
            <MenuButton onClick={() => open('guide')} label="Field Guide" icon="icon_book" />
          </div>
        )}
        <button
          className={`flex h-16 w-16 items-center justify-center rounded-full shadow-lg ring-1 ring-stone-300 transition-transform ${menuOpen ? 'bg-leaf rotate-12' : 'bg-white/95 hover:scale-105'}`}
          onClick={() => setMenuOpen((v) => !v)}
          aria-label="Menu"
        >
          <Sprite id="icon_tree_menu" size={40} />
        </button>
      </div>

      {waterConfirm && <WaterAllModal onClose={() => setWaterConfirm(false)} />}
    </>
  );
}

function Chip({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return (
    <span
      className={`pointer-events-auto flex items-center gap-1 rounded-full bg-white/90 px-2.5 py-1 text-xs font-bold shadow ring-1 ring-stone-200 ${className}`}
    >
      {children}
    </span>
  );
}

function MenuButton({ onClick, label, icon }: { onClick: () => void; label: string; icon: string }) {
  return (
    <button
      className="flex items-center gap-2 rounded-full bg-white/95 py-1.5 pr-4 pl-2 text-sm font-bold shadow-lg ring-1 ring-stone-200 hover:bg-white"
      onClick={onClick}
    >
      <Sprite id={icon} size={26} /> {label}
    </button>
  );
}

/**
 * The confirmation ECONOMY.md insists on: shows the total before spending,
 * defaults to only-what's-thirsty.
 */
function WaterAllModal({ onClose }: { onClose: () => void }) {
  const game = useStore((s) => s.game);
  const now = useStore((s) => s.now);
  const waterMany = useStore((s) => s.waterMany);
  const [includeGrowth, setIncludeGrowth] = useState(false);

  const plan = waterAllPlan(game, now, !includeGrowth);

  return (
    <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/30 p-5" onClick={onClose}>
      <div className="anim-pop w-full max-w-sm rounded-3xl bg-white p-5 shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <h2 className="flex items-center gap-2 text-lg font-bold">
          <Sprite id="tag_wet" size={24} /> Water all
        </h2>
        <p className="mt-1 text-sm opacity-75">
          {plan.plantIds.length} plant{plan.plantIds.length === 1 ? '' : 's'} · total <Coin n={plan.total} />
        </p>
        <label className="mt-3 flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={includeGrowth}
            onChange={(e) => setIncludeGrowth(e.target.checked)}
            className="accent-leaf h-4 w-4"
          />
          Also water plants that are ready for a growth watering
        </label>
        <div className="mt-4 flex gap-2">
          <button
            className="bg-pond flex flex-1 items-center justify-center gap-1 rounded-xl px-4 py-2.5 font-bold text-white shadow hover:brightness-105 disabled:opacity-40"
            disabled={plan.plantIds.length === 0 || game.coins < plan.total}
            onClick={() => {
              waterMany(plan.plantIds);
              onClose();
            }}
          >
            Water · <Coin n={plan.total} light />
          </button>
          <button className="rounded-xl bg-stone-200 px-4 py-2.5 font-bold hover:bg-stone-300" onClick={onClose}>
            Not now
          </button>
        </div>
        {game.coins < plan.total && (
          <p className="mt-2 text-xs font-semibold text-orange-500">Not enough coins — quests pay for water.</p>
        )}
      </div>
    </div>
  );
}
