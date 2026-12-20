import { Bookmark, BookmarkCheck } from 'lucide-react';
import { collections, isWord, useCollections } from '../../services/collections';
import { saveDialog } from '../../services/saveDialog';

/**
 * Opens the list of collections to save to. Inside a collection (`within`) it takes the item out.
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
      saveDialog.toast(`Đã bỏ ${what} khỏi “${home.name}”`, {
        label: 'Hoàn tác',
        run: () => at && collections.setItems(home.id, [itemKey], true),
      });
      return;
    }
    saveDialog.open([itemKey]);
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
