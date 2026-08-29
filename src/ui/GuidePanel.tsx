/**
 * GuidePanel — Bestiary (three states: unknown / sighted / recorded, §9) and
 * Herbarium (plant health + grown plants, per ECONOMY.md §6 — the splicing
 * panel it replaces is gone for good).
 */
import { useState } from 'react';
import { MEMENTO_AT_VISIT, RARITIES } from '../config/balance';
import { CREATURES, PLANTS, STAGE_ART } from '../config/content';
import { clueLines } from '../engine/catchup';
import { guideCompletion } from '../engine/guide';
import { isDormant } from '../engine/plants';
import { useStore } from '../state/store';
import { Sprite } from './art';
import { TagChips } from './GardenScene';
import { Card, SectionTitle } from './Panels';

const RARITY_LABEL: Record<string, string> = {
  common: 'Common',
  uncommon: 'Uncommon',
  rare: 'Rare',
  legendary: 'Legendary',
};

export function GuidePanel() {
  const [tab, setTab] = useState<'bestiary' | 'herbarium'>('bestiary');
  const game = useStore((s) => s.game);
  const completion = guideCompletion(game);

  return (
    <>
      <div className="flex items-center justify-between">
        <div className="flex gap-1.5">
          {(['bestiary', 'herbarium'] as const).map((t) => (
            <button
              key={t}
              className={`rounded-full px-3 py-1.5 text-xs font-bold capitalize ${tab === t ? 'bg-leaf text-white' : 'bg-white ring-1 ring-stone-200 hover:bg-stone-100'}`}
              onClick={() => setTab(t)}
            >
              {t}
            </button>
          ))}
        </div>
        {tab === 'bestiary' && (
          <span className="text-xs font-bold opacity-60">
            {completion.recorded}/{completion.total} · {completion.pct}%
          </span>
        )}
      </div>
      <div className="mt-4">{tab === 'bestiary' ? <Bestiary /> : <Herbarium />}</div>
    </>
  );
}

function Bestiary() {
  const guide = useStore((s) => s.game.guide);
  return (
    <>
      {RARITIES.map((rarity) => (
        <div key={rarity}>
          <SectionTitle>{RARITY_LABEL[rarity]}</SectionTitle>
          <div className="grid grid-cols-2 gap-2">
            {CREATURES.filter((c) => c.rarity === rarity).map((c) => {
              const entry = guide[c.id];
              const state = entry?.state ?? 'unknown';
              if (state === 'unknown') {
                return (
                  <Card key={c.id} className="border-2 border-dashed border-stone-200 bg-white/40 text-center shadow-none">
                    <div className="text-3xl font-bold opacity-25">?</div>
                    <div className="mt-1 text-xs font-bold opacity-40">Unknown</div>
                  </Card>
                );
              }
              if (state === 'sighted') {
                const clues = clueLines(c).slice(0, entry!.cluesRevealed);
                return (
                  <Card key={c.id} className="text-center">
                    <Sprite id={c.id} size={48} className="emoji-silhouette" />
                    <div className="mt-1 text-xs font-bold opacity-70">Sighted ×{entry!.sightings}</div>
                    <ul className="mt-1 text-left text-[10px] leading-4 opacity-70">
                      {clues.map((cl) => (
                        <li key={cl}>· {cl}</li>
                      ))}
                    </ul>
                  </Card>
                );
              }
              return (
                <Card key={c.id} className="text-center">
                  <Sprite id={c.id} size={48} />
                  <div className="mt-1 text-xs font-bold">{c.name}</div>
                  <div className="text-[10px] opacity-50">Recorded by {c.recordedBy}% of gardeners</div>
                  <div className="mt-1 flex justify-center">
                    <TagChips tags={c.prefs} />
                  </div>
                  <div className="mt-1 text-[10px] opacity-60">
                    First seen {new Date(entry!.recordedAt!).toLocaleDateString()} · visits {entry!.visits}
                  </div>
                  {entry!.mementoEarned ? (
                    <div className="mt-0.5 flex items-center justify-center gap-1 text-[10px] font-bold text-amber-600">
                      <Sprite id="icon_medal" size={13} /> Memento
                    </div>
                  ) : (
                    entry!.visits > 1 && (
                      <div className="text-[10px] opacity-40">Memento at visit {MEMENTO_AT_VISIT}</div>
                    )
                  )}
                </Card>
              );
            })}
          </div>
        </div>
      ))}
    </>
  );
}

function Herbarium() {
  const game = useStore((s) => s.game);
  const now = useStore((s) => s.now);
  return (
    <>
      <SectionTitle>Plant health</SectionTitle>
      <HealthSummary />
      <SectionTitle>Species</SectionTitle>
      <div className="flex flex-col gap-2">
        {PLANTS.map((p) => {
          const instances = Object.values(game.plants).filter((pl) => pl.speciesId === p.id);
          const seedCount = game.seeds[p.id] ?? 0;
          const grown = instances.some((i) => i.stage === 'mature');
          const known = instances.length > 0 || seedCount > 0;
          return (
            <Card key={p.id} className={`flex items-center gap-3 ${known ? '' : 'opacity-45'}`}>
              <Sprite id={p.id} size={40} className={grown ? undefined : known ? 'opacity-70' : 'emoji-silhouette'} />
              <div className="flex-1">
                <div className="text-sm font-bold">{known ? p.name : '???'}</div>
                {known && (
                  <>
                    <TagChips tags={p.tags} />
                    <div className="mt-1 flex items-center gap-1 text-[10px] opacity-70">
                      {seedCount > 0 && (
                        <span className="mr-1">
                          {seedCount} seed{seedCount === 1 ? '' : 's'}
                        </span>
                      )}
                      {instances.length > 0
                        ? instances.map((i) => (
                            <span key={i.id} className={isDormant(i, now) ? 'emoji-dormant' : undefined}>
                              <Sprite
                                id={i.stage === 'mature' || i.stage === 'growing' ? p.id : STAGE_ART[i.stage]}
                                size={i.stage === 'mature' ? 22 : 17}
                              />
                            </span>
                          ))
                        : 'none growing'}
                    </div>
                  </>
                )}
              </div>
              <span className="text-[10px] font-bold uppercase opacity-40">{p.rarity}</span>
            </Card>
          );
        })}
      </div>
    </>
  );
}

function HealthSummary() {
  const game = useStore((s) => s.game);
  const now = useStore((s) => s.now);
  const placed = Object.values(game.plants).filter((p) => p.location !== 'shelf');
  const dormant = placed.filter((p) => isDormant(p, now)).length;
  const shelved = Object.values(game.plants).length - placed.length;
  return (
    <Card className="flex justify-around text-center">
      <div>
        <div className="text-leaf text-lg font-bold">{placed.length - dormant}</div>
        <div className="text-[10px] uppercase opacity-60">Healthy</div>
      </div>
      <div>
        <div className="text-lg font-bold text-slate-400">{dormant}</div>
        <div className="text-[10px] uppercase opacity-60">Dormant</div>
      </div>
      <div>
        <div className="text-lg font-bold text-stone-400">{shelved}</div>
        <div className="text-[10px] uppercase opacity-60">Shelved</div>
      </div>
    </Card>
  );
}
