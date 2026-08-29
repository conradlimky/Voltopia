/**
 * QuestPanel — the government poster, made playable (scheme §10), plus the
 * measurement instrument: personal baselines and the evidence-tier ladder
 * (ECONOMY.md §5). Evidence scales rewards, never gates them.
 */
import { useState } from 'react';
import {
  DAILY_QUEST_COINS,
  BENCHMARK_QUEST_COINS,
  EVIDENCE_MULTIPLIER,
  NATIONAL_REFERENCE,
  PACKAGE_CAPS,
  type EvidenceTier,
} from '../config/balance';
import { BENCHMARK_QUESTS, DAILY_QUESTS } from '../config/content';
import { dayOf, periodOf } from '../engine/clock';
import { isDoneThisPeriod } from '../engine/quests';
import { CameraCapture } from '../capture/CameraCapture';
import { useStore } from '../state/store';
import { Sprite } from './art';
import { Coin } from './GardenScene';
import { Card, SectionTitle } from './Panels';

type CaptureTask =
  | { kind: 'daily'; questId: keyof typeof DAILY_QUEST_COINS; tier: EvidenceTier }
  | { kind: 'label'; questId: 'appliance_4_ticks' | 'fitting_2_ticks' };

export function QuestPanel() {
  const game = useStore((s) => s.game);
  const now = useStore((s) => s.now);
  const completeDaily_ = useStore((s) => s.completeDaily_);
  const submitLabel_ = useStore((s) => s.submitLabel_);
  const [capture, setCapture] = useState<CaptureTask | null>(null);

  const today = dayOf(now);

  return (
    <>
      <div className="bg-leaf/10 ring-leaf/30 rounded-2xl p-3 text-[11px] leading-4 font-semibold ring-1">
        These are Singapore's own guidelines, made playable. Stronger evidence pays more — it never
        gates the reward: declared ×1.0 · photo ×1.25 · paired ×1.6.
      </div>

      <SectionTitle>Daily — {today}</SectionTitle>
      <div className="flex flex-col gap-2">
        {DAILY_QUESTS.map((q) => {
          const done = game.quests.dailies[q.id]?.day === today;
          const completion = game.quests.dailies[q.id];
          const base = DAILY_QUEST_COINS[q.id];
          return (
            <Card key={q.id}>
              <div className="flex items-center gap-2.5">
                <Sprite id={q.icon} size={34} />
                <div className="flex-1">
                  <div className="text-sm font-bold">{q.name}</div>
                  <div className="text-[10px] opacity-55">{q.guideline}</div>
                </div>
                {done && <Sprite id="icon_check" size={26} />}
              </div>
              {done ? (
                <p className="text-leaf-deep mt-1.5 text-xs font-semibold">
                  Done today — +{completion!.coins} coins
                  {completion!.tier > 1 ? ` (evidence ×${EVIDENCE_MULTIPLIER[completion!.tier]})` : ''}
                </p>
              ) : q.auto ? (
                <p className="mt-1.5 text-xs opacity-60">Completes itself when you show up. That's the point.</p>
              ) : (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  <TierBtn onClick={() => completeDaily_(q.id, 1)}>
                    Declared · <Coin n={base} />
                  </TierBtn>
                  {q.tiers.includes(2) && (
                    <TierBtn onClick={() => setCapture({ kind: 'daily', questId: q.id, tier: 2 })}>
                      <Sprite id="icon_camera" size={15} /> Photo · <Coin n={Math.round(base * EVIDENCE_MULTIPLIER[2])} />
                    </TierBtn>
                  )}
                  {q.tiers.includes(3) && (
                    <TierBtn primary onClick={() => setCapture({ kind: 'daily', questId: q.id, tier: 3 })}>
                      <Sprite id="icon_camera" size={15} />
                      <Sprite id="icon_camera" size={15} /> Paired · <Coin n={Math.round(base * EVIDENCE_MULTIPLIER[3])} light />
                    </TierBtn>
                  )}
                </div>
              )}
            </Card>
          );
        })}
      </div>
      <p className="mt-2 text-[11px] font-semibold opacity-60">
        Trader packages from dailies today: {game.quests.packagesDay === today ? game.quests.packagesFromDailies : 0}/
        {PACKAGE_CAPS.maxPerDayFromDailyQuests}
      </p>

      <SectionTitle>Benchmarks — once per billing period</SectionTitle>
      <BaselineCard />
      <div className="mt-2 flex flex-col gap-2">
        <WaterBillCard />
        <ElectricityBillCard />
        {BENCHMARK_QUESTS.filter((q) => q.kind === 'label_photo').map((q) => {
          const done = isDoneThisPeriod(game, q.id, now);
          return (
            <Card key={q.id}>
              <div className="flex items-center gap-2.5">
                <Sprite id={q.icon} size={34} />
                <div className="flex-1">
                  <div className="text-sm font-bold">{q.name}</div>
                  <div className="text-[10px] opacity-55">{q.benchmark}</div>
                </div>
                {done && <Sprite id="icon_check" size={26} />}
              </div>
              {done ? (
                <p className="text-leaf-deep mt-1.5 text-xs font-semibold">Done this period.</p>
              ) : (
                <div className="mt-2">
                  <TierBtn
                    primary
                    onClick={() => setCapture({ kind: 'label', questId: q.id as 'appliance_4_ticks' | 'fitting_2_ticks' })}
                  >
                    <Sprite id="icon_camera" size={15} /> Photograph the label · <Coin n={BENCHMARK_QUEST_COINS[q.id]} light /> + package
                  </TierBtn>
                </div>
              )}
            </Card>
          );
        })}
      </div>

      {capture && (
        <CameraCapture
          mode={capture.kind === 'daily' && capture.tier === 3 ? 'paired' : 'single'}
          title={capture.kind === 'label' ? 'Efficiency label' : DAILY_QUESTS.find((q) => q.id === capture.questId)!.name}
          onDone={(result) => {
            setCapture(null);
            if (!result) return;
            if (capture.kind === 'daily') completeDaily_(capture.questId, capture.tier, result.hash);
            else submitLabel_(capture.questId, result.hash);
          }}
        />
      )}
    </>
  );
}

function TierBtn({
  children,
  onClick,
  primary,
}: {
  children: React.ReactNode;
  onClick: () => void;
  primary?: boolean;
}) {
  return (
    <button
      className={`flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-bold shadow-sm ${
        primary ? 'bg-leaf text-white hover:brightness-105' : 'bg-stone-100 ring-1 ring-stone-200 hover:bg-stone-200'
      }`}
      onClick={onClick}
    >
      {children}
    </button>
  );
}

/* ── the measurement instrument ───────────────────────────────────── */

function BaselineCard() {
  const game = useStore((s) => s.game);
  const b = game.baseline;
  const waterSubs = game.quests.benchmarks.water_under_130L?.submissions ?? [];
  const elecSubs = game.quests.benchmarks.electricity_under_average?.submissions ?? [];

  return (
    <Card className="bg-sky-50/70">
      <div className="flex items-center gap-1.5 text-sm font-bold">
        <Sprite id="icon_label" size={20} /> Your baseline
      </div>
      {!b ? (
        <p className="mt-1 text-xs opacity-70">
          Your first submitted bill of each type becomes your personal baseline. Every later bill plots
          against your own day-one figure — not a national average.
        </p>
      ) : (
        <div className="mt-1.5 flex flex-col gap-2">
          {b.waterLitresPerPersonPerDay !== undefined && (
            <Trend
              label="Water · L/person/day"
              baseline={b.waterLitresPerPersonPerDay}
              target={NATIONAL_REFERENCE.waterTargetLitresPerPersonPerDay}
              subs={waterSubs.map((s) => s.value)}
            />
          )}
          {b.electricityKwhPerMonth !== undefined && (
            <Trend
              label={`Electricity · kWh/month (${b.flatType})`}
              baseline={b.electricityKwhPerMonth}
              target={NATIONAL_REFERENCE.electricityKwhPerMonth[b.flatType ?? ''] ?? 0}
              subs={elecSubs.map((s) => s.value)}
            />
          )}
          <p className="text-[10px] opacity-50">
            Change is measured against your own first bill. Reference: {NATIONAL_REFERENCE.source}.
          </p>
        </div>
      )}
    </Card>
  );
}

/** Tiny bar trend: baseline drawn as a line, each submission a bar. */
function Trend({ label, baseline, target, subs }: { label: string; baseline: number; target: number; subs: number[] }) {
  const max = Math.max(baseline, target, ...subs) * 1.15;
  const w = 320;
  const h = 56;
  const bw = Math.min(34, w / Math.max(4, subs.length) - 8);
  return (
    <div>
      <div className="flex justify-between text-[10px] font-bold opacity-60">
        <span>{label}</span>
        <span>
          baseline {Math.round(baseline)} · target {Math.round(target)}
        </span>
      </div>
      <svg viewBox={`0 0 ${w} ${h}`} className="mt-0.5 w-full">
        {subs.map((v, i) => {
          const bh = (v / max) * (h - 12);
          const under = v <= target;
          return (
            <g key={i}>
              <rect x={8 + i * (bw + 8)} y={h - bh} width={bw} height={bh} rx={4} fill={under ? '#6fa35c' : '#f4a261'} />
              <text x={8 + i * (bw + 8) + bw / 2} y={h - bh - 3} fontSize={9} textAnchor="middle" fill="#463527" opacity={0.7}>
                {Math.round(v)}
              </text>
            </g>
          );
        })}
        <line x1={0} x2={w} y1={h - (baseline / max) * (h - 12)} y2={h - (baseline / max) * (h - 12)} stroke="#463527" strokeWidth={1.5} strokeDasharray="4 3" opacity={0.5} />
        <line x1={0} x2={w} y1={h - (target / max) * (h - 12)} y2={h - (target / max) * (h - 12)} stroke="#2a9d8f" strokeWidth={1.5} strokeDasharray="2 3" opacity={0.7} />
      </svg>
    </div>
  );
}

function WaterBillCard() {
  const game = useStore((s) => s.game);
  const now = useStore((s) => s.now);
  const submitWater_ = useStore((s) => s.submitWater_);
  const toast = useStore((s) => s.toast);
  const [m3, setM3] = useState('');
  const [household, setHousehold] = useState('');
  const [days, setDays] = useState('30');
  const done = isDoneThisPeriod(game, 'water_under_130L', now);
  const q = BENCHMARK_QUESTS.find((b) => b.id === 'water_under_130L')!;

  return (
    <Card>
      <div className="flex items-center gap-2.5">
        <Sprite id={q.icon} size={34} />
        <div className="flex-1">
          <div className="text-sm font-bold">{q.name}</div>
          <div className="text-[10px] opacity-55">{q.benchmark}</div>
        </div>
        {done && <Sprite id="icon_check" size={26} />}
      </div>
      {done ? (
        <p className="text-leaf-deep mt-1.5 text-xs font-semibold">Submitted this period ({periodOf(now)}).</p>
      ) : (
        <>
          <div className="mt-2 grid grid-cols-3 gap-1.5">
            <LabeledInput label="m³ used" value={m3} onChange={setM3} placeholder="4.2" />
            <LabeledInput label="people" value={household} onChange={setHousehold} placeholder="4" />
            <LabeledInput label="days" value={days} onChange={setDays} placeholder="30" />
          </div>
          <div className="mt-2">
            <TierBtn
              primary
              onClick={() => {
                const r = submitWater_({ cubicMetres: +m3, householdSize: +household, days: +days });
                if (r.ok) {
                  toast(
                    r.met ? 'icon_wizard_hat' : 'icon_label',
                    r.met
                      ? 'Under 130 L — the Wizard is coming!'
                      : `Recorded${r.baselineCaptured ? ' as your baseline' : ''}. Under 130 L summons the Wizard.`,
                  );
                }
              }}
            >
              Submit bill figures · <Coin n={BENCHMARK_QUEST_COINS.water_under_130L} light /> if under target
            </TierBtn>
          </div>
          <p className="mt-1 text-[10px] opacity-50">
            From your PUB bill. Only the derived figure is stored — never the document.
          </p>
        </>
      )}
    </Card>
  );
}

function ElectricityBillCard() {
  const game = useStore((s) => s.game);
  const now = useStore((s) => s.now);
  const submitElectricity_ = useStore((s) => s.submitElectricity_);
  const toast = useStore((s) => s.toast);
  const [kwh, setKwh] = useState('');
  const [flat, setFlat] = useState('4-room');
  const done = isDoneThisPeriod(game, 'electricity_under_average', now);
  const q = BENCHMARK_QUESTS.find((b) => b.id === 'electricity_under_average')!;
  const avg = NATIONAL_REFERENCE.electricityKwhPerMonth[flat];

  return (
    <Card>
      <div className="flex items-center gap-2.5">
        <Sprite id={q.icon} size={34} />
        <div className="flex-1">
          <div className="text-sm font-bold">{q.name}</div>
          <div className="text-[10px] opacity-55">
            {q.benchmark} — {flat}: {avg} kWh
          </div>
        </div>
        {done && <Sprite id="icon_check" size={26} />}
      </div>
      {done ? (
        <p className="text-leaf-deep mt-1.5 text-xs font-semibold">Submitted this period ({periodOf(now)}).</p>
      ) : (
        <>
          <div className="mt-2 flex gap-1.5">
            <LabeledInput label="kWh this month" value={kwh} onChange={setKwh} placeholder="310" />
            <label className="flex-1 text-[10px] font-bold uppercase opacity-60">
              flat type
              <select
                className="text-ink mt-0.5 w-full rounded-lg bg-stone-100 px-2 py-1.5 text-sm font-semibold normal-case ring-1 ring-stone-200"
                value={flat}
                onChange={(e) => setFlat(e.target.value)}
              >
                {Object.keys(NATIONAL_REFERENCE.electricityKwhPerMonth).map((f) => (
                  <option key={f}>{f}</option>
                ))}
              </select>
            </label>
          </div>
          <div className="mt-2">
            <TierBtn
              primary
              onClick={() => {
                const r = submitElectricity_({ kwh: +kwh, flatType: flat });
                if (r.ok) {
                  toast(
                    r.met ? 'icon_wizard_hat' : 'icon_label',
                    r.met
                      ? 'Under your flat-type average — the Wizard is coming!'
                      : `Recorded${r.baselineCaptured ? ' as your baseline' : ''}. Beat ${avg} kWh to summon the Wizard.`,
                  );
                }
              }}
            >
              Submit bill figures · <Coin n={BENCHMARK_QUEST_COINS.electricity_under_average} light /> if under average
            </TierBtn>
          </div>
        </>
      )}
    </Card>
  );
}

function LabeledInput({
  label,
  value,
  onChange,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
}) {
  return (
    <label className="flex-1 text-[10px] font-bold uppercase opacity-60">
      {label}
      <input
        type="number"
        inputMode="decimal"
        className="text-ink mt-0.5 w-full rounded-lg bg-stone-100 px-2 py-1.5 text-sm font-semibold normal-case ring-1 ring-stone-200"
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
      />
    </label>
  );
}
