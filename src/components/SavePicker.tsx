import { useEffect, useState } from 'react';
import { Check, Plus, X } from 'lucide-react';
import { progressStore } from '../services/progress';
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
          <div key={toast.id} className="pointer-events-auto flex min-h-[48px] max-w-full animate-pop items-center gap-4 rounded-full bg-ink pl-5 pr-2 text-sm font-medium text-surface shadow-pop">
            <span className="min-w-0 truncate">{toast.text}</span>
            {toast.action && (
              <button
                onClick={() => {
                  const run = toast.action!.run;
                  saveUi.closeToast();
                  run();
                }}
                className="min-h-[44px] shrink-0 rounded-full px-3 font-bold hover:bg-surface/10"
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

const scrollTo = (el: HTMLElement | null) => el?.scrollIntoView({ block: 'nearest' });

/** Always shows the collections; the one used last is ticked, so saving there again is one more tap */
function SavePicker({ keys }: { keys: string[] }) {
  const list = useCollections();
  const [name, setName] = useState('');
  const [was] = useState(() => list.filter((c) => keys.every((k) => (c.items[k] ?? 0) > 0)).map((c) => c.id));
  const [picked, setPicked] = useState(() => {
    const usual = collections.lastUsed() ?? list[list.length - 1];
    return was.length || !usual ? was : [usual.id];
  });
  const [first] = useState(picked[0]);
  const [touched, setTouched] = useState(false);
  const close = () => saveUi.pick(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && saveUi.pick(null);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const toggle = (id: string) => {
    setTouched(true);
    setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));
  };

  /** The new collection takes the place of the suggested one, unless the learner ticked something */
  const create = () => {
    const next = [...(touched ? picked : was), collections.create(name)];
    setTouched(true);
    setPicked(next);
    setName('');
    return next;
  };

  const save = () => {
    const ids = name.trim() ? create() : picked;
    const added = ids.filter((id) => !was.includes(id));
    const removed = was.filter((id) => !ids.includes(id));
    removed.forEach((id) => collections.setItems(id, keys, false));
    added.forEach((id) => collections.setItems(id, keys, true));
    close();
    const nameOf = (id: string) => progressStore.get().progress.collections.find((c) => c.id === id)?.name;
    const where = (x: string[]) => (x.length === 1 ? `“${nameOf(x[0])}”` : `${x.length} bộ`);
    if (added.length) saveUi.toast(`Đã lưu vào ${where(added)}`);
    else if (removed.length) saveUi.toast(`Đã bỏ khỏi ${where(removed)}`);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 sm:items-center sm:p-6" onClick={close}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Lưu vào bộ sưu tập"
        className="flex max-h-[80vh] w-full max-w-md animate-pop flex-col overflow-hidden rounded-t-3xl bg-raised shadow-pop sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4 px-6 pb-3 pt-6">
          <div>
            <h2 className="text-xl font-extrabold tracking-tight">Lưu vào bộ sưu tập</h2>
            {keys.length > 1 && <p className="text-sm text-ink-mute">{countText(keys)}</p>}
          </div>
          <button onClick={close} aria-label="Đóng" className="icon-btn -mr-2">
            <X className="h-5 w-5" />
          </button>
        </div>

        {list.length > 0 && (
          <ul className="overflow-y-auto px-3">
            {list.map((c) => {
              const on = picked.includes(c.id);
              return (
                <li key={c.id} ref={c.id === first ? scrollTo : undefined}>
                  <button
                    role="checkbox"
                    aria-checked={on}
                    onClick={() => toggle(c.id)}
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

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!name.trim()) return;
            if (list.length) create();
            else save();
          }}
          className="flex gap-2 px-6 pt-4"
        >
          <input
            autoFocus={list.length === 0}
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={MAX_NAME}
            placeholder="Tên bộ mới, ví dụ: Từ hay quên"
            aria-label="Tên bộ sưu tập mới"
            className="h-12 min-w-0 flex-1 rounded-2xl border border-line bg-canvas px-4 text-base outline-none focus:border-accent"
          />
          {list.length > 0 && (
            <button type="submit" disabled={!name.trim()} className="btn-quiet h-12">
              <Plus className="h-4 w-4" /> Tạo
            </button>
          )}
        </form>
        <div className="p-6 pt-4">
          <button autoFocus={list.length > 0} onClick={save} disabled={!picked.length && !was.length && !name.trim()} className="btn-primary h-12 w-full">
            Lưu
          </button>
        </div>
      </div>
    </div>
  );
}
