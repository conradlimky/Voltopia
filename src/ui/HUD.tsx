/**
 * HUD — laid out per the design artifact's "full lineup":
 * status row (coins · dev ×100 toggle), the tree "Tabs" button top-LEFT
 * opening the navigation menu (Garden / Shop / Missions / Inventory /
 * Parcels / Field Guide / Social), DAY chip top-right, and the floating
 * Album progress card along the bottom. No garden tag counters — players
 * see cause and effect through creatures, not numbers.
 */
import { useState } from 'react';
import { guideCompletion } from '../engine/guide';
import { waterAllPlan } from '../engine/plants';
import { dayOf } from '../engine/clock';
import { useStore, type Panel } from '../state/store';
import { Sprite } from './art';
import { Coin } from './GardenScene';

const DAY_MS = 24 * 3600 * 1000;

export function HUD() {
  const game = useStore((s) => s.game);
  const now = useStore((s) => s.now);
  const setPanel = useStore((s) => s.setPanel);
  const panel = useStore((s) => s.panel);
  const toggleFast = useStore((s) => s.toggleFast);
  const [menuOpen, setMenuOpen] = useState(false);

  const guide = guideCompletion(game);
  const scale = game.clock.scale;
  const fast = scale === 100;
  const day = Math.max(1, Math.floor((now - game.createdAt) / DAY_MS) + 1);
  const missionsLeft = 4 - ['aircon_25', 'fans_not_aircon', 'sockets_off', 'green_transport'].filter(
    (q) => game.quests.dailies[q]?.day === dayOf(now),
  ).length;

  const open = (p: Panel) => {
    setPanel(panel === p ? null : p);
    setMenuOpen(false);
  };

  return (
    <>
      {/* status row */}
      <div className="pointer-events-none absolute top-3 right-3 left-3 z-20 flex items-center gap-2">
        <span className="ds-pill pointer-events-auto flex items-center gap-1.5 bg-paper py-1 pr-3 pl-1.5 text-sm">
          <Sprite id="icon_coin" size={20} /> {game.coins.toLocaleString()}
        </span>
        <div className="flex-1" />
        {/* dev mode: tick speed ×100 */}
        <button
          className={`ds-pill pointer-events-auto flex items-center gap-1 px-2.5 py-1 text-xs transition-colors ${
            fast ? 'bg-terra text-white' : 'bg-paper hover:bg-cream'
          }`}
          onClick={toggleFast}
          title="Dev mode — tick speed ×100"
        >
          <Sprite id="icon_fast" size={16} /> {fast ? '×100' : 'dev'}
        </button>
        {scale !== 1 && scale !== 100 && (
          <span className="ds-pill pointer-events-auto bg-sun/40 px-2.5 py-1 text-xs">×{scale}</span>
        )}
      </div>

      {/* second row: Tabs (tree) button LEFT · day chip RIGHT */}
      <div className="absolute top-14 right-3 left-3 z-20 flex items-start justify-between">
        <div className="flex flex-col gap-1.5">
          <button
            className={`flex h-12 w-12 items-center justify-center rounded-full border-2 border-ink shadow-md transition-transform ${menuOpen ? 'bg-sun/60 rotate-12' : 'bg-paper hover:bg-cream'}`}
            onClick={() => setMenuOpen((v) => !v)}
            aria-label="Tabs"
          >
            <Sprite id="icon_tree_menu" size={30} />
          </button>
          {menuOpen && (
            <div className="anim-pop flex flex-col items-start gap-1.5">
              <MenuButton label="Garden" icon="icon_leaf" active={!panel} onClick={() => open(null)} />
              <MenuButton label="Shop" icon="icon_seedpack" onClick={() => open('shop')} />
              <MenuButton label="Missions" icon="icon_quests" badge={missionsLeft || undefined} onClick={() => open('quests')} />
              <MenuButton label="Inventory" icon="icon_bag" onClick={() => open('inventory')} />
              <MenuButton label="Parcels" icon="pkg_parcel" badge={game.packages.length || undefined} onClick={() => open('parcels')} />
              <MenuButton label="Field Guide" icon="icon_book" onClick={() => open('guide')} />
              <MenuButton label="Social" icon="icon_social" onClick={() => open('social')} />
            </div>
          )}
        </div>
        <span className="ds-pill bg-ink px-3 py-1 text-[11px] font-bold tracking-wider text-cream uppercase">
          Day {day}
        </span>
      </div>

      {/* floating album card (replaces the tag counters) */}
      <button
        className="ds-card absolute right-4 bottom-4 left-4 z-20 flex items-center gap-3 px-4 py-2.5 text-left"
        onClick={() => open('guide')}
      >
        <Sprite id="icon_book" size={28} />
        <div className="flex-1">
          <div className="text-sm font-bold">
            Field Guide {guide.recorded} / {guide.total}
          </div>
          <div className="mt-1 h-2.5 w-full rounded-full bg-cream ring-1 ring-ink/20">
            <div
              className="h-2.5 rounded-full bg-terra transition-all"
              style={{ width: `${Math.max(4, guide.pct)}%` }}
            />
          </div>
        </div>
        <span className="font-display text-lg">{guide.pct}%</span>
      </button>

      <WaterAllModal />
    </>
  );
}

function MenuButton({
  onClick,
  label,
  icon,
  badge,
  active,
}: {
  onClick: () => void;
  label: string;
  icon: string;
  badge?: number;
  active?: boolean;
}) {
  return (
    <button
      className={`ds-pill relative flex items-center gap-2 py-1.5 pr-4 pl-2 text-sm shadow-md ${active ? 'bg-sage text-white' : 'bg-paper hover:bg-cream'}`}
      onClick={onClick}
    >
      <Sprite id={icon} size={22} /> {label}
      {badge !== undefined && (
        <span className="absolute -top-1.5 -right-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-terra text-[10px] font-bold text-white ring-2 ring-paper">
          {badge}
        </span>
      )}
    </button>
  );
}

/**
 * The confirmation ECONOMY.md insists on: shows the total before spending,
 * defaults to only-what's-thirsty. Opened by long-pressing (or
 * shift-clicking) any plant's watering can.
 */
function WaterAllModal() {
  const open = useStore((s) => s.waterAllOpen);
  const setOpen = useStore((s) => s.setWaterAllOpen);
  const game = useStore((s) => s.game);
  const now = useStore((s) => s.now);
  const waterMany = useStore((s) => s.waterMany);
  const [includeGrowth, setIncludeGrowth] = useState(false);

  if (!open) return null;
  const plan = waterAllPlan(game, now, !includeGrowth);
  const close = () => setOpen(false);

  return (
    <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/30 p-5" onClick={close}>
      <div className="ds-card anim-pop w-full max-w-sm p-5" onClick={(e) => e.stopPropagation()}>
        <h2 className="font-display flex items-center gap-2 text-lg">
          <Sprite id="watering_can" size={30} /> Water everything?
        </h2>
        <p className="mt-1 text-sm opacity-75">
          {plan.plantIds.length} plant{plan.plantIds.length === 1 ? '' : 's'} · total <Coin n={plan.total} />
        </p>
        <label className="mt-3 flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={includeGrowth}
            onChange={(e) => setIncludeGrowth(e.target.checked)}
            className="h-4 w-4 accent-leaf"
          />
          Also water plants that are ready for a growth watering
        </label>
        <div className="mt-4 flex gap-2">
          <button
            className="ds-pill flex flex-1 items-center justify-center gap-1 bg-pond px-4 py-2.5 font-bold text-white hover:brightness-105 disabled:opacity-40"
            disabled={plan.plantIds.length === 0 || game.coins < plan.total}
            onClick={() => {
              waterMany(plan.plantIds);
              close();
            }}
          >
            Water · <Coin n={plan.total} light />
          </button>
          <button className="ds-pill bg-cream px-4 py-2.5 font-bold hover:bg-wall" onClick={close}>
            Not now
          </button>
        </div>
        {game.coins < plan.total && (
          <p className="mt-2 text-xs font-semibold text-terra">Not enough coins — missions pay for water.</p>
        )}
        {plan.plantIds.length === 0 && <p className="mt-2 text-xs opacity-60">Nothing needs water right now.</p>}
      </div>
    </div>
  );
}
