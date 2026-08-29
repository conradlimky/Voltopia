/**
 * SocialPanel — friend profiles per the mockups (scheme §13). Friends are
 * demo data for now (P1 backend); the layout is the real one: avatar,
 * Field Guide %, streak, showcase of recorded creatures.
 */
import { FRIENDS, CREATURE_BY_ID } from '../config/content';
import { guideCompletion } from '../engine/guide';
import { useStore } from '../state/store';
import { Sprite } from './art';
import { Card, SectionTitle } from './Panels';

export function SocialPanel() {
  const game = useStore((s) => s.game);
  const toast = useStore((s) => s.toast);
  const you = guideCompletion(game);

  return (
    <>
      <div className="bg-leaf/10 ring-leaf/30 rounded-2xl p-3 text-[11px] leading-4 font-semibold ring-1">
        Rarity is the flex: a creature "recorded by 4% of gardeners" only means something because your
        friends can see it. Visiting reveals one clue about a creature in their garden.
      </div>

      <SectionTitle>Gardeners you know</SectionTitle>
      <div className="flex flex-col gap-2">
        {FRIENDS.map((f) => (
          <Card key={f.id}>
            <div className="flex items-center gap-3">
              <span className="bg-leaf-mist/40 flex h-12 w-12 items-center justify-center rounded-full ring-1 ring-stone-200">
                <Sprite id={f.avatar} size={38} />
              </span>
              <div className="flex-1">
                <div className="flex items-center gap-1.5 text-sm font-bold">
                  {f.name}
                  {f.verified && (
                    <span className="bg-pond/20 text-pond flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[9px] font-bold tracking-wide uppercase">
                      <Sprite id="icon_bolt" size={10} /> verified
                    </span>
                  )}
                </div>
                <div className="text-[11px] opacity-60">
                  Field Guide {f.guidePct}% · streak {f.streak} days
                </div>
              </div>
              <button
                className="bg-leaf rounded-xl px-3 py-2 text-xs font-bold text-white shadow hover:brightness-105"
                onClick={() => toast('icon_eye', `${f.name}'s garden — visiting arrives with the friends backend (P1).`)}
              >
                Visit
              </button>
            </div>
            <div className="mt-2 flex gap-2">
              {f.showcase.map((cid) => (
                <span key={cid} className="flex flex-col items-center rounded-xl bg-stone-50 px-2 py-1.5 ring-1 ring-stone-200">
                  <Sprite id={cid} size={34} />
                  <span className="mt-0.5 text-[9px] font-bold opacity-60">
                    {CREATURE_BY_ID[cid].recordedBy}% have this
                  </span>
                </span>
              ))}
            </div>
          </Card>
        ))}
      </div>

      <SectionTitle>You</SectionTitle>
      <Card className="flex items-center gap-3">
        <span className="bg-sun/30 flex h-12 w-12 items-center justify-center rounded-full ring-1 ring-stone-200">
          <Sprite id={game.profile.avatar} size={38} />
        </span>
        <div className="flex-1">
          <div className="text-sm font-bold">{game.profile.name}</div>
          <div className="text-[11px] opacity-60">
            Field Guide {you.pct}% · {you.recorded}/{you.total} recorded
          </div>
        </div>
      </Card>
      <p className="mt-2 rounded-xl bg-white/60 p-2.5 text-[11px] opacity-70 ring-1 ring-stone-200">
        Add-by-code, nudges and clue-revealing visits ship with the friends backend — the profile and
        showcase here are already the real thing.
      </p>
    </>
  );
}
