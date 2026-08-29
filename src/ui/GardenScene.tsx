/**
 * GardenScene — the hand-drawn PORTRAIT scene (phone format) with invisible
 * anchor slots (scheme §2). Slots light up only in placement mode; occupants,
 * visitors and packages are all tappable. Everything visual derives from
 * (game, now) — no local timers. All art is cartoony vectors from art.tsx.
 */
import { useMemo, useRef, useState } from 'react';
import { OVERGROWN_PRICES, EXPANSION_SLOT_COST, EXPANSION_LIMIT, GROWTH } from '../config/balance';
import {
  CREATURE_BY_ID,
  GATE,
  OBJECT_BY_ID,
  PLANT_BY_ID,
  SLOT_DEFS,
  STAGE_ART,
  TAG_ICON,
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
import type { GameState, PlantInstance } from '../engine/types';
import { useStore } from '../state/store';
import { SceneSprite, Sprite } from './art';

interface Popover {
  slotId: string;
  x: number; // container-relative px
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
  const wrapRef = useRef<HTMLDivElement>(null);

  const night = isNight(now);
  const slotById = useMemo(() => Object.fromEntries(game.slots.map((s) => [s.id, s])), [game.slots]);

  const placementSpecies = placement
    ? (PLANT_BY_ID[placement.speciesId] ?? OBJECT_BY_ID[placement.speciesId])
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
    const rect = wrapRef.current?.getBoundingClientRect();
    setPopover({
      slotId: def.id,
      x: e.clientX - (rect?.left ?? 0),
      y: e.clientY - (rect?.top ?? 0),
    });
  };

  return (
    <div ref={wrapRef} className="absolute inset-0" onClick={() => setPopover(null)}>
      <svg
        viewBox="0 0 1000 1600"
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
              <ellipse cx={def.x} cy={def.y + 10} rx={38} ry={11} fill="rgba(60,50,30,0.10)" />
              {placement && eligible(def) && (
                <circle cx={def.x} cy={def.y - 14} r={34} fill="rgba(111,163,92,0.45)" stroke="#4c7a44" strokeWidth={4} strokeDasharray="8 7" style={{ animation: 'pulse-slot 1.2s ease-in-out infinite' }} />
              )}
              {placement && !eligible(def) && !occ && (
                <circle cx={def.x} cy={def.y - 10} r={22} fill="rgba(80,80,80,0.10)" />
              )}
              {occ?.kind === 'plant' && <PlantSprite plant={occ.item} def={def} now={now} />}
              {occ?.kind === 'object' && <SceneSprite id={occ.item.speciesId} x={def.x} y={def.y + 14} size={100} />}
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
                <ellipse cx={anchor.x} cy={anchor.y + 12} rx={40} ry={12} fill="rgba(60,50,30,0.15)" />
                <g className="anim-bob">
                  <SceneSprite id={c.id} x={anchor.x} y={anchor.y + 10} size={110} className={c.rarity === 'legendary' ? 'anim-glow' : undefined} />
                  {!v.recordedThisVisit && (
                    <g className="anim-twinkle">
                      <circle cx={anchor.x + 48} cy={anchor.y - 96} r={16} fill="#f2b95a" stroke="#463527" strokeWidth={3} />
                      <path d={`M${anchor.x + 48} ${anchor.y - 104}v9`} stroke="#463527" strokeWidth={4} strokeLinecap="round" />
                      <circle cx={anchor.x + 48} cy={anchor.y - 89} r={2} fill="#463527" />
                    </g>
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
            <ellipse cx={GATE.x - 40 - i * 78} cy={GATE.y - 26} rx={34} ry={10} fill="rgba(60,50,30,0.18)" />
            <g className="anim-glow anim-drop">
              <SceneSprite id={TRADERS[pkg.tier].packageArt} x={GATE.x - 40 - i * 78} y={GATE.y - 20} size={80} />
            </g>
          </g>
        ))}

        {night && <NightOverlay />}
      </svg>

      {placement && placementSpecies && (
        <div className="ring-leaf absolute top-16 left-1/2 z-20 w-[90%] max-w-sm -translate-x-1/2 rounded-2xl bg-white/95 px-4 py-2.5 shadow-lg ring-2">
          <div className="flex items-center gap-2">
            <Sprite id={placementSpecies.id} size={30} />
            <span className="flex-1 text-sm font-bold">Placing {placementSpecies.name} — tap a glowing spot</span>
            <button
              className="rounded-full bg-stone-200 px-3 py-1 text-xs font-bold hover:bg-stone-300"
              onClick={cancelPlacement}
            >
              Cancel
            </button>
          </div>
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
  const dormant = isDormant(plant, now);
  const thirsty = isThirsty(plant, now);
  const artId = plant.stage === 'mature' || plant.stage === 'growing' ? plant.speciesId : STAGE_ART[plant.stage];
  const size = { seed: 52, sprout: 64, growing: 78, mature: 102 }[plant.stage];
  return (
    <g>
      <g className={dormant ? undefined : 'anim-sway'}>
        <SceneSprite id={artId} x={def.x} y={def.y + 14} size={size} className={dormant ? 'emoji-dormant' : undefined} opacity={plant.stage === 'growing' ? 0.95 : 1} />
      </g>
      {dormant && (
        <g opacity={0.85}>
          <text x={def.x + 34} y={def.y - size + 6} fontSize={30} fontWeight={800} fill="#5a6f85" transform={`rotate(12 ${def.x + 34} ${def.y - size + 6})`}>
            z
          </text>
          <text x={def.x + 52} y={def.y - size - 12} fontSize={22} fontWeight={800} fill="#5a6f85" transform={`rotate(12 ${def.x + 52} ${def.y - size - 12})`}>
            z
          </text>
        </g>
      )}
      {!dormant && thirsty && (
        <g className="anim-twinkle">
          <SceneSprite id="tag_wet" x={def.x + 38} y={def.y - size + 16} size={34} />
        </g>
      )}
    </g>
  );
}

function Bramble({ def, onClick }: { def: SlotDef; onClick: (e: React.MouseEvent) => void }) {
  return (
    <g onClick={onClick} className="cursor-pointer">
      <ellipse cx={def.x} cy={def.y + 8} rx={42} ry={12} fill="rgba(40,45,25,0.18)" />
      <circle cx={def.x - 18} cy={def.y - 6} r={21} fill="#57683c" stroke="#39452a" strokeWidth={3} />
      <circle cx={def.x + 12} cy={def.y - 14} r={25} fill="#4c5c34" stroke="#39452a" strokeWidth={3} />
      <circle cx={def.x + 20} cy={def.y + 2} r={17} fill="#5e7042" stroke="#39452a" strokeWidth={3} />
      <path
        d={`M${def.x - 34} ${def.y + 4} q 14 -32 38 -36 M${def.x + 38} ${def.y} q -8 -30 -32 -34`}
        stroke="#39452a"
        strokeWidth={4}
        fill="none"
        strokeLinecap="round"
      />
      {[
        [-30, -8],
        [4, -34],
        [30, -12],
      ].map(([dx, dy], i) => (
        <path key={i} d={`M${def.x + dx} ${def.y + dy}l6-8M${def.x + dx} ${def.y + dy}l-2-10`} stroke="#2e3a22" strokeWidth={3} strokeLinecap="round" />
      ))}
      <path d={`M${def.x - 4} ${def.y - 40}c-4-8-2-14 4-16 5 4 5 11-4 16Z`} fill="#b06a5c" stroke="#39452a" strokeWidth={2.4} />
    </g>
  );
}

function Expansion({ def, onClick }: { def: SlotDef; onClick: (e: React.MouseEvent) => void }) {
  return (
    <g onClick={onClick} className="cursor-pointer" opacity={0.7}>
      <circle cx={def.x} cy={def.y} r={30} fill="rgba(255,255,255,0.28)" stroke="#7c6e56" strokeWidth={3} strokeDasharray="7 8" />
      <path d={`M${def.x - 10} ${def.y}h20M${def.x} ${def.y - 10}v20`} stroke="#6f6350" strokeWidth={5} strokeLinecap="round" />
    </g>
  );
}

/* ── the portrait scene ───────────────────────────────────────────── */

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
          <stop offset="100%" stopColor="#7cb56c" />
        </linearGradient>
        <radialGradient id="pond" cx="0.4" cy="0.35" r="1">
          <stop offset="0%" stopColor="#bfe7f5" />
          <stop offset="100%" stopColor="#6fb0cc" />
        </radialGradient>
      </defs>

      <rect width={1000} height={380} fill="url(#sky)" />
      {/* distant hedge */}
      <rect y={300} width={1000} height={80} rx={34} fill={night ? '#2c4030' : '#79a86a'} />
      {/* lawn */}
      <rect y={350} width={1000} height={1250} fill="url(#lawn)" />
      {/* soft lawn freckles */}
      {[
        [140, 620],
        [520, 700],
        [820, 800],
        [240, 880],
        [700, 960],
        [460, 1060],
        [880, 1180],
      ].map(([x, y], i) => (
        <ellipse key={i} cx={x} cy={y} rx={26} ry={8} fill="rgba(255,255,255,0.10)" />
      ))}

      {/* fence along the back, left side */}
      <g fill={night ? '#7a6248' : '#d9b382'} stroke={night ? '#5d4a36' : '#b98f5f'} strokeWidth={3}>
        {Array.from({ length: 7 }, (_, i) => (
          <rect key={i} x={40 + i * 68} y={318} width={20} height={118} rx={7} />
        ))}
        <rect x={30} y={338} width={490} height={13} rx={6} />
        <rect x={30} y={392} width={490} height={13} rx={6} />
      </g>

      {/* big tree, top-left */}
      <path d="M128 470 C 118 380 114 320 126 250 L 170 250 C 182 320 178 380 168 470 Z" fill="#8a6a4c" stroke="#5f4430" strokeWidth={4} />
      <path d="M130 300 C 90 288 62 296 46 318" stroke="#8a6a4c" strokeWidth={18} fill="none" strokeLinecap="round" />
      <g fill={night ? '#2f4a38' : '#5e9457'} stroke={night ? '#22382a' : '#436e3e'} strokeWidth={4}>
        <circle cx={92} cy={168} r={88} />
        <circle cx={210} cy={130} r={96} />
        <circle cx={300} cy={196} r={72} />
        <circle cx={160} cy={228} r={76} />
      </g>
      <g fill={night ? '#3a5a44' : '#74ac62'}>
        <circle cx={160} cy={140} r={60} />
        <circle cx={250} cy={168} r={54} />
      </g>

      {/* house, top-right */}
      <rect x={560} y={190} width={440} height={330} fill={night ? '#c9b591' : '#f4e4c0'} stroke={night ? '#8f7d5c' : '#d8c398'} strokeWidth={4} />
      <path d="M540 196h470v-40c-160-28-330-28-470 0Z" fill={night ? '#8c5a4a' : '#c8735c'} stroke="#8f4a3a" strokeWidth={4} />
      {/* window with ledge (elev_2) */}
      <rect x={775} y={252} width={130} height={96} rx={10} fill={night ? '#ffe9a8' : '#bfe0ea'} stroke="#8a6a4c" strokeWidth={7} />
      <line x1={840} y1={255} x2={840} y2={345} stroke="#8a6a4c" strokeWidth={5} />
      <rect x={762} y={348} width={156} height={16} rx={7} fill="#8a6a4c" />
      {/* wall hook (vert_2) */}
      <path d="M645 306c-8 4-10 14-4 20" stroke="#6d5a48" strokeWidth={6} fill="none" strokeLinecap="round" />
      {/* porch */}
      <rect x={575} y={430} width={425} height={100} rx={14} fill={night ? '#9a7c5c' : '#c99d6f'} stroke={night ? '#7c6248' : '#a97d4f'} strokeWidth={4} />
      <g stroke={night ? '#82684c' : '#b3854f'} strokeWidth={4}>
        {Array.from({ length: 6 }, (_, i) => (
          <line key={i} x1={595 + i * 74} y1={436} x2={595 + i * 74} y2={524} />
        ))}
      </g>

      {/* planter boxes */}
      <g fill={night ? '#7c5c40' : '#a97850'} stroke={night ? '#5f462f' : '#7c5433'} strokeWidth={4}>
        <rect x={646} y={610} width={110} height={48} rx={8} />
        <rect x={826} y={630} width={110} height={48} rx={8} />
      </g>

      {/* path from porch to the gate */}
      <path
        d="M700 530 C 640 700 660 900 740 1050 C 810 1180 850 1300 830 1470 L 980 1500 C 1000 1280 950 1100 860 960 C 790 850 770 690 810 540 Z"
        fill={night ? '#a08f72' : '#d9c69a'}
        opacity={0.92}
      />
      <g fill={night ? '#8d8d85' : '#c9c9bd'} stroke={night ? '#6d6d66' : '#a8a89b'} strokeWidth={3}>
        <ellipse cx={585} cy={1235} rx={44} ry={16} />
        <ellipse cx={718} cy={1020} rx={34} ry={13} />
        <ellipse cx={790} cy={1330} rx={32} ry={12} />
      </g>

      {/* pond, bottom-left */}
      <ellipse cx={250} cy={1240} rx={250} ry={175} fill="url(#pond)" />
      <ellipse cx={250} cy={1240} rx={250} ry={175} fill="none" stroke={night ? '#57767e' : '#a8cfb8'} strokeWidth={12} opacity={0.85} />
      <ellipse cx={195} cy={1185} rx={85} ry={30} fill="rgba(255,255,255,0.35)" />
      <path d="M330 1300c20 6 44 6 62-2M120 1150c14-8 32-10 48-6" stroke="rgba(255,255,255,0.5)" strokeWidth={5} fill="none" strokeLinecap="round" />
      <g fill={night ? '#6d6d68' : '#b9b9ad'} stroke={night ? '#54544e' : '#8f8f82'} strokeWidth={3}>
        <ellipse cx={488} cy={1210} rx={28} ry={12} />
        <ellipse cx={452} cy={1332} rx={22} ry={10} />
        <ellipse cx={60} cy={1108} rx={24} ry={10} />
      </g>

      {/* gate, bottom-right */}
      <g>
        <rect x={716} y={1395} width={18} height={120} rx={7} fill="#8a6a4c" stroke="#5f4430" strokeWidth={3} />
        <rect x={886} y={1395} width={18} height={120} rx={7} fill="#8a6a4c" stroke="#5f4430" strokeWidth={3} />
        <path d="M712 1408 C 770 1358 850 1358 908 1408" stroke="#8a6a4c" strokeWidth={14} fill="none" strokeLinecap="round" />
        {/* little gate lantern */}
        <g transform="translate(796 1352)">
          <path d="M14 0v8" stroke="#463527" strokeWidth={3} />
          <rect x={4} y={8} width={20} height={26} rx={8} fill="#e08c2f" stroke="#463527" strokeWidth={3} />
          <circle cx={14} cy={21} r={5} fill="#ffd45e" />
        </g>
      </g>
    </g>
  );
}

function NightOverlay() {
  return (
    <g pointerEvents="none">
      <rect width={1000} height={1600} fill="#0b1d3a" opacity={0.32} />
      <g transform="translate(432 74)">
        <path d="M28 6a22 22 0 1 0 16 34A19 19 0 0 1 28 6Z" fill="#ffe9a3" stroke="#463527" strokeWidth={3} />
      </g>
      {[
        [90, 60],
        [280, 110],
        [470, 50],
        [640, 120],
        [770, 40],
      ].map(([x, y], i) => (
        <path
          key={i}
          d={`M${x} ${y}l3 8 8 3-8 3-3 8-3-8-8-3 8-3Z`}
          fill="#fbf7ea"
          className="anim-twinkle"
          style={{ animationDelay: `${i * 0.5}s` }}
        />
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

  const left = Math.min(Math.max(8, popover.x - 140), 430 - 296);
  const top = Math.max(8, Math.min(popover.y + 14, (window.innerHeight || 800) - 280));

  let body: React.ReactNode;
  if (inst.status === 'overgrown') {
    const price = nextOvergrownPrice(game);
    const total = OVERGROWN_PRICES.length;
    body = (
      <>
        <div className="text-sm font-bold">Overgrown {def.label.toLowerCase()}</div>
        <p className="mt-1 text-xs opacity-75">
          Bramble has claimed this {def.type.replace('_', ' ')} spot. Prices rise with each of the {total} you clear.
        </p>
        <button
          className="bg-leaf mt-2 flex w-full items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-sm font-bold text-white shadow hover:brightness-105 disabled:opacity-40"
          disabled={game.coins < price}
          onClick={() => {
            clearOvergrown_(popover.slotId);
            onClose();
          }}
        >
          <Sprite id="icon_scissors" size={18} /> Clear for <Coin n={price} light />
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
          className="bg-leaf mt-2 flex w-full items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-sm font-bold text-white shadow hover:brightness-105 disabled:opacity-40"
          disabled={game.coins < EXPANSION_SLOT_COST || bought >= limit}
          onClick={() => {
            buyExpansion_(popover.slotId);
            onClose();
          }}
        >
          Claim for <Coin n={EXPANSION_SLOT_COST} light />
        </button>
      </>
    );
  } else if (!occ) {
    body = (
      <>
        <div className="text-sm font-bold">{def.label}</div>
        <p className="mt-1 text-xs opacity-75">
          An open {def.type.replace('_', ' ')} spot. Choose a seed or shelved item in the Inventory to
          place something here.
        </p>
      </>
    );
  } else if (occ.kind === 'object') {
    const species = OBJECT_BY_ID[occ.item.speciesId];
    body = (
      <>
        <div className="flex items-center gap-2 text-sm font-bold">
          <Sprite id={species.id} size={28} /> {species.name}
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
          Shelve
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
          <div className="flex items-center gap-2 text-sm font-bold">
            <Sprite id={species.id} size={28} /> {species.name}
          </div>
          <span className="rounded-full bg-stone-100 px-2 py-0.5 text-[10px] font-bold tracking-wide uppercase">
            {plant.stage}
          </span>
        </div>
        {dormant ? (
          <p className="mt-1 text-xs font-semibold text-slate-500">
            Dormant — closed up and contributing no tags. One watering restores it fully. Nothing is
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
            className="bg-pond flex flex-1 items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-sm font-bold text-white shadow hover:brightness-105 disabled:opacity-40"
            disabled={!useful || game.coins < cost}
            onClick={() => water(plant.id)}
          >
            <Sprite id="tag_wet" size={16} /> Water · <Coin n={cost} light />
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
            Shelve
          </button>
        </div>
        {!shelvable.ok && <p className="mt-1 text-[11px] opacity-60">Can't shelve: {shelvable.reason}</p>}
      </>
    );
  }

  return (
    <div
      className="absolute z-30 w-72 rounded-2xl bg-white/97 p-3 shadow-xl ring-1 ring-stone-200"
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
          style={{ width: `${pct}%`, background: pct > 25 ? '#7fbfd6' : '#f4a261' }}
        />
      </div>
    </div>
  );
}

/** Inline coin amount with the coin sprite — replaces the old 🪙 glyph. */
export function Coin({ n, light }: { n: number; light?: boolean }) {
  return (
    <span className={`inline-flex items-center gap-0.5 font-bold ${light ? '' : 'text-ink'}`}>
      <Sprite id="icon_coin" size={15} />
      {n}
    </span>
  );
}

export function TagChips({ tags }: { tags: Record<string, number | undefined> }) {
  const entries = Object.entries(tags).filter(([, v]) => (v ?? 0) !== 0);
  if (entries.length === 0) return null;
  return (
    <div className="mt-1.5 flex flex-wrap gap-1">
      {entries.map(([tag, v]) => (
        <span key={tag} className="bg-leaf/15 text-leaf-deep inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold">
          <Sprite id={TAG_ICON[tag as keyof typeof TAG_ICON] ?? 'icon_leaf'} size={13} />
          {tag} +{v}
        </span>
      ))}
    </div>
  );
}
