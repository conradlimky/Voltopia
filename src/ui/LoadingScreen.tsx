/**
 * LoadingScreen — "board no. 6" of the design set, envisioned in its own
 * language: the deep-olive rays of the parcel ceremony, a Critterbook-style
 * framed portrait of Munchkin the cat, the Caprasimo wordmark, and an
 * ink-bordered progress pill that fills while cosy garden chores tick by.
 * Shows until the fonts are ready (and a beat longer, for the ceremony).
 */
import { useEffect, useState } from 'react';
import { Sprite } from './art';

const CHORES = [
  'warming the sunbeams…',
  'filling the watering can…',
  'waking the snails…',
  'combing the cat…',
  'counting the coins twice…',
];

const MIN_SHOW_MS = 2000;

export function LoadingScreen({ onDone }: { onDone: () => void }) {
  const [chore, setChore] = useState(0);
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    const iv = setInterval(() => setChore((c) => (c + 1) % CHORES.length), 520);
    let t2 = 0;
    const t1 = window.setTimeout(async () => {
      try {
        await document.fonts?.ready;
      } catch {
        // fonts API unavailable — proceed anyway
      }
      setLeaving(true);
      t2 = window.setTimeout(onDone, 450);
    }, MIN_SHOW_MS);
    return () => {
      clearInterval(iv);
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [onDone]);

  return (
    <div
      className={`absolute inset-0 z-[70] overflow-hidden bg-night transition-opacity duration-500 ${leaving ? 'pointer-events-none opacity-0' : 'opacity-100'}`}
    >
      {/* slow ceremony rays */}
      <div
        className="pointer-events-none absolute top-[38%] left-1/2"
        style={{ animation: 'rays-spin 60s linear infinite', transformOrigin: 'center' }}
      >
        <svg width="1400" height="1400" viewBox="-700 -700 1400 1400" style={{ transform: 'translate(-50%,-50%)' }}>
          {Array.from({ length: 12 }, (_, i) => (
            <path key={i} d="M0 0 L120 -700 L-120 -700 Z" fill="rgba(245,239,216,0.08)" transform={`rotate(${i * 30})`} />
          ))}
        </svg>
      </div>

      <div className="relative flex h-full flex-col items-center justify-center px-8 text-center">
        {/* framed mascot */}
        <div className="relative">
          <span className="flex h-36 w-36 items-center justify-center rounded-full border-4 border-ink bg-leaf-mist shadow-[0_4px_0_rgba(0,0,0,0.35)]">
            <span className="anim-bob inline-block">
              <Sprite id="munchkin_cat" size={112} />
            </span>
          </span>
          <span className="anim-twinkle absolute -top-1 -right-2">
            <Sprite id="icon_sparkle" size={34} />
          </span>
          <span className="anim-twinkle absolute -bottom-1 -left-3" style={{ animationDelay: '0.8s' }}>
            <Sprite id="icon_sparkle" size={24} />
          </span>
        </div>

        <h1 className="font-display mt-5 text-6xl text-cream drop-shadow-[0_3px_0_rgba(0,0,0,0.35)]">Voltopia</h1>
        <p className="mt-1 text-xs font-bold tracking-[0.2em] text-cream/60 uppercase">small green habits, in bloom</p>

        {/* progress pill */}
        <div className="ds-pill mt-8 h-5 w-60 overflow-hidden bg-paper p-0.5">
          <div
            className="h-full rounded-full bg-terra"
            style={{ animation: `grow-bar ${MIN_SHOW_MS}ms ease-in-out both` }}
          />
        </div>
        <p className="mt-2 h-4 text-xs font-semibold text-cream/70">{CHORES[chore]}</p>
      </div>

      {/* tiny keyframe local to this screen */}
      <style>{`@keyframes grow-bar { from { width: 4%; } to { width: 100%; } }`}</style>
    </div>
  );
}
