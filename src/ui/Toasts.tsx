import { useStore } from '../state/store';

export function Toasts() {
  const toasts = useStore((s) => s.toasts);
  const dismiss = useStore((s) => s.dismissToast);
  return (
    <div className="pointer-events-none absolute top-16 left-1/2 z-40 flex -translate-x-1/2 flex-col items-center gap-2">
      {toasts.map((t) => (
        <button
          key={t.id}
          className="anim-toast pointer-events-auto max-w-md rounded-full bg-ink/90 px-4 py-2 text-sm font-semibold text-white shadow-lg"
          onClick={() => dismiss(t.id)}
        >
          <span className="mr-1.5">{t.emoji}</span>
          {t.text}
        </button>
      ))}
    </div>
  );
}
