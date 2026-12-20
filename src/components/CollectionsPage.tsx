import { useState } from 'react';
import { ArrowRight, Pencil, Trash2 } from 'lucide-react';
import { collections, exerciseKey, findExercises, findWords, isWord, keysOf, outlineOf, unitIdOf, useCollections } from '../services/collections';
import { shuffleRandom } from '../services/exam';
import { progressStore } from '../services/progress';
import { useUnits } from '../services/useUnits';
import { MAX_NAME, type Collection } from '../shared/collections';
import { LEVELS } from '../data/curriculum';
import type { Exercise } from '../types';
import { Loading } from './Loading';
import { PracticeTab } from './PracticeTab';
import { SaveButton, collectionCount } from './SaveButton';
import { AudioSpeed } from './SpeakButton';
import { VocabTab } from './VocabTab';

const ROUND = 30;

const KIND: Record<Exercise['type'], string> = {
  fill: 'Điền từ',
  match: 'Nối cặp',
  reading: 'Đọc hiểu',
  'listen-choice': 'Nghe chọn đáp án',
  'listen-order': 'Nghe xếp câu',
};

/** What the question is about, without giving its answer away */
function preview(e: Exercise): string {
  if (e.type === 'fill') return e.sentence.replace(/_{3,}/g, '＿＿');
  if (e.type === 'match') return e.pairs.map((p) => p.ko).join(', ');
  if (e.type === 'reading') return e.passage;
  if (e.type === 'listen-order') return e.translation;
  return e.prompt;
}

export function CollectionsPage({ onGo }: { onGo: (to: string) => void }) {
  const list = useCollections();
  const [name, setName] = useState('');

  return (
    <div className="mx-auto max-w-4xl">
      <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl">Bộ sưu tập</h1>
      <p className="mt-2 text-lg text-ink-soft">
        {list.length ? 'Chọn một bộ để ôn lại.' : 'Gom từ vựng và câu bài tập bạn muốn ôn vào từng bộ riêng.'}
      </p>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (name.trim()) onGo(`bo-${collections.create(name)}`);
        }}
        className="mt-6 flex max-w-lg gap-2"
      >
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={MAX_NAME}
          placeholder="Tên bộ mới, ví dụ: Từ hay quên"
          aria-label="Tên bộ sưu tập mới"
          className="h-12 min-w-0 flex-1 rounded-2xl border border-line bg-canvas px-4 text-base outline-none focus:border-accent"
        />
        <button type="submit" disabled={!name.trim()} className="btn-primary h-12">
          Tạo bộ
        </button>
      </form>

      {list.length > 0 && (
        <ul className="mt-8 divide-y divide-line border-y border-line">
          {list.map((c) => (
            <li key={c.id}>
              <button onClick={() => onGo(`bo-${c.id}`)} className="group flex min-h-[76px] w-full items-center gap-4 py-3 text-left">
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-lg font-bold group-hover:text-accent-text">{c.name}</span>
                  <span className="block text-sm text-ink-mute">{collectionCount(c)}</span>
                </span>
                <ArrowRight className="h-5 w-5 shrink-0 text-ink-mute transition-transform group-hover:translate-x-1" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function CollectionPage({ collection, onGo }: { collection: Collection; onGo: (to: string) => void }) {
  const keys = keysOf(collection);
  const { units, failed } = useUnits(keys.map(unitIdOf));
  const wordKeys = keys.filter(isWord);
  const questionKeys = keys.filter((k) => !isWord(k));
  const [tab, setTab] = useState<'words' | 'questions'>(wordKeys.length || !questionKeys.length ? 'words' : 'questions');
  const [round, setRound] = useState<{ no: number; exercises: Exercise[] } | null>(null);

  if (!units) return <Loading failed={failed} what="bộ sưu tập" />;

  const words = findWords(wordKeys, units);
  const questions = findExercises(questionKeys, units);

  const start = () => {
    if (!questions.length) return setRound(null);
    setRound((r) => ({ no: (r?.no ?? 0) + 1, exercises: shuffleRandom(questions).slice(0, ROUND) }));
    window.scrollTo({ top: 0 });
  };

  if (round) {
    return (
      <div className="mx-auto max-w-4xl">
        <div className="mb-5 flex items-center justify-between gap-4">
          <h1 className="min-w-0 truncate text-2xl font-extrabold tracking-tight sm:text-3xl">{collection.name}</h1>
          <AudioSpeed />
        </div>
        <PracticeTab
          key={round.no}
          exercises={round.exercises}
          onSubmit={() => progressStore.markStudied()}
          texts={{ pass: 'Xong lượt ôn', fail: 'Xong lượt ôn', need: 'Bấm vào câu sai để xem đáp án và giải thích.' }}
          showSource
          restart={{ label: 'Ôn lượt nữa', run: start }}
          back={{ label: 'Về bộ sưu tập', run: () => setRound(null) }}
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl">
      <Title collection={collection} onRemoved={() => onGo('bo-suu-tap')} />

      <div className="mt-6 border-b border-line">
        <div className="flex gap-8" role="tablist" aria-label="Nội dung bộ sưu tập">
          {(
            [
              ['words', `Từ vựng (${words.length})`],
              ['questions', `Bài tập (${questions.length})`],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              role="tab"
              aria-selected={tab === id}
              onClick={() => setTab(id)}
              className={`-mb-px min-h-[52px] border-b-[3px] text-base font-bold ${tab === id ? 'border-accent text-ink' : 'border-transparent text-ink-mute hover:text-ink'}`}
            >
              {label}
            </button>
          ))}
          <div className="ml-auto hidden items-center sm:flex">
            <AudioSpeed />
          </div>
        </div>
      </div>

      <div className="pt-6" role="tabpanel">
        {tab === 'words' &&
          (words.length ? (
            <VocabTab words={words} within={collection.id} />
          ) : (
            <Empty text="Chưa có từ nào. Mở tab Từ vựng của một bài rồi bấm biểu tượng lưu cạnh từ." onGo={onGo} />
          ))}

        {tab === 'questions' &&
          (questions.length ? (
            <>
              <div className="mb-5 flex flex-wrap items-center gap-x-5 gap-y-2">
                <button onClick={start} className="btn-primary min-h-[52px] px-7 text-base">
                  Làm bài <ArrowRight className="h-5 w-5" />
                </button>
                {questions.length > ROUND && <p className="text-sm text-ink-mute">Mỗi lượt lấy ngẫu nhiên {ROUND} câu.</p>}
              </div>
              <ul className="divide-y divide-line border-y border-line">
                {questions.map((e) => {
                  const u = outlineOf(exerciseKey(e.id))!;
                  return (
                    <li key={e.id} className="flex items-center gap-3 py-3.5">
                      <div className="min-w-0 flex-1">
                        <p className="line-clamp-2 font-ko text-[17px] font-medium leading-relaxed">{preview(e)}</p>
                        <p className="mt-0.5 text-sm text-ink-mute">
                          {KIND[e.type]}, {LEVELS[u.level - 1].name} bài {u.number}
                        </p>
                      </div>
                      <SaveButton itemKey={exerciseKey(e.id)} within={collection.id} />
                    </li>
                  );
                })}
              </ul>
            </>
          ) : (
            <Empty text="Chưa có câu nào. Khi làm Luyện tập, bấm Lưu câu ở câu bạn muốn ôn lại." onGo={onGo} />
          ))}
      </div>
    </div>
  );
}

function Empty({ text, onGo }: { text: string; onGo: (to: string) => void }) {
  return (
    <div className="rounded-3xl bg-canvas px-6 py-14 text-center">
      <p className="mx-auto max-w-sm text-base leading-relaxed text-ink-soft">{text}</p>
      <button onClick={() => onGo('')} className="btn-quiet mt-5">
        Chọn bài học
      </button>
    </div>
  );
}

function Title({ collection, onRemoved }: { collection: Collection; onRemoved: () => void }) {
  const [mode, setMode] = useState<'view' | 'rename' | 'remove'>('view');
  const [name, setName] = useState(collection.name);

  if (mode === 'rename')
    return (
      <form
        onSubmit={(e) => {
          e.preventDefault();
          collections.rename(collection.id, name);
          setMode('view');
        }}
        className="flex flex-wrap gap-2"
      >
        <input
          autoFocus
          value={name}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => e.key === 'Escape' && setMode('view')}
          maxLength={MAX_NAME}
          aria-label="Tên bộ sưu tập"
          className="h-14 min-w-0 flex-1 basis-60 rounded-2xl border border-line bg-canvas px-4 text-2xl font-extrabold outline-none focus:border-accent"
        />
        <button type="submit" disabled={!name.trim()} className="btn-primary h-14">
          Lưu tên
        </button>
      </form>
    );

  return (
    <>
      <div className="flex items-start gap-1">
        <h1 className="min-w-0 flex-1 text-3xl font-extrabold leading-tight tracking-tight sm:text-[44px]">{collection.name}</h1>
        <button
          onClick={() => {
            setName(collection.name);
            setMode('rename');
          }}
          className="icon-btn"
          aria-label="Đổi tên bộ sưu tập"
          title="Đổi tên"
        >
          <Pencil className="h-5 w-5" />
        </button>
        <button onClick={() => setMode('remove')} className="icon-btn" aria-label="Xóa bộ sưu tập" title="Xóa bộ">
          <Trash2 className="h-5 w-5" />
        </button>
      </div>
      {mode === 'remove' && (
        <div role="alert" className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-3xl bg-bad-soft p-4 pl-6">
          <p className="text-sm font-medium">Xóa bộ này? Bài học gốc vẫn giữ nguyên.</p>
          <div className="flex gap-2">
            <button onClick={() => setMode('view')} className="btn-quiet">
              Giữ lại
            </button>
            <button
              onClick={() => {
                collections.remove(collection.id);
                onRemoved();
              }}
              className="btn bg-bad text-white hover:bg-bad/85"
            >
              Xóa bộ
            </button>
          </div>
        </div>
      )}
    </>
  );
}
