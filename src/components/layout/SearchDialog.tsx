import { useEffect, useMemo, useRef, useState } from 'react';
import { Search } from 'lucide-react';
import { LEVELS } from '../../data/curriculum';
import { paths } from '../../routes';
import { Cover } from '../ui/Cover';

const plain = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .normalize('NFC')
    .replace(/đ/gi, 'd')
    .toLowerCase();

const INDEX = LEVELS.flatMap((l) =>
  l.units.map((u) => ({ u, level: l.name, hay: plain(`${u.title} ${u.titleKo} ${u.description} ${l.name} bài ${u.number}`) })),
);

export function SearchDialog({ onClose, onGo }: { onClose: () => void; onGo: (to: string) => void }) {
  const [q, setQ] = useState('');
  const [at, setAt] = useState(0);
  const list = useRef<HTMLUListElement>(null);

  const hits = useMemo(() => {
    const words = plain(q).split(/\s+/).filter(Boolean);
    return words.length ? INDEX.filter((e) => words.every((w) => e.hay.includes(w))).slice(0, 30) : [];
  }, [q]);

  useEffect(() => setAt(0), [q]);
  useEffect(() => list.current?.children[at]?.scrollIntoView({ block: 'nearest' }), [at]);

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') onClose();
    else if (e.key === 'ArrowDown') setAt((a) => Math.min(a + 1, hits.length - 1));
    else if (e.key === 'ArrowUp') setAt((a) => Math.max(a - 1, 0));
    else if (e.key === 'Enter' && hits[at]) onGo(paths.unit(hits[at].u.id));
    else return;
    e.preventDefault();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 sm:p-6 sm:pt-[12vh]" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Tìm bài học"
        className="mx-auto flex h-full w-full max-w-xl animate-pop flex-col overflow-hidden bg-raised shadow-pop sm:h-auto sm:max-h-[60vh] sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={onKey}
      >
        <div className="flex items-center gap-3 border-b border-line px-5">
          <Search className="h-5 w-5 shrink-0 text-ink-mute" />
          <input
            autoFocus
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Tên bài hoặc ngữ pháp, ví dụ: mua sắm, 느라고"
            aria-label="Từ khóa"
            className="h-16 min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-ink-mute"
          />
          <button onClick={onClose} className="text-sm font-semibold text-ink-soft hover:text-ink">
            Đóng
          </button>
        </div>

        {hits.length > 0 ? (
          <ul ref={list} className="overflow-y-auto p-2">
            {hits.map(({ u, level }, i) => (
              <li key={u.id}>
                <button
                  onClick={() => onGo(paths.unit(u.id))}
                  onMouseMove={() => setAt(i)}
                  className={`flex w-full items-center gap-4 rounded-2xl p-2.5 text-left ${i === at ? 'bg-ink/[0.05]' : ''}`}
                >
                  <Cover text={u.titleKo} level={u.level} cols={1} rows={1} className="h-12 w-12 shrink-0 rounded-xl" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-bold">
                      {u.title} <span className="font-ko font-medium text-ink-mute">{u.titleKo}</span>
                    </span>
                    <span className="block truncate text-sm text-ink-mute">
                      {level}, bài {u.number}: {u.description}
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="px-5 py-10 text-center text-sm text-ink-mute">
            {q.trim() ? 'Không có bài nào khớp. Thử từ ngắn hơn nhé.' : 'Gõ không dấu cũng được.'}
          </p>
        )}
      </div>
    </div>
  );
}
