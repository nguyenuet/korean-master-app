import { useEffect, useId, type ReactNode } from 'react';
import { X } from 'lucide-react';

/** Sheet from the bottom on phones, centred box on wider screens. Escape or a tap outside closes it. */
export function Dialog({ title, note, onClose, children }: { title: string; note?: string; onClose: () => void; children: ReactNode }) {
  const id = useId();
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 sm:items-center sm:p-6" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={id}
        className="flex max-h-[85vh] w-full max-w-md animate-pop flex-col overflow-hidden rounded-t-[28px] bg-raised pb-[env(safe-area-inset-bottom)] shadow-pop sm:rounded-[28px] sm:pb-0"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 px-6 pb-3 pt-6">
          <div>
            <h2 id={id} className="text-2xl font-extrabold tracking-tight">
              {title}
            </h2>
            {note && <p className="text-sm text-ink-mute">{note}</p>}
          </div>
          <button onClick={onClose} aria-label="Đóng" className="icon-btn -mr-2 -mt-1.5">
            <X className="h-5 w-5" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
