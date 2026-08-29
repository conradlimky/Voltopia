import { useStore } from '../state/store';
import { GuidePanel } from './GuidePanel';
import { InventoryPanel } from './InventoryPanel';
import { QuestPanel } from './QuestPanel';
import { ShopPanel } from './ShopPanel';

const TITLES = {
  inventory: '🎒 Inventory',
  guide: '📖 Field Guide',
  quests: '✅ Quests',
  shop: '🛍️ Shop',
} as const;

export function Panels() {
  const panel = useStore((s) => s.panel);
  const setPanel = useStore((s) => s.setPanel);
  if (!panel) return null;

  return (
    <div className="absolute inset-y-0 right-0 z-30 flex w-[26rem] max-w-full flex-col bg-cream shadow-2xl ring-1 ring-stone-200">
      <div className="flex items-center justify-between border-b border-stone-200 px-5 py-4">
        <h1 className="text-lg font-bold">{TITLES[panel]}</h1>
        <button
          className="rounded-full bg-stone-200 px-3 py-1 text-sm font-bold hover:bg-stone-300"
          onClick={() => setPanel(null)}
        >
          ✕
        </button>
      </div>
      <div className="panel-scroll flex-1 overflow-y-auto p-5">
        {panel === 'inventory' && <InventoryPanel />}
        {panel === 'shop' && <ShopPanel />}
        {panel === 'guide' && <GuidePanel />}
        {panel === 'quests' && <QuestPanel />}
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
