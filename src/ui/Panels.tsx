/**
 * Panels — mobile bottom sheets (phone format). One sheet at a time; the
 * tab set follows the mockups: Inventory · Shop · Quests · Social · Profile
 * · Field Guide.
 */
import { useStore } from '../state/store';
import { Sprite } from './art';
import { GuidePanel } from './GuidePanel';
import { InventoryPanel } from './InventoryPanel';
import { ProfilePanel } from './ProfilePanel';
import { QuestPanel } from './QuestPanel';
import { ShopPanel } from './ShopPanel';
import { SocialPanel } from './SocialPanel';

const TITLES = {
  inventory: { label: 'Inventory', icon: 'icon_bag' },
  guide: { label: 'Field Guide', icon: 'icon_book' },
  quests: { label: 'Quests', icon: 'icon_quests' },
  shop: { label: 'Shop', icon: 'icon_seedpack' },
  social: { label: 'Social', icon: 'icon_social' },
  profile: { label: 'Profile', icon: 'icon_profile' },
} as const;

export function Panels() {
  const panel = useStore((s) => s.panel);
  const setPanel = useStore((s) => s.setPanel);
  if (!panel) return null;
  const t = TITLES[panel];

  return (
    <div className="absolute inset-0 z-30 flex flex-col justify-end bg-black/25" onClick={() => setPanel(null)}>
      <div
        className="anim-sheet bg-cream flex h-[86%] flex-col rounded-t-[2rem] shadow-2xl ring-1 ring-stone-200"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mt-2.5 h-1.5 w-12 rounded-full bg-stone-300" />
        <div className="flex items-center justify-between px-5 pt-2 pb-3">
          <h1 className="flex items-center gap-2 text-lg font-bold">
            <Sprite id={t.icon} size={28} /> {t.label}
          </h1>
          <button
            className="rounded-full bg-stone-200 px-3 py-1 text-sm font-bold hover:bg-stone-300"
            onClick={() => setPanel(null)}
          >
            ✕
          </button>
        </div>
        <div className="panel-scroll flex-1 overflow-y-auto px-4 pb-6">
          {panel === 'inventory' && <InventoryPanel />}
          {panel === 'shop' && <ShopPanel />}
          {panel === 'guide' && <GuidePanel />}
          {panel === 'quests' && <QuestPanel />}
          {panel === 'social' && <SocialPanel />}
          {panel === 'profile' && <ProfilePanel />}
        </div>
      </div>
    </div>
  );
}

export function SectionTitle({ children }: { children: React.ReactNode }) {
  return <h2 className="mt-5 mb-2 text-xs font-bold tracking-widest uppercase opacity-50 first:mt-0">{children}</h2>;
}

export function Card({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return <div className={`rounded-2xl bg-white p-3 shadow-sm ring-1 ring-stone-200 ${className}`}>{children}</div>;
}
