import { Bookmark, BookmarkCheck } from 'lucide-react';
import { collections, isWord, keysOf, saveUi, useCollections } from '../services/collections';

/**
 * One tap saves to the collection used last; the first save, or a tap on something
 * already saved, opens the dialog. Inside a collection (`within`) it takes the item out.
 */
export function SaveButton({ itemKey, within, label }: { itemKey: string; within?: string; label?: boolean }) {
  const list = useCollections();
  const saved = list.some((c) => (c.items[itemKey] ?? 0) > 0);
  const Icon = saved ? BookmarkCheck : Bookmark;
  const what = isWord(itemKey) ? 'từ này' : 'câu này';

  const onClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    const home = within && list.find((c) => c.id === within);
    if (home) {
      const at = home.items[itemKey];
      collections.setItems(home.id, [itemKey], false);
      saveUi.toast(`Đã bỏ ${what} khỏi “${home.name}”`, {
        label: 'Hoàn tác',
        run: () => at && collections.setItems(home.id, [itemKey], true),
      });
      return;
    }
    const last = collections.lastUsed();
    if (saved || !last) return saveUi.pick([itemKey]);
    collections.setItems(last.id, [itemKey], true);
    saveUi.toast(`Đã lưu vào “${last.name}”`, { label: 'Đổi bộ', run: () => saveUi.pick([itemKey]) });
  };

  const name = within ? `Bỏ ${what} khỏi bộ sưu tập` : saved ? `Đã lưu, đổi bộ sưu tập cho ${what}` : `Lưu ${what} vào bộ sưu tập`;
  return (
    <button
      onClick={onClick}
      aria-label={name}
      title={name}
      className={
        label
          ? `inline-flex min-h-[44px] shrink-0 items-center gap-2 whitespace-nowrap text-[15px] font-semibold ${saved ? 'text-accent-text' : 'text-ink-soft hover:text-ink'}`
          : `icon-btn ${saved ? 'text-accent-text' : ''}`
      }
    >
      <Icon className="h-5 w-5" />
      {label && (saved ? 'Đã lưu' : 'Lưu câu')}
    </button>
  );
}

/** "12 từ, 5 câu" */
export function countText(keys: string[]) {
  const words = keys.filter(isWord).length;
  const questions = keys.length - words;
  return [words && `${words} từ`, questions && `${questions} câu`].filter(Boolean).join(', ') || 'Chưa có gì';
}

export const collectionCount = (c: Parameters<typeof keysOf>[0]) => countText(keysOf(c));
