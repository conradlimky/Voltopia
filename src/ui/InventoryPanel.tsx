/**
 * InventoryPanel — Seeds · Plants · Objects · Cosmetics (scheme §3).
 * Shelving is the strategy layer: swap builds to hunt specific creatures.
 */
import { useState } from 'react';
import { COSMETICS, OBJECT_BY_ID, PLANT_BY_ID, SLOT_DEF_BY_ID, STAGE_ART } from '../config/content';
import { canShelve, isDormant, waterCost, wateringUseful } from '../engine/plants';
import { useStore } from '../state/store';
import { Sprite } from './art';
import { TagChips } from './GardenScene';
import { Card, SectionTitle } from './Panels';

type Tab = 'seeds' | 'plants' | 'objects' | 'cosmetics';

export function InventoryPanel() {
  const [tab, setTab] = useState<Tab>('seeds');
  return (
    <>
      <div className="flex gap-1.5">
        {(['seeds', 'plants', 'objects', 'cosmetics'] as Tab[]).map((t) => (
          <button
            key={t}
            className={`rounded-full px-3 py-1.5 text-xs font-bold capitalize ${tab === t ? 'bg-leaf text-white' : 'bg-white ring-1 ring-stone-200 hover:bg-stone-100'}`}
            onClick={() => setTab(t)}
          >
            {t}
          </button>
        ))}
      </div>
      <div className="mt-4">
        {tab === 'seeds' && <SeedsTab />}
        {tab === 'plants' && <PlantsTab />}
        {tab === 'objects' && <ObjectsTab />}
        {tab === 'cosmetics' && <CosmeticsTab />}
      </div>
    </>
  );
}

function SeedsTab() {
  const seeds = useStore((s) => s.game.seeds);
  const startPlacement = useStore((s) => s.startPlacement);
  const owned = Object.entries(seeds).filter(([, n]) => n > 0);
  if (owned.length === 0) {
    return <Empty text="No seeds. The Shop sells the basics — the good ones come from trader packages." />;
  }
  return (
    <div className="flex flex-col gap-2">
      {owned.map(([speciesId, count]) => {
        const s = PLANT_BY_ID[speciesId];
        return (
          <Card key={speciesId} className="flex items-center gap-3">
            <span className="relative">
              <Sprite id="stage_seed" size={40} />
              <span className="absolute -right-1.5 -bottom-1.5 rounded-full bg-white ring-1 ring-stone-200">
                <Sprite id={s.id} size={22} />
              </span>
            </span>
            <div className="flex-1">
              <div className="text-sm font-bold">
                {s.name} <span className="opacity-50">×{count}</span>
              </div>
              <TagChips tags={s.tags} />
              <div className="mt-0.5 text-[10px] uppercase opacity-50">{s.slotTypes.join(' · ').replace(/_/g, "'s ")}</div>
            </div>
            <button
              className="bg-leaf rounded-xl px-3 py-2 text-sm font-bold text-white shadow hover:brightness-105"
              onClick={() => startPlacement({ kind: 'seed', speciesId })}
            >
              Plant
            </button>
          </Card>
        );
      })}
    </div>
  );
}

function PlantsTab() {
  const game = useStore((s) => s.game);
  const now = useStore((s) => s.now);
  const startPlacement = useStore((s) => s.startPlacement);
  const shelve = useStore((s) => s.shelve);
  const water = useStore((s) => s.water);

  const placed = Object.values(game.plants).filter((p) => p.location !== 'shelf');
  const shelved = Object.values(game.plants).filter((p) => p.location === 'shelf');

  return (
    <>
      <SectionTitle>In the garden ({placed.length})</SectionTitle>
      {placed.length === 0 && <Empty text="Nothing planted yet." />}
      <div className="flex flex-col gap-2">
        {placed.map((p) => {
          const s = PLANT_BY_ID[p.speciesId];
          const dormant = isDormant(p, now);
          const gate = canShelve(p, now);
          const artId = p.stage === 'mature' || p.stage === 'growing' ? s.id : STAGE_ART[p.stage];
          return (
            <Card key={p.id} className="flex items-center gap-3">
              <Sprite id={artId} size={40} className={dormant ? 'emoji-dormant' : undefined} />
              <div className="flex-1">
                <div className="text-sm font-bold">{s.name}</div>
                <div className="text-[11px] opacity-60">
                  {SLOT_DEF_BY_ID[p.location]?.label} · {p.stage}
                  {dormant ? ' · dormant' : ''}
                </div>
              </div>
              <button
                className="bg-pond flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-bold text-white shadow hover:brightness-105 disabled:opacity-40"
                disabled={!wateringUseful(p, now) || game.coins < waterCost(p)}
                onClick={() => water(p.id)}
              >
                <Sprite id="tag_wet" size={14} /> {waterCost(p)}
              </button>
              <button
                className="rounded-xl bg-stone-200 px-2.5 py-1.5 text-xs font-bold hover:bg-stone-300 disabled:opacity-40"
                disabled={!gate.ok}
                title={gate.ok ? undefined : gate.reason}
                onClick={() => shelve(p.id)}
              >
                <Sprite id="icon_bag" size={16} />
              </button>
            </Card>
          );
        })}
      </div>

      <SectionTitle>On the shelf ({shelved.length}) — frozen, no upkeep</SectionTitle>
      {shelved.length === 0 && <Empty text="Shelved mature plants keep their stage forever — swap builds freely." />}
      <div className="flex flex-col gap-2">
        {shelved.map((p) => {
          const s = PLANT_BY_ID[p.speciesId];
          return (
            <Card key={p.id} className="flex items-center gap-3">
              <Sprite id={s.id} size={40} />
              <div className="flex-1">
                <div className="text-sm font-bold">{s.name}</div>
                <TagChips tags={s.tags} />
              </div>
              <button
                className="bg-leaf rounded-xl px-3 py-2 text-sm font-bold text-white shadow hover:brightness-105"
                onClick={() => startPlacement({ kind: 'shelf', itemId: p.id, speciesId: p.speciesId, isPlant: true })}
              >
                Place
              </button>
            </Card>
          );
        })}
      </div>
    </>
  );
}

function ObjectsTab() {
  const game = useStore((s) => s.game);
  const startPlacement = useStore((s) => s.startPlacement);
  const shelve = useStore((s) => s.shelve);
  const placed = Object.values(game.objects).filter((o) => o.location !== 'shelf');
  const shelved = Object.values(game.objects).filter((o) => o.location === 'shelf');
  return (
    <>
      <SectionTitle>In the garden ({placed.length})</SectionTitle>
      {placed.length === 0 && <Empty text="Objects never wilt and cost nothing to keep." />}
      <div className="flex flex-col gap-2">
        {placed.map((o) => {
          const s = OBJECT_BY_ID[o.speciesId];
          return (
            <Card key={o.id} className="flex items-center gap-3">
              <Sprite id={s.id} size={40} />
              <div className="flex-1">
                <div className="text-sm font-bold">{s.name}</div>
                <div className="text-[11px] opacity-60">{SLOT_DEF_BY_ID[o.location]?.label}</div>
              </div>
              <button className="rounded-xl bg-stone-200 px-2.5 py-1.5 text-xs font-bold hover:bg-stone-300" onClick={() => shelve(o.id)}>
                Shelve
              </button>
            </Card>
          );
        })}
      </div>
      <SectionTitle>On the shelf ({shelved.length})</SectionTitle>
      <div className="flex flex-col gap-2">
        {shelved.map((o) => {
          const s = OBJECT_BY_ID[o.speciesId];
          return (
            <Card key={o.id} className="flex items-center gap-3">
              <Sprite id={s.id} size={40} />
              <div className="flex-1">
                <div className="text-sm font-bold">{s.name}</div>
                <TagChips tags={{ ...s.tags, ...(s.tagsAtNight ?? {}) }} />
              </div>
              <button
                className="bg-leaf rounded-xl px-3 py-2 text-sm font-bold text-white shadow hover:brightness-105"
                onClick={() => startPlacement({ kind: 'shelf', itemId: o.id, speciesId: o.speciesId, isPlant: false })}
              >
                Place
              </button>
            </Card>
          );
        })}
      </div>
    </>
  );
}

function CosmeticsTab() {
  const owned = useStore((s) => s.game.cosmetics);
  const trophies = COSMETICS.filter((c) => c.class === 'trophy');
  const decor = COSMETICS.filter((c) => c.class === 'decor');
  return (
    <>
      <SectionTitle>Trophies — earned by recording, never sold</SectionTitle>
      <div className="grid grid-cols-2 gap-2">
        {trophies.map((c) => {
          const has = owned.includes(c.id);
          return (
            <Card key={c.id} className={`text-center ${has ? '' : 'opacity-45'}`}>
              <Sprite id={c.id} size={44} className={has ? undefined : 'emoji-silhouette'} />
              <div className="mt-1 text-xs font-bold">{has ? c.name : '???'}</div>
              <div className="text-[10px] opacity-60">{has ? 'Proof of achievement' : 'Record its creature'}</div>
            </Card>
          );
        })}
      </div>
      <SectionTitle>Decor — from trader packages</SectionTitle>
      <div className="grid grid-cols-2 gap-2">
        {decor.map((c) => {
          const has = owned.includes(c.id);
          return (
            <Card key={c.id} className={`text-center ${has ? '' : 'opacity-45'}`}>
              <Sprite id={c.id} size={44} className={has ? undefined : 'emoji-silhouette'} />
              <div className="mt-1 text-xs font-bold">{has ? c.name : '???'}</div>
            </Card>
          );
        })}
      </div>
    </>
  );
}

function Empty({ text }: { text: string }) {
  return <p className="rounded-xl bg-white/60 p-3 text-xs opacity-70 ring-1 ring-stone-200">{text}</p>;
}
