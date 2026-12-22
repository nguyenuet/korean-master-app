import { useEffect, useMemo, useRef, useState } from 'react';
import { Search } from 'lucide-react';
import { LEVELS } from '../../data/curriculum';
import { stageOf, topicName } from '../../data/topics';
import { paths } from '../../routes';
import { Cover } from '../ui/Cover';

const plain = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .normalize('NFC')
    .replace(/đ/gi, 'd')
    .toLowerCase();

type Kind = 'unit' | 'grammar' | 'word';
interface Entry {
  kind: Kind;
  key: string;
  /** Lesson the cover is drawn for */
  unit?: { titleKo: string; level: number };
  title: string;
  ko: string;
  where: string;
  to: string;
  /** What is searched: title, Korean and meaning without accents */
  hay: string;
  /** The Korean alone, so an exact word comes first */
  exact: string[];
}

const OUTLINES = new Map(LEVELS.flatMap((l) => l.units.map((u) => [u.id, { u, level: l.name }] as const)));

const LESSONS: Entry[] = LEVELS.flatMap((l) =>
  l.units.map((u) => ({
    kind: 'unit' as const,
    key: u.id,
    unit: u,
    title: u.title,
    ko: u.titleKo,
    where: `${l.name}, bài ${u.number}: ${u.description}`,
    to: paths.unit(u.id),
    hay: plain(`${u.title} ${u.titleKo} ${u.description} ${l.name} bài ${u.number}`),
    exact: [plain(u.title), u.titleKo],
  })),
);

/** Words and grammar come with the first search: a few hundred kilobytes nobody needs before */
let more: Promise<Entry[]> | null = null;
const loadMore = () =>
  (more ??= import('virtual:search-index').then(({ default: index }) => {
    const out: Entry[] = [];
    const seen = new Set<string>();
    for (const [id, vocab, grammar] of index.units) {
      const o = OUTLINES.get(id);
      if (!o) continue;
      const where = `${o.level}, bài ${o.u.number}`;
      for (const [ko, vi] of grammar) {
        out.push({ kind: 'grammar', key: `g:${id}:${ko}`, title: vi, ko, where, to: paths.unit(id), hay: plain(`${ko} ${vi}`), exact: [ko] });
      }
      for (const [ko, vi] of vocab) {
        if (seen.has(ko + vi)) continue;
        seen.add(ko + vi);
        out.push({ kind: 'word', key: `w:${id}:${ko}`, title: vi, ko, where, to: paths.unit(id), hay: plain(`${ko} ${vi}`), exact: [ko, plain(vi)] });
      }
    }
    for (const [stage, topic, n, title, words] of index.sets) {
      const where = `${stageOf(stage).name}, ${topicName(topic)}: ${title}`;
      for (const [ko, vi] of words) {
        if (seen.has(ko + vi)) continue;
        seen.add(ko + vi);
        const to = paths.words(stage, topic, n);
        out.push({
          kind: 'word',
          key: `t:${stage}:${topic}:${n}:${ko}`,
          title: vi,
          ko,
          where,
          to,
          hay: plain(`${ko} ${vi}`),
          exact: [ko, plain(vi)],
        });
      }
    }
    return out;
  }));

const LIMIT: Record<Kind, number> = { unit: 8, grammar: 8, word: 24 };
const LABEL: Record<Kind, string> = { unit: 'Bài học', grammar: 'Ngữ pháp', word: 'Từ vựng' };

export function SearchDialog({ onClose, onGo }: { onClose: () => void; onGo: (to: string) => void }) {
  const [q, setQ] = useState('');
  const [at, setAt] = useState(0);
  const [extra, setExtra] = useState<Entry[]>([]);
  const list = useRef<HTMLUListElement>(null);

  useEffect(() => {
    let open = true;
    loadMore().then(
      (e) => open && setExtra(e),
      () => {},
    );
    return () => {
      open = false;
    };
  }, []);

  const hits = useMemo(() => {
    const words = plain(q).split(/\s+/).filter(Boolean);
    if (!words.length) return [];
    const whole = words.join(' ');
    const found = [...LESSONS, ...extra].filter((e) => words.every((w) => e.hay.includes(w)));
    const rank = (e: Entry) => (e.exact.includes(whole) ? 0 : e.exact.some((x) => x.startsWith(whole)) ? 1 : 2);
    return (['unit', 'grammar', 'word'] as Kind[]).flatMap((kind) =>
      found
        .filter((e) => e.kind === kind)
        .map((e, i) => ({ e, r: rank(e), i }))
        .sort((a, b) => a.r - b.r || a.i - b.i)
        .slice(0, LIMIT[kind])
        .map(({ e }) => e),
    );
  }, [q, extra]);

  useEffect(() => setAt(0), [q]);
  useEffect(() => list.current?.querySelectorAll('button')[at]?.scrollIntoView({ block: 'nearest' }), [at]);

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') onClose();
    else if (e.key === 'ArrowDown') setAt((a) => Math.min(a + 1, hits.length - 1));
    else if (e.key === 'ArrowUp') setAt((a) => Math.max(a - 1, 0));
    else if (e.key === 'Enter' && hits[at]) onGo(hits[at].to);
    else return;
    e.preventDefault();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 sm:p-6 sm:pt-[12vh]" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Tìm kiếm"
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
            placeholder="Bài, từ hoặc ngữ pháp, ví dụ: mua sắm, 사과, 느라고"
            aria-label="Từ khóa"
            className="h-16 min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-ink-mute"
          />
          <button onClick={onClose} className="text-sm font-semibold text-ink-soft hover:text-ink">
            Đóng
          </button>
        </div>

        {hits.length > 0 ? (
          <ul ref={list} className="overflow-y-auto p-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))]">
            {hits.map((h, i) => (
              <li key={h.key}>
                {h.kind !== hits[i - 1]?.kind && (
                  <p className={`px-2.5 pb-1 text-xs font-bold uppercase tracking-wide text-ink-mute ${i ? 'pt-4' : 'pt-2'}`}>{LABEL[h.kind]}</p>
                )}
                <button
                  onClick={() => onGo(h.to)}
                  onMouseMove={() => setAt(i)}
                  className={`flex w-full items-center gap-4 rounded-2xl p-2.5 text-left ${i === at ? 'bg-ink/[0.05]' : ''}`}
                >
                  {h.unit && <Cover text={h.unit.titleKo} level={h.unit.level} cols={1} rows={1} className="h-12 w-12 shrink-0 rounded-xl" />}
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-bold">
                      {h.kind === 'unit' ? (
                        <>
                          {h.title} <span className="font-ko font-medium text-ink-mute">{h.ko}</span>
                        </>
                      ) : (
                        <>
                          <span className="font-ko">{h.ko}</span> <span className="font-medium text-ink-soft">{h.title}</span>
                        </>
                      )}
                    </span>
                    <span className="block truncate text-sm text-ink-mute">{h.where}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        ) : (
          q.trim() && <p className="px-5 py-10 text-center text-sm text-ink-mute">Không tìm thấy. Thử từ ngắn hơn nhé.</p>
        )}
      </div>
    </div>
  );
}
