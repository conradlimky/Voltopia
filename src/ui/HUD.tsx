/**
 * HUD — coins, Field Guide %, the persistent tag panel (scheme §6: players
 * must see cause and effect), Water-all with its confirmation (ECONOMY.md
 * open item), and the tree menu that expands into the tabs.
 */
import { useMemo, useState } from 'react';
import { TAGS } from '../config/content';
import { guideCompletion } from '../engine/guide';
import { waterAllPlan } from '../engine/plants';
import { computeGardenTags } from '../engine/tags';
import { useStore, type Panel } from '../state/store';

const TAG_EMOJI: Record<string, string> = {
  Bright: '☀️',
  Fragrant: '🌸',
  Shady: '🌳',
  Fruiting: '🍒',
  Wet: '💧',
  Tall: '🌴',
  Cosy: '🧺',
};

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
      {/* top-left: coins + guide */}
      <div className="pointer-events-none absolute top-3 left-3 z-20 flex gap-2">
        <Chip>🪙 {game.coins}</Chip>
        <Chip>
          📖 {guide.recorded}/{guide.total} · {guide.pct}%
        </Chip>
        {scale !== 1 && <Chip className="bg-amber-100 ring-amber-300">⏩ ×{scale}</Chip>}
      </div>

      {/* top-right: water all */}
      <div className="absolute top-3 right-3 z-20">
        <button
          className="rounded-full bg-pond px-4 py-2 text-sm font-bold text-white shadow-md ring-1 ring-sky-600/30 hover:brightness-105 disabled:opacity-50"
          disabled={thirstyPlan.plantIds.length === 0}
          onClick={() => setWaterConfirm(true)}
        >
          💧 Water all{thirstyPlan.plantIds.length > 0 ? ` (${thirstyPlan.plantIds.length}) · 🪙${thirstyPlan.total}` : ''}
        </button>
      </div>

      {/* bottom-left: inventory — the one always-visible button (scheme §3) */}
      <div className="absolute bottom-4 left-4 z-20">
        <button
          className="rounded-2xl bg-white/95 px-4 py-3 text-lg font-bold shadow-lg ring-1 ring-stone-200 hover:bg-white"
          onClick={() => open('inventory')}
        >
          🎒 <span className="text-sm">Inventory</span>
        </button>
      </div>

      {/* bottom-center: the persistent garden profile */}
      <div className="pointer-events-none absolute bottom-4 left-1/2 z-20 flex -translate-x-1/2 gap-1.5 rounded-2xl bg-white/85 px-3 py-2 shadow-lg ring-1 ring-stone-200 backdrop-blur">
        {TAGS.map((t) => (
          <span
            key={t}
            title={t}
            className={`rounded-full px-2 py-0.5 text-xs font-bold ${tags[t] > 0 ? 'bg-leaf/15 text-ink' : 'opacity-35'}`}
          >
            {TAG_EMOJI[t]} {Math.round(tags[t] * 10) / 10}
          </span>
        ))}
      </div>

      {/* bottom-right: the tree menu */}
      <div className="absolute right-4 bottom-4 z-20 flex flex-col items-end gap-2">
        {menuOpen && (
          <div className="flex flex-col gap-2 anim-pop">
            <MenuButton onClick={() => open('shop')} label="Shop" emoji="🛍️" />
            <MenuButton onClick={() => open('guide')} label="Field Guide" emoji="📖" />
            <MenuButton onClick={() => open('quests')} label="Quests" emoji="✅" />
          </div>
        )}
        <button
          className={`h-16 w-16 rounded-full text-3xl shadow-lg ring-1 ring-stone-300 transition-transform ${menuOpen ? 'rotate-12 bg-leaf text-white' : 'bg-white/95 hover:scale-105'}`}
          onClick={() => setMenuOpen((v) => !v)}
          aria-label="Menu"
        >
          🌳
        </button>
      </div>

      {waterConfirm && <WaterAllModal onClose={() => setWaterConfirm(false)} />}
    </>
  );
}

function Chip({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return (
    <span
      className={`rounded-full bg-white/90 px-3 py-1.5 text-sm font-bold shadow ring-1 ring-stone-200 ${className}`}
    >
      {children}
    </span>
  );
}

function MenuButton({ onClick, label, emoji }: { onClick: () => void; label: string; emoji: string }) {
  return (
    <button
      className="flex items-center gap-2 rounded-full bg-white/95 py-2 pr-4 pl-3 text-sm font-bold shadow-lg ring-1 ring-stone-200 hover:bg-white"
      onClick={onClick}
    >
      <span className="text-xl">{emoji}</span> {label}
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
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/30" onClick={onClose}>
      <div className="w-96 rounded-3xl bg-white p-5 shadow-2xl anim-pop" onClick={(e) => e.stopPropagation()}>
        <h2 className="text-lg font-bold">💧 Water all</h2>
        <p className="mt-1 text-sm opacity-75">
          {plan.plantIds.length} plant{plan.plantIds.length === 1 ? '' : 's'} · total{' '}
          <b className="text-ink">🪙{plan.total}</b>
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
            className="flex-1 rounded-xl bg-pond px-4 py-2.5 font-bold text-white shadow hover:brightness-105 disabled:opacity-40"
            disabled={plan.plantIds.length === 0 || game.coins < plan.total}
            onClick={() => {
              waterMany(plan.plantIds);
              onClose();
            }}
          >
            Water · 🪙{plan.total}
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
