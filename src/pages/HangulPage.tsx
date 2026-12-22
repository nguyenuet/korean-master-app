import { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { Practice } from '../components/practice/Practice';
import { AudioSpeed, SpeakButton, useAudioState } from '../components/ui/SpeakButton';
import { BLOCKS, FINALS, GROUPS, hangulQuiz, type Letter } from '../data/hangul';
import { paths } from '../routes';
import { AudioService } from '../services/audio';
import { progressStore } from '../services/progress';
import type { Exercise } from '../types';

const heading = 'text-2xl font-extrabold tracking-tight';

/** The alphabet, for learners who cannot read Korean yet */
export function HangulPage({ onGo }: { onGo: (to: string) => void }) {
  const [quiz, setQuiz] = useState<{ no: number; exercises: Exercise[] } | null>(null);
  const start = () => {
    AudioService.stop();
    setQuiz((q) => ({ no: (q?.no ?? 0) + 1, exercises: hangulQuiz() }));
    window.scrollTo({ top: 0 });
  };

  if (quiz) {
    return (
      <div className="mx-auto max-w-4xl">
        <div className="mb-5 flex items-center justify-between gap-4">
          <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">Luyện đọc Hangul</h1>
          <AudioSpeed />
        </div>
        <Practice
          key={quiz.no}
          exercises={quiz.exercises}
          savable={false}
          onSubmit={(_, passed) => passed && progressStore.markStudied()}
          texts={{ pass: 'Đọc tốt rồi', fail: 'Xem lại bảng chữ nhé' }}
          restart={{ label: 'Làm lượt mới', run: start }}
          back={{ label: 'Về bảng chữ', run: () => setQuiz(null) }}
          next={{ label: 'Vào bài 1', run: () => onGo(paths.unit('s1-u1')) }}
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-12">
      <div className="flex items-end justify-between gap-4">
        <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl">Bảng chữ Hangul</h1>
        <span className="hidden sm:block">
          <AudioSpeed />
        </span>
      </div>

      {GROUPS.map((g) => (
        <section key={g.title}>
          <h2 className={heading}>{g.title}</h2>
          {g.note && <p className="mt-1.5 text-base text-ink-soft">{g.note}</p>}
          <div className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-5 sm:gap-3">
            {g.letters.map((l) => (
              <LetterTile key={l.ko} letter={l} />
            ))}
          </div>
        </section>
      ))}

      <section>
        <h2 className={heading}>Ghép thành âm tiết</h2>
        <ul className="mt-4 divide-y divide-line border-y border-line">
          {BLOCKS.map((b) => (
            <li key={b.ko} className="flex flex-wrap items-center gap-x-5 gap-y-1 py-4">
              <span className="w-36 whitespace-nowrap font-ko text-xl text-ink-soft sm:w-44">{b.parts.join(' + ')}</span>
              <span className="font-ko text-4xl font-extrabold">{b.ko}</span>
              <span className="text-base text-ink-mute">{b.roman}</span>
              <span className="ml-auto">
                <SpeakButton text={b.ko} id={`hb:${b.ko}`} size="sm" />
              </span>
              <span className="w-full text-[15px] sm:order-none">{b.rule}</span>
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h2 className={heading}>Phụ âm cuối</h2>
        <p className="mt-1.5 text-base text-ink-soft">Viết nhiều chữ khác nhau nhưng chỉ đọc thành 7 âm.</p>
        <ul className="mt-4 divide-y divide-line border-y border-line">
          {FINALS.map((f) => (
            <li key={f.sound} className="flex items-center gap-4 py-3.5">
              <div className="min-w-0 flex-1 sm:flex sm:items-baseline sm:gap-6">
                <p className="font-ko text-xl font-bold sm:w-56">{f.letters}</p>
                <p className="text-base text-ink-soft">đọc là “{f.hint}”</p>
              </div>
              <div className="text-right">
                <p className="font-ko text-xl font-bold">
                  {f.word} <span className="font-sans text-sm font-medium text-ink-mute">{f.roman}</span>
                </p>
                <p className="text-sm text-ink-soft">{f.vi}</p>
              </div>
              <SpeakButton text={f.word} id={`hf:${f.word}`} size="sm" />
            </li>
          ))}
        </ul>
      </section>

      <button onClick={start} className="btn-primary min-h-[56px] w-full px-8 text-base sm:w-auto">
        Luyện đọc <ArrowRight className="h-5 w-5" />
      </button>
    </div>
  );
}

function LetterTile({ letter: l }: { letter: Letter }) {
  const id = `hl:${l.ko}`;
  const playing = useAudioState().playingId === id;
  return (
    <button
      onClick={() => (playing ? AudioService.stop() : void AudioService.play(l.say, { id }))}
      aria-label={`Nghe chữ ${l.ko}`}
      className={`flex min-h-[124px] flex-col items-center justify-center rounded-2xl border-2 px-2 py-4 text-center transition-colors ${
        playing ? 'border-accent bg-accent-soft' : 'border-transparent bg-canvas hover:border-ink/15'
      }`}
    >
      <span className="font-ko text-4xl font-extrabold leading-none">{l.ko}</span>
      <span className="mt-2.5 text-[15px] font-bold text-accent-text">{l.roman}</span>
      {l.hint !== l.roman && <span className="mt-0.5 text-[13px] leading-snug text-ink-soft">{l.hint}</span>}
    </button>
  );
}
