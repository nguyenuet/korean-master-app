import { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { VocabTab } from '../components/lesson/VocabTab';
import { Practice } from '../components/practice/Practice';
import { LessonList } from '../components/topics/LessonList';
import { TopicGrid } from '../components/topics/TopicGrid';
import { Loading } from '../components/ui/Loading';
import { AudioSpeed } from '../components/ui/SpeakButton';
import { stageOf, topicName } from '../data/topics';
import { loadWordSets, wordQuiz, type WordSet } from '../data/words';
import { paths } from '../routes';
import { AudioService } from '../services/audio';
import { vocabKey } from '../services/collections';
import { progressStore } from '../services/progress';
import { useLoaded } from '../services/useUnits';
import type { Exercise } from '../types';

interface Props {
  stage: number;
  topic?: string;
  number?: number;
  onGo: (to: string) => void;
}

/** Topics of a stage, the word sets of a topic, or one set */
export function WordsPage({ stage, topic, number, onGo }: Props) {
  const { items, failed } = useLoaded([String(stage)], (id) => loadWordSets(Number(id)));
  if (!items) return <Loading failed={failed} what="từ vựng" />;

  const sets = items[0];
  if (!topic) {
    return (
      <TopicGrid title="Từ vựng" stage={stage} lessons={sets} onStage={(s) => onGo(paths.words(s))} onTopic={(t) => onGo(paths.words(stage, t))} />
    );
  }
  const inTopic = sets.filter((s) => s.topic === topic);
  const set = number ? inTopic[number - 1] : undefined;
  if (!set || !number) {
    const lessons = inTopic.map((s, i) => ({
      id: s.id,
      title: s.title,
      ko: s.vocab.map((v) => v.ko).join(', '),
      open: () => onGo(paths.words(stage, topic, i + 1)),
    }));
    return <LessonList stage={stage} topic={topic} lessons={lessons} />;
  }
  return (
    <SetLesson
      set={set}
      stage={stage}
      topicWords={inTopic.flatMap((s) => s.vocab)}
      onNext={number < inTopic.length ? () => onGo(paths.words(stage, topic, number + 1)) : undefined}
      onList={() => onGo(paths.words(stage, topic))}
    />
  );
}

interface SetProps {
  set: WordSet;
  stage: number;
  topicWords: WordSet['vocab'];
  onNext?: () => void;
  onList: () => void;
}

function SetLesson({ set, stage, topicWords, onNext, onList }: SetProps) {
  const [quiz, setQuiz] = useState<{ no: number; exercises: Exercise[] } | null>(null);
  const start = () => {
    AudioService.stop();
    setQuiz((q) => ({ no: (q?.no ?? 0) + 1, exercises: wordQuiz(set.vocab, topicWords) }));
    window.scrollTo({ top: 0 });
  };

  return (
    <div className={quiz ? 'mx-auto max-w-4xl' : 'mx-auto max-w-5xl'}>
      <div className="mb-6 flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-[15px] font-semibold text-accent-text">
            {stageOf(stage).name}, {topicName(set.topic)}
          </p>
          <h1 className="mt-1 text-3xl font-extrabold tracking-tight sm:text-4xl">{set.title}</h1>
        </div>
        <AudioSpeed />
      </div>

      {quiz ? (
        <Practice
          key={quiz.no}
          exercises={quiz.exercises}
          savable={false}
          onSubmit={(score, passed) => progressStore.completeUnit(set.id, score, passed)}
          texts={{ pass: 'Thuộc từ rồi', fail: 'Xem lại từ nhé' }}
          restart={{ label: 'Làm lại', run: start }}
          back={{ label: 'Về danh sách từ', run: () => setQuiz(null) }}
          next={onNext ? { label: 'Bài tiếp', run: onNext } : { label: 'Về chủ đề', run: onList }}
        />
      ) : (
        <>
          <VocabTab words={set.vocab.map((vocab) => ({ key: vocabKey(set.id, vocab.ko), vocab }))} />
          <div className="mt-8 flex justify-center">
            <button onClick={start} className="btn-primary min-h-[52px] w-full px-8 text-base sm:w-auto">
              Luyện tập <ArrowRight className="h-5 w-5" />
            </button>
          </div>
        </>
      )}
    </div>
  );
}
