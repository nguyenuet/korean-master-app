import { useEffect, useState } from 'react';
import { Check, Plus } from 'lucide-react';
import { collections, saveUi, useCollections, useSaveUi } from '../services/collections';
import { MAX_NAME } from '../shared/collections';
import { collectionCount, countText } from './SaveButton';

export function SaveLayer() {
  const { picking, toast } = useSaveUi();

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(saveUi.closeToast, 4500);
    return () => clearTimeout(t);
  }, [toast]);

  return (
    <>
      {picking && <SavePicker keys={picking} />}
      <div className="pointer-events-none fixed inset-x-0 bottom-20 z-40 flex justify-center px-4 lg:pl-64" role="status">
        {toast && (
          <div key={toast.id} className="pointer-events-auto flex min-h-[48px] max-w-full animate-pop items-center gap-4 rounded-full bg-ink pl-5 pr-2 text-sm font-medium text-white shadow-pop">
            <span className="min-w-0 truncate">{toast.text}</span>
            {toast.action && (
              <button
                onClick={() => {
                  const run = toast.action!.run;
                  saveUi.closeToast();
                  run();
                }}
                className="min-h-[44px] shrink-0 rounded-full px-3 font-bold hover:bg-white/10"
              >
                {toast.action.label}
              </button>
            )}
          </div>
        )}
      </div>
    </>
  );
}

function SavePicker({ keys }: { keys: string[] }) {
  const list = useCollections();
  const [name, setName] = useState('');
  const close = () => saveUi.pick(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && saveUi.pick(null);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const create = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    collections.setItems(collections.create(name), keys, true);
    setName('');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/40 sm:items-center sm:p-6" onClick={close}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Lưu vào bộ sưu tập"
        className="flex max-h-[80vh] w-full max-w-md animate-pop flex-col overflow-hidden rounded-t-3xl bg-white shadow-pop sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4 px-6 pb-3 pt-6">
          <div>
            <h2 className="text-xl font-extrabold tracking-tight">Lưu vào bộ sưu tập</h2>
            {keys.length > 1 && <p className="text-sm text-ink-mute">{countText(keys)}</p>}
          </div>
          <button onClick={close} className="btn-primary">
            Xong
          </button>
        </div>

        {list.length > 0 && (
          <ul className="overflow-y-auto px-3">
            {list.map((c) => {
              const on = keys.every((k) => (c.items[k] ?? 0) > 0);
              return (
                <li key={c.id}>
                  <button
                    role="checkbox"
                    aria-checked={on}
                    onClick={() => collections.setItems(c.id, keys, !on)}
                    className="flex min-h-[56px] w-full items-center gap-3 rounded-2xl px-3 text-left hover:bg-canvas"
                  >
                    <span className={`grid h-6 w-6 shrink-0 place-items-center rounded-lg border-2 ${on ? 'border-accent bg-accent text-white' : 'border-ink/20'}`}>
                      {on && <Check className="h-4 w-4" strokeWidth={3.5} />}
                    </span>
                    <span className="min-w-0 flex-1 truncate font-semibold">{c.name}</span>
                    <span className="shrink-0 text-sm text-ink-mute">{collectionCount(c)}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}

        <form onSubmit={create} className="flex gap-2 p-6 pt-4">
          <input
            autoFocus={list.length === 0}
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={MAX_NAME}
            placeholder="Tên bộ mới, ví dụ: Từ hay quên"
            aria-label="Tên bộ sưu tập mới"
            className="h-12 min-w-0 flex-1 rounded-2xl border border-line bg-canvas px-4 text-base outline-none focus:border-accent"
          />
          <button type="submit" disabled={!name.trim()} className="btn-quiet h-12">
            <Plus className="h-4 w-4" /> Tạo
          </button>
        </form>
      </div>
    </div>
  );
}
