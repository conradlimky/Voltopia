/**
 * DevPanel — scheme §16, P0. Backtick (`) toggles it. A judge will not wait
 * six hours for a hedgehog; everything here fires in under three seconds.
 */
import { useState } from 'react';
import { RARITIES, type TraderTier } from '../config/balance';
import { CREATURES, TRADERS } from '../config/content';
import { useStore } from '../state/store';

export function DevPanel() {
  const open = useStore((s) => s.devOpen);
  const toggle = useStore((s) => s.toggleDev);
  const game = useStore((s) => s.game);
  const now = useStore((s) => s.now);
  const devSetScale = useStore((s) => s.devSetScale);
  const devAdvanceHours = useStore((s) => s.devAdvanceHours);
  const devCoins = useStore((s) => s.devCoins);
  const devSpawn = useStore((s) => s.devSpawn);
  const devGrow = useStore((s) => s.devGrow);
  const devTrader = useStore((s) => s.devTrader);
  const devShowcase_ = useStore((s) => s.devShowcase_);
  const devAllSeeds_ = useStore((s) => s.devAllSeeds_);
  const devReset = useStore((s) => s.devReset);
  const [creature, setCreature] = useState(CREATURES[0].id);

  if (!open) {
    return (
      <button
        className="absolute bottom-4 left-40 z-20 rounded-full bg-white/60 px-2.5 py-1 text-xs opacity-40 shadow hover:opacity-90"
        onClick={toggle}
        title="Dev panel (`)"
      >
        🐞
      </button>
    );
  }

  return (
    <div className="absolute top-14 left-3 z-40 w-80 rounded-2xl bg-ink/95 p-4 text-white shadow-2xl">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-bold tracking-wide uppercase">🐞 Dev / demo</h2>
        <button className="rounded-full bg-white/15 px-2 text-sm hover:bg-white/25" onClick={toggle}>
          ✕
        </button>
      </div>
      <p className="mt-1 text-[11px] opacity-60">
        Game time: {new Date(now).toLocaleString()} · scale ×{game.clock.scale}
      </p>

      <Section label="Time warp">
        {[1, 60, 1440].map((s) => (
          <Btn key={s} active={game.clock.scale === s} onClick={() => devSetScale(s)}>
            ×{s}
          </Btn>
        ))}
        {[1, 6, 24].map((h) => (
          <Btn key={h} onClick={() => devAdvanceHours(h)}>
            +{h}h
          </Btn>
        ))}
      </Section>

      <Section label="Force spawn">
        <select
          className="w-40 rounded-lg bg-white/15 px-2 py-1.5 text-xs font-semibold"
          value={creature}
          onChange={(e) => setCreature(e.target.value)}
        >
          {RARITIES.map((r) => (
            <optgroup key={r} label={r} className="bg-ink">
              {CREATURES.filter((c) => c.rarity === r).map((c) => (
                <option key={c.id} value={c.id}>
                  {c.emoji} {c.name}
                </option>
              ))}
            </optgroup>
          ))}
        </select>
        <Btn onClick={() => devSpawn(creature)}>Spawn</Btn>
      </Section>

      <Section label="Summon trader">
        {(Object.keys(TRADERS) as TraderTier[]).map((t) => (
          <Btn key={t} onClick={() => devTrader(t)} title={TRADERS[t].name}>
            {TRADERS[t].emoji}
          </Btn>
        ))}
      </Section>

      <Section label="Cheats">
        <Btn onClick={() => devCoins(500)}>+500 🪙</Btn>
        <Btn onClick={devGrow}>Grow all</Btn>
        <Btn onClick={devAllSeeds_}>All seeds</Btn>
      </Section>

      <Section label="Save">
        <Btn onClick={devShowcase_}>Showcase garden</Btn>
        <Btn onClick={devReset} danger>
          Reset
        </Btn>
      </Section>
    </div>
  );
}

function Section({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="mt-3">
      <div className="text-[10px] font-bold tracking-widest uppercase opacity-50">{label}</div>
      <div className="mt-1 flex flex-wrap items-center gap-1.5">{children}</div>
    </div>
  );
}

function Btn({
  children,
  onClick,
  active,
  danger,
  title,
}: {
  children: React.ReactNode;
  onClick: () => void;
  active?: boolean;
  danger?: boolean;
  title?: string;
}) {
  return (
    <button
      title={title}
      className={`rounded-lg px-2.5 py-1.5 text-xs font-bold transition-colors ${
        danger
          ? 'bg-red-400/30 hover:bg-red-400/50'
          : active
            ? 'bg-sun text-ink'
            : 'bg-white/15 hover:bg-white/25'
      }`}
      onClick={onClick}
    >
      {children}
    </button>
  );
}
