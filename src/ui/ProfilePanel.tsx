/**
 * ProfilePanel — set your own profile (per the mockups): name, avatar from
 * creatures you have RECORDED, and a showcase of up to three. Trophy
 * cosmetics prove achievement, never spending (ECONOMY.md §6).
 */
import { useState } from 'react';
import { COSMETICS, CREATURES, CREATURE_BY_ID } from '../config/content';
import { guideCompletion } from '../engine/guide';
import { useStore } from '../state/store';
import { Sprite } from './art';
import { Card, SectionTitle } from './Panels';

export function ProfilePanel() {
  const game = useStore((s) => s.game);
  const setProfile = useStore((s) => s.setProfile);
  const [name, setName] = useState(game.profile.name);
  const completion = guideCompletion(game);

  const recorded = CREATURES.filter((c) => game.guide[c.id]?.state === 'recorded');
  const trophies = COSMETICS.filter((c) => c.class === 'trophy' && game.cosmetics.includes(c.id));

  const toggleShowcase = (cid: string) => {
    const cur = game.profile.showcase;
    const next = cur.includes(cid) ? cur.filter((x) => x !== cid) : [...cur, cid].slice(-3);
    setProfile({ showcase: next });
  };

  return (
    <>
      {/* the card other players see */}
      <Card className="bg-leaf-mist/25">
        <div className="flex items-center gap-3">
          <span className="bg-sun/30 flex h-14 w-14 items-center justify-center rounded-full ring-2 ring-stone-300">
            <Sprite id={game.profile.avatar} size={44} />
          </span>
          <div className="flex-1">
            <div className="text-base font-bold">{game.profile.name}</div>
            <div className="text-[11px] opacity-60">
              Field Guide {completion.pct}% · {completion.recorded}/{completion.total} recorded
            </div>
          </div>
        </div>
        <div className="mt-2 flex gap-2">
          {game.profile.showcase.length === 0 && (
            <p className="text-[11px] opacity-60">No showcase yet — record creatures, then pick up to three below.</p>
          )}
          {game.profile.showcase.map((cid) => (
            <span key={cid} className="flex flex-col items-center rounded-xl bg-white px-2.5 py-1.5 ring-1 ring-stone-200">
              <Sprite id={cid} size={36} />
              <span className="mt-0.5 text-[9px] font-bold opacity-60">{CREATURE_BY_ID[cid].recordedBy}% have this</span>
            </span>
          ))}
        </div>
      </Card>

      <SectionTitle>Display name</SectionTitle>
      <div className="flex gap-2">
        <input
          className="text-ink flex-1 rounded-xl bg-white px-3 py-2 text-sm font-semibold ring-1 ring-stone-200"
          value={name}
          maxLength={20}
          onChange={(e) => setName(e.target.value)}
        />
        <button
          className="bg-leaf rounded-xl px-4 py-2 text-sm font-bold text-white shadow hover:brightness-105 disabled:opacity-40"
          disabled={!name.trim() || name.trim() === game.profile.name}
          onClick={() => setProfile({ name: name.trim() })}
        >
          Save
        </button>
      </div>

      <SectionTitle>Avatar — creatures you've recorded</SectionTitle>
      {recorded.length === 0 ? (
        <p className="rounded-xl bg-white/60 p-3 text-xs opacity-70 ring-1 ring-stone-200">
          Record your first creature to unlock avatars.
        </p>
      ) : (
        <div className="flex flex-wrap gap-2">
          {recorded.map((c) => (
            <button
              key={c.id}
              className={`rounded-2xl bg-white p-2 ring-2 ${game.profile.avatar === c.id ? 'ring-leaf' : 'ring-stone-200 hover:ring-stone-300'}`}
              onClick={() => setProfile({ avatar: c.id })}
            >
              <Sprite id={c.id} size={40} />
            </button>
          ))}
        </div>
      )}

      <SectionTitle>Showcase — pick up to 3</SectionTitle>
      {recorded.length === 0 ? (
        <p className="rounded-xl bg-white/60 p-3 text-xs opacity-70 ring-1 ring-stone-200">
          Your rarest records belong here. That's the flex.
        </p>
      ) : (
        <div className="flex flex-wrap gap-2">
          {recorded.map((c) => {
            const on = game.profile.showcase.includes(c.id);
            return (
              <button
                key={c.id}
                className={`flex flex-col items-center rounded-2xl p-2 ring-2 ${on ? 'ring-sun bg-sun/15' : 'bg-white ring-stone-200 hover:ring-stone-300'}`}
                onClick={() => toggleShowcase(c.id)}
              >
                <Sprite id={c.id} size={40} />
                <span className="mt-0.5 text-[9px] font-bold opacity-60">{c.recordedBy}%</span>
              </button>
            );
          })}
        </div>
      )}

      <SectionTitle>Trophy shelf</SectionTitle>
      {trophies.length === 0 ? (
        <p className="rounded-xl bg-white/60 p-3 text-xs opacity-70 ring-1 ring-stone-200">
          Trophies are unlocked by recording rare creatures — they are never sold.
        </p>
      ) : (
        <div className="grid grid-cols-2 gap-2">
          {trophies.map((c) => (
            <Card key={c.id} className="flex items-center gap-2">
              <Sprite id={c.id} size={34} />
              <div>
                <div className="text-xs font-bold">{c.name}</div>
                <div className="text-[10px] opacity-60">Proof of achievement</div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </>
  );
}
