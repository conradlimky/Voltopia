/**
 * GardenScene — the hand-drawn scene with invisible anchor slots (scheme §2).
 * Slots light up only in placement mode; occupants, visitors and packages are
 * all tappable. Everything visual derives from (game, now) — no local timers.
 */
import { useMemo, useState } from 'react';
import { OVERGROWN_PRICES, EXPANSION_SLOT_COST, EXPANSION_LIMIT } from '../config/balance';
import {
  CREATURE_BY_ID,
  OBJECT_BY_ID,
  PLANT_BY_ID,
  SLOT_DEFS,
  STAGE_EMOJI,
  TRADERS,
  VISITOR_ANCHORS,
  type SlotDef,
} from '../config/content';
import { occupantOf, nextOvergrownPrice } from '../engine/actions';
import {
  canShelve,
  growthWaterReady,
  isDormant,
  isThirsty,
  nextGrowthWaterAt,
  thirstFraction,
  waterCost,
  wateringUseful,
} from '../engine/plants';
import { isNight } from '../engine/tags';
import { GROWTH } from '../config/balance';
import type { GameState, PlantInstance } from '../engine/types';
import { useStore } from '../state/store';

interface Popover {
  slotId: string;
  x: number;
  y: number;
}

export function GardenScene() {
  const game = useStore((s) => s.game);
  const now = useStore((s) => s.now);
  const placement = useStore((s) => s.placement);
  const confirmPlacement = useStore((s) => s.confirmPlacement);
  const cancelPlacement = useStore((s) => s.cancelPlacement);
  const record_ = useStore((s) => s.record_);
  const openPackage_ = useStore((s) => s.openPackage_);
  const [popover, setPopover] = useState<Popover | null>(null);

  const night = isNight(now);
  const slotById = useMemo(() => Object.fromEntries(game.slots.map((s) => [s.id, s])), [game.slots]);

  const placementSpecies = placement
    ? placement.kind === 'seed'
      ? PLANT_BY_ID[placement.speciesId]
      : (PLANT_BY_ID[placement.speciesId] ?? OBJECT_BY_ID[placement.speciesId])
    : null;

  const eligible = (def: SlotDef): boolean => {
    if (!placementSpecies) return false;
    const inst = slotById[def.id];
    return (
      inst?.status === 'open' &&
      placementSpecies.slotTypes.includes(def.type) &&
      !occupantOf(game, def.id)
    );
  };

  const clickSlot = (def: SlotDef, e: React.MouseEvent) => {
    e.stopPropagation();
    if (placement) {
      if (eligible(def)) confirmPlacement(def.id);
      else cancelPlacement();
      return;
    }
    setPopover({ slotId: def.id, x: e.clientX, y: e.clientY });
  };

  return (
    <div className="absolute inset-0" onClick={() => setPopover(null)}>
      <svg
        viewBox="0 0 1600 1000"
        preserveAspectRatio="xMidYMid slice"
        className="h-full w-full"
        role="img"
        aria-label="Your garden"
      >
        <Backdrop night={night} />

        {/* slots + occupants */}
        {SLOT_DEFS.map((def) => {
          const inst = slotById[def.id];
          if (!inst) return null;
          if (inst.status === 'overgrown') return <Bramble key={def.id} def={def} onClick={(e) => clickSlot(def, e)} />;
          if (inst.status === 'expansion') return <Expansion key={def.id} def={def} onClick={(e) => clickSlot(def, e)} />;
          const occ = occupantOf(game, def.id);
          return (
            <g key={def.id} onClick={(e) => clickSlot(def, e)} className="cursor-pointer">
              {/* anchor shadow — visible hint that something can live here */}
              <ellipse cx={def.x} cy={def.y + 10} rx={30} ry={9} fill="rgba(60,50,30,0.10)" />
              {placement && eligible(def) && (
                <circle cx={def.x} cy={def.y} r={28} fill="rgba(127,176,105,0.45)" stroke="#5c8d4e" strokeWidth={3} strokeDasharray="6 5" style={{ animation: 'pulse-slot 1.2s ease-in-out infinite' }} />
              )}
              {placement && !eligible(def) && !occ && (
                <circle cx={def.x} cy={def.y} r={20} fill="rgba(80,80,80,0.10)" />
              )}
              {occ?.kind === 'plant' && <PlantSprite plant={occ.item} def={def} now={now} />}
              {occ?.kind === 'object' && (
                <text x={def.x} y={def.y + 12} fontSize={50} textAnchor="middle">
                  {OBJECT_BY_ID[occ.item.speciesId].emoji}
                </text>
              )}
            </g>
          );
        })}

        {/* visitors */}
        {game.visitors
          .filter((v) => v.arrivedAt <= now && v.departsAt > now)
          .map((v) => {
            const anchor = VISITOR_ANCHORS[v.anchor] ?? VISITOR_ANCHORS[0];
            const c = CREATURE_BY_ID[v.creatureId];
            return (
              <g
                key={v.id}
                className="cursor-pointer"
                onClick={(e) => {
                  e.stopPropagation();
                  record_(v.id);
                }}
              >
                <ellipse cx={anchor.x} cy={anchor.y + 14} rx={30} ry={9} fill="rgba(60,50,30,0.15)" />
                <g className="anim-bob">
                  <text x={anchor.x} y={anchor.y + 8} fontSize={58} textAnchor="middle" className={c.rarity === 'legendary' ? 'anim-glow' : undefined}>
                    {c.emoji}
                  </text>
                  {!v.recordedThisVisit && (
                    <text x={anchor.x + 30} y={anchor.y - 38} fontSize={24} textAnchor="middle" className="anim-twinkle">
                      ❕
                    </text>
                  )}
                </g>
              </g>
            );
          })}

        {/* packages waiting at the gate */}
        {game.packages.map((pkg, i) => (
          <g
            key={pkg.id}
            className="cursor-pointer"
            onClick={(e) => {
              e.stopPropagation();
              openPackage_(pkg.id);
            }}
          >
            <ellipse cx={1462 - i * 46} cy={866} rx={26} ry={8} fill="rgba(60,50,30,0.18)" />
            <text x={1462 - i * 46} y={860} fontSize={44} textAnchor="middle" className="anim-glow anim-drop">
              {TRADERS[pkg.tier].packageEmoji}
            </text>
          </g>
        ))}

        {night && <NightOverlay />}
      </svg>

      {placement && placementSpecies && (
        <div className="absolute top-16 left-1/2 z-20 -translate-x-1/2 rounded-full bg-white/95 px-5 py-2.5 shadow-lg ring-2 ring-leaf">
          <span className="text-sm font-bold">
            Placing {placementSpecies.emoji} {placementSpecies.name} — tap a glowing spot
          </span>
          <button
            className="ml-3 rounded-full bg-stone-200 px-3 py-0.5 text-xs font-bold hover:bg-stone-300"
            onClick={cancelPlacement}
          >
            Cancel (Esc)
          </button>
        </div>
      )}

      {popover && (
        <SlotPopover popover={popover} game={game} now={now} onClose={() => setPopover(null)} />
      )}
    </div>
  );
}

/* ── occupant sprites ─────────────────────────────────────────────── */

function PlantSprite({ plant, def, now }: { plant: PlantInstance; def: SlotDef; now: number }) {
  const species = PLANT_BY_ID[plant.speciesId];
  const dormant = isDormant(plant, now);
  const thirsty = isThirsty(plant, now);
  const emoji = plant.stage === 'mature' || plant.stage === 'growing' ? species.emoji : STAGE_EMOJI[plant.stage];
  const size = { seed: 30, sprout: 38, growing: 42, mature: 54 }[plant.stage];
  return (
    <g>
      <g className={dormant ? undefined : 'anim-sway'}>
        <text
          x={def.x}
          y={def.y + 12}
          fontSize={size}
          textAnchor="middle"
          className={dormant ? 'emoji-dormant' : undefined}
          opacity={plant.stage === 'growing' ? 0.92 : 1}
        >
          {emoji}
        </text>
      </g>
      {dormant && (
        <text x={def.x + 24} y={def.y - 26} fontSize={22} textAnchor="middle">
          💤
        </text>
      )}
      {!dormant && thirsty && (
        <text x={def.x + 24} y={def.y - 26} fontSize={20} textAnchor="middle" className="anim-twinkle">
          💧
        </text>
      )}
    </g>
  );
}

function Bramble({ def, onClick }: { def: SlotDef; onClick: (e: React.MouseEvent) => void }) {
  return (
    <g onClick={onClick} className="cursor-pointer">
      <ellipse cx={def.x} cy={def.y + 10} rx={34} ry={10} fill="rgba(40,45,25,0.18)" />
      <circle cx={def.x - 14} cy={def.y - 4} r={17} fill="#57683c" />
      <circle cx={def.x + 10} cy={def.y - 10} r={20} fill="#4c5c34" />
      <circle cx={def.x + 16} cy={def.y + 4} r={14} fill="#5e7042" />
      <path
        d={`M ${def.x - 26} ${def.y + 6} q 10 -26 30 -30 M ${def.x + 30} ${def.y + 2} q -6 -24 -26 -28`}
        stroke="#39452a"
        strokeWidth={3}
        fill="none"
        strokeLinecap="round"
      />
      <text x={def.x} y={def.y - 24} fontSize={18} textAnchor="middle">
        🥀
      </text>
    </g>
  );
}

function Expansion({ def, onClick }: { def: SlotDef; onClick: (e: React.MouseEvent) => void }) {
  return (
    <g onClick={onClick} className="cursor-pointer" opacity={0.65}>
      <circle cx={def.x} cy={def.y} r={24} fill="rgba(255,255,255,0.25)" stroke="#8a7c64" strokeWidth={2} strokeDasharray="5 6" />
      <text x={def.x} y={def.y + 7} fontSize={22} textAnchor="middle" fill="#6f6350">
        ＋
      </text>
    </g>
  );
}

/* ── the scene itself ─────────────────────────────────────────────── */

function Backdrop({ night }: { night: boolean }) {
  return (
    <g>
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={night ? '#1c2b4d' : '#bfe5f2'} />
          <stop offset="100%" stopColor={night ? '#2e4166' : '#eaf6da'} />
        </linearGradient>
        <linearGradient id="lawn" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#a9d38d" />
          <stop offset="100%" stopColor="#84bb72" />
        </linearGradient>
        <radialGradient id="pond" cx="0.4" cy="0.35" r="1">
          <stop offset="0%" stopColor="#bfe7f5" />
          <stop offset="100%" stopColor="#79b9d6" />
        </radialGradient>
      </defs>

      <rect width={1600} height={420} fill="url(#sky)" />
      {/* distant hedge */}
      <rect y={330} width={1600} height={80} rx={30} fill={night ? '#2c4030' : '#79a86a'} />
      {/* lawn */}
      <rect y={380} width={1600} height={620} fill="url(#lawn)" />

      {/* fence along the back */}
      <g fill={night ? '#7a6248' : '#d9b382'} stroke={night ? '#5d4a36' : '#b98f5f'} strokeWidth={3}>
        {Array.from({ length: 9 }, (_, i) => (
          <rect key={i} x={480 + i * 64} y={340} width={18} height={110} rx={6} />
        ))}
        <rect x={470} y={358} width={550} height={12} rx={6} />
        <rect x={470} y={408} width={550} height={12} rx={6} />
      </g>

      {/* big tree, left */}
      <path d="M 265 460 C 255 380 250 330 262 270 L 298 270 C 308 330 305 380 297 460 Z" fill="#8a6a4c" />
      <path d="M 262 300 C 220 290 190 300 175 320" stroke="#8a6a4c" strokeWidth={16} fill="none" strokeLinecap="round" />
      <g fill={night ? '#2f4a38' : '#5e9451'}>
        <circle cx={210} cy={225} r={85} />
        <circle cx={310} cy={185} r={95} />
        <circle cx={385} cy={250} r={70} />
        <circle cx={255} cy={280} r={72} />
      </g>
      <g fill={night ? '#3a5a44' : '#74ac62'}>
        <circle cx={265} cy={205} r={62} />
        <circle cx={345} cy={225} r={56} />
      </g>

      {/* house, right */}
      <rect x={1055} y={250} width={545} height={330} fill={night ? '#c9b591' : '#f4e4c0'} />
      <rect x={1055} y={228} width={545} height={40} fill={night ? '#8c5a4a' : '#c8735c'} rx={8} />
      {/* window with ledge */}
      <rect x={1195} y={310} width={120} height={92} rx={8} fill={night ? '#ffe9a8' : '#bfe0ea'} stroke="#8a6a4c" strokeWidth={6} />
      <line x1={1255} y1={312} x2={1255} y2={400} stroke="#8a6a4c" strokeWidth={5} />
      <rect x={1183} y={402} width={144} height={14} rx={6} fill="#8a6a4c" />
      {/* porch */}
      <rect x={1075} y={556} width={470} height={84} rx={12} fill={night ? '#9a7c5c' : '#c99d6f'} />
      <g stroke={night ? '#82684c' : '#b3854f'} strokeWidth={4}>
        {Array.from({ length: 7 }, (_, i) => (
          <line key={i} x1={1085 + i * 66} y1={560} x2={1085 + i * 66} y2={636} />
        ))}
      </g>

      {/* planter boxes */}
      <g fill={night ? '#7c5c40' : '#a97850'} stroke={night ? '#5f462f' : '#8a5f3c'} strokeWidth={3}>
        <rect x={1168} y={726} width={90} height={40} rx={6} />
        <rect x={1278} y={746} width={90} height={40} rx={6} />
      </g>

      {/* pond */}
      <ellipse cx={330} cy={830} rx={270} ry={135} fill="url(#pond)" />
      <ellipse cx={330} cy={830} rx={270} ry={135} fill="none" stroke={night ? '#57767e' : '#a8cfb8'} strokeWidth={10} opacity={0.8} />
      <ellipse cx={270} cy={795} rx={80} ry={26} fill="rgba(255,255,255,0.35)" />
      {/* rim stones */}
      <g fill={night ? '#6d6d68' : '#b9b9ad'}>
        <ellipse cx={545} cy={760} rx={26} ry={12} />
        <ellipse cx={590} cy={800} rx={20} ry={10} />
        <ellipse cx={130} cy={740} rx={22} ry={10} />
      </g>

      {/* path to the gate */}
      <path d="M 1180 640 C 1080 760 1080 860 1250 940 C 1330 975 1420 985 1520 980 L 1520 1000 L 1000 1000 C 980 880 1020 760 1180 640 Z" fill={night ? '#a08f72' : '#d9c69a'} opacity={0.9} />
      <g fill={night ? '#8d8d85' : '#c9c9bd'}>
        <ellipse cx={920} cy={882} rx={34} ry={13} />
        <ellipse cx={1030} cy={930} rx={30} ry={12} />
      </g>

      {/* gate, bottom right */}
      <g>
        <rect x={1408} y={760} width={16} height={110} rx={6} fill="#8a6a4c" />
        <rect x={1530} y={760} width={16} height={110} rx={6} fill="#8a6a4c" />
        <path d="M 1404 772 C 1450 730 1505 730 1550 772" stroke="#8a6a4c" strokeWidth={12} fill="none" strokeLinecap="round" />
        <text x={1477} y={758} fontSize={22} textAnchor="middle">🏮</text>
      </g>
    </g>
  );
}

function NightOverlay() {
  return (
    <g pointerEvents="none">
      <rect width={1600} height={1000} fill="#0b1d3a" opacity={0.32} />
      <text x={1490} y={110} fontSize={54}>🌙</text>
      {[
        [140, 80],
        [420, 130],
        [700, 70],
        [980, 120],
        [1240, 60],
      ].map(([x, y], i) => (
        <text key={i} x={x} y={y} fontSize={16} className="anim-twinkle" style={{ animationDelay: `${i * 0.5}s` }}>
          ✦
        </text>
      ))}
    </g>
  );
}

/* ── the tap popover ──────────────────────────────────────────────── */

function SlotPopover({
  popover,
  game,
  now,
  onClose,
}: {
  popover: Popover;
  game: GameState;
  now: number;
  onClose: () => void;
}) {
  const water = useStore((s) => s.water);
  const shelve = useStore((s) => s.shelve);
  const clearOvergrown_ = useStore((s) => s.clearOvergrown_);
  const buyExpansion_ = useStore((s) => s.buyExpansion_);

  const def = SLOT_DEFS.find((d) => d.id === popover.slotId)!;
  const inst = game.slots.find((s) => s.id === popover.slotId)!;
  const occ = occupantOf(game, popover.slotId);

  const left = Math.min(Math.max(8, popover.x - 140), window.innerWidth - 296);
  const top = Math.min(popover.y + 14, window.innerHeight - 240);

  let body: React.ReactNode;
  if (inst.status === 'overgrown') {
    const price = nextOvergrownPrice(game);
    const cleared8 = OVERGROWN_PRICES.length;
    body = (
      <>
        <div className="text-sm font-bold">Overgrown {def.label.toLowerCase()}</div>
        <p className="mt-1 text-xs opacity-75">
          Bramble has claimed this {def.type.replace('_', ' ')} spot. Prices rise with each of the {cleared8} you clear.
        </p>
        <button
          className="mt-2 w-full rounded-xl bg-leaf px-3 py-2 text-sm font-bold text-white shadow hover:brightness-105 disabled:opacity-40"
          disabled={game.coins < price}
          onClick={() => {
            clearOvergrown_(popover.slotId);
            onClose();
          }}
        >
          ✂️ Clear for 🪙{price}
        </button>
      </>
    );
  } else if (inst.status === 'expansion') {
    const limit = EXPANSION_LIMIT[def.type] ?? 0;
    const bought = game.expansionsBought[def.type] ?? 0;
    body = (
      <>
        <div className="text-sm font-bold">{def.label}</div>
        <p className="mt-1 text-xs opacity-75">
          Designated expansion ground ({def.type.replace('_', ' ')}). {bought}/{limit} claimed.
        </p>
        <button
          className="mt-2 w-full rounded-xl bg-leaf px-3 py-2 text-sm font-bold text-white shadow hover:brightness-105 disabled:opacity-40"
          disabled={game.coins < EXPANSION_SLOT_COST || bought >= limit}
          onClick={() => {
            buyExpansion_(popover.slotId);
            onClose();
          }}
        >
          🏞️ Claim for 🪙{EXPANSION_SLOT_COST}
        </button>
      </>
    );
  } else if (!occ) {
    body = (
      <>
        <div className="text-sm font-bold">{def.label}</div>
        <p className="mt-1 text-xs opacity-75">
          An open {def.type.replace('_', ' ')} spot. Choose a seed or shelved item in the 🎒 Inventory to
          plant something here.
        </p>
      </>
    );
  } else if (occ.kind === 'object') {
    const species = OBJECT_BY_ID[occ.item.speciesId];
    body = (
      <>
        <div className="text-sm font-bold">
          {species.emoji} {species.name}
        </div>
        <p className="mt-1 text-xs opacity-75">{species.blurb}</p>
        <TagChips tags={{ ...species.tags, ...(species.tagsAtNight ?? {}) }} />
        <button
          className="mt-2 w-full rounded-xl bg-stone-200 px-3 py-2 text-sm font-bold hover:bg-stone-300"
          onClick={() => {
            shelve(occ.item.id);
            onClose();
          }}
        >
          🎒 Shelve
        </button>
      </>
    );
  } else {
    const plant = occ.item;
    const species = PLANT_BY_ID[plant.speciesId];
    const dormant = isDormant(plant, now);
    const cost = waterCost(plant);
    const useful = wateringUseful(plant, now);
    const growReady = growthWaterReady(plant, now);
    const gapH = Math.max(0, Math.ceil((nextGrowthWaterAt(plant) - now) / 3600000));
    const shelvable = canShelve(plant, now);
    const { wateringsPerStage } = GROWTH[species.rarity];
    body = (
      <>
        <div className="flex items-center justify-between">
          <div className="text-sm font-bold">
            {species.emoji} {species.name}
          </div>
          <span className="rounded-full bg-stone-100 px-2 py-0.5 text-[10px] font-bold tracking-wide uppercase">
            {plant.stage}
          </span>
        </div>
        {dormant ? (
          <p className="mt-1 text-xs font-semibold text-slate-500">
            💤 Dormant — closed up and contributing no tags. One watering restores it fully. Nothing is
            ever lost.
          </p>
        ) : (
          <ThirstBar fraction={thirstFraction(plant, now)} />
        )}
        {plant.stage !== 'mature' && (
          <p className="mt-1 text-xs opacity-75">
            Growth: {plant.wateringsThisStage}/{wateringsPerStage} waterings this stage
            {growReady ? ' — ready for a growth watering!' : gapH > 0 ? ` — next counts in ~${gapH}h` : ''}
          </p>
        )}
        <TagChips tags={species.tags} />
        <div className="mt-2 flex gap-2">
          <button
            className="flex-1 rounded-xl bg-pond px-3 py-2 text-sm font-bold text-white shadow hover:brightness-105 disabled:opacity-40"
            disabled={!useful || game.coins < cost}
            onClick={() => water(plant.id)}
          >
            💧 Water · 🪙{cost}
          </button>
          <button
            className="flex-1 rounded-xl bg-stone-200 px-3 py-2 text-sm font-bold hover:bg-stone-300 disabled:opacity-40"
            disabled={!shelvable.ok}
            title={shelvable.ok ? undefined : shelvable.reason}
            onClick={() => {
              shelve(plant.id);
              onClose();
            }}
          >
            🎒 Shelve
          </button>
        </div>
        {!shelvable.ok && <p className="mt-1 text-[11px] opacity-60">Can't shelve: {shelvable.reason}</p>}
      </>
    );
  }

  return (
    <div
      className="fixed z-30 w-72 rounded-2xl bg-white/97 p-3 shadow-xl ring-1 ring-stone-200"
      style={{ left, top }}
      onClick={(e) => e.stopPropagation()}
    >
      {body}
    </div>
  );
}

function ThirstBar({ fraction }: { fraction: number }) {
  const pct = Math.round((1 - fraction) * 100);
  return (
    <div className="mt-1.5">
      <div className="flex justify-between text-[10px] font-bold tracking-wide uppercase opacity-60">
        <span>Hydration</span>
        <span>{pct}%</span>
      </div>
      <div className="mt-0.5 h-2 w-full rounded-full bg-stone-200">
        <div
          className="h-2 rounded-full"
          style={{ width: `${pct}%`, background: pct > 25 ? '#8ecae6' : '#f4a261' }}
        />
      </div>
    </div>
  );
}

export function TagChips({ tags }: { tags: Record<string, number | undefined> }) {
  const entries = Object.entries(tags).filter(([, v]) => (v ?? 0) !== 0);
  if (entries.length === 0) return null;
  return (
    <div className="mt-1.5 flex flex-wrap gap-1">
      {entries.map(([tag, v]) => (
        <span key={tag} className="rounded-full bg-leaf/15 px-2 py-0.5 text-[11px] font-bold text-leaf">
          {tag} +{v}
        </span>
      ))}
    </div>
  );
}
