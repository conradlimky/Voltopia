/**
 * ParcelsPanel — "Your chests" from the design's missions board, grown into
 * its own tab. Every package a trader has left waits here in a slot; tap
 * Open to run the ceremony. Packages are never purchasable — the empty
 * slots say exactly how to earn more.
 */
import { PACKAGE_CAPS } from '../config/balance';
import { TRADERS } from '../config/content';
import { dayOf } from '../engine/clock';
import { useStore } from '../state/store';
import { Sprite } from './art';
import { Card, SectionTitle } from './Panels';

const SOURCE_LABEL = (source: string): string => {
  if (source.startsWith('daily:')) return 'Daily mission';
  if (source.startsWith('benchmark:')) return 'Benchmark mission';
  if (source.startsWith('first_record:')) return 'First record';
  if (source === 'showcase' || source === 'dev') return 'Special delivery';
  return 'Delivery';
};

export function ParcelsPanel() {
  const game = useStore((s) => s.game);
  const now = useStore((s) => s.now);
  const openPackage_ = useStore((s) => s.openPackage_);

  const pending = game.packages;
  const emptySlots = Math.max(0, 4 - pending.length);
  const todayCount = game.quests.packagesDay === dayOf(now) ? game.quests.packagesFromDailies : 0;

  return (
    <>
      <div className="rounded-2xl border-2 border-leaf/40 bg-leaf/10 p-3 text-[11px] leading-4 font-semibold">
        Traders leave a parcel every time you verify a real-world action. Parcels are never sold —
        the only way to more of them is doing the thing.
      </div>

      <SectionTitle>Waiting for you ({pending.length})</SectionTitle>
      {pending.length === 0 && (
        <Card className="text-center opacity-70">
          <Sprite id="pkg_parcel" size={44} className="emoji-silhouette" />
          <p className="mt-1 text-xs">
            No parcels right now. Complete a mission and a trader will be along shortly.
          </p>
        </Card>
      )}
      <div className="grid grid-cols-2 gap-2">
        {pending.map((pkg) => {
          const trader = TRADERS[pkg.tier];
          return (
            <Card key={pkg.id} className={`text-center ${pkg.tier === 'wizard' ? 'ring-2 ring-sun' : ''}`}>
              <div className={pkg.tier === 'wizard' || pkg.tier === 'night_market' ? 'anim-glow inline-block' : 'inline-block'}>
                <Sprite id={trader.packageArt} size={56} />
              </div>
              <div className="mt-1 flex items-center justify-center gap-1 text-xs font-bold">
                <Sprite id={trader.art} size={16} /> {trader.name}
              </div>
              <div className="text-[10px] opacity-55">{SOURCE_LABEL(pkg.source)}</div>
              <button
                className="ds-pill mt-2 w-full bg-terra px-3 py-1.5 text-sm font-bold text-white hover:brightness-105"
                onClick={() => openPackage_(pkg.id)}
              >
                Open now!
              </button>
            </Card>
          );
        })}
        {Array.from({ length: emptySlots }, (_, i) => (
          <div
            key={i}
            className="flex min-h-32 flex-col items-center justify-center rounded-2xl border-2 border-dashed border-ink/25 p-3 text-center text-[11px] font-semibold opacity-50"
          >
            empty slot
            <span className="mt-0.5 text-[10px] font-normal">complete a mission</span>
          </div>
        ))}
      </div>

      <SectionTitle>How parcels arrive</SectionTitle>
      <div className="flex flex-col gap-2">
        {(Object.keys(TRADERS) as Array<keyof typeof TRADERS>).map((tier) => {
          const t = TRADERS[tier];
          const hint = {
            postman: 'Declared & photo missions, first records',
            peddler: 'Paired-evidence missions',
            night_market: 'Efficiency-label missions',
            wizard: 'Beat a bill benchmark — once per billing period',
          }[tier];
          return (
            <Card key={tier} className="flex items-center gap-3">
              <Sprite id={t.art} size={38} />
              <div className="flex-1">
                <div className="text-sm font-bold">{t.name}</div>
                <div className="text-[11px] opacity-60">{hint}</div>
              </div>
              <Sprite id={t.packageArt} size={30} />
            </Card>
          );
        })}
      </div>
      <p className="mt-2 text-[11px] font-semibold opacity-60">
        Parcels from daily missions today: {todayCount}/{PACKAGE_CAPS.maxPerDayFromDailyQuests}
      </p>
    </>
  );
}
