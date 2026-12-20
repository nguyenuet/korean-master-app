import { ArrowRight, Check } from 'lucide-react';
import { stageOf, topicName } from '../../data/topics';
import { useProgress } from '../../services/progress';
import { TopicIcon } from './TopicIcon';

interface Lesson {
  /** Key in the learner's progress */
  id: string;
  title: string;
  /** Second line, in Korean */
  ko: string;
  open: () => void;
}

/** Second step of dictation and vocabulary: the lessons of a topic */
export function LessonList({ stage, topic, lessons }: { stage: number; topic: string; lessons: Lesson[] }) {
  const { progress } = useProgress();
  return (
    <div className="mx-auto max-w-3xl">
      <div className="flex items-center gap-4">
        <TopicIcon topic={topic} />
        <div className="min-w-0">
          <p className="text-[15px] font-semibold text-accent-text">{stageOf(stage).name}</p>
          <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{topicName(topic)}</h1>
        </div>
      </div>
      <ol className="mt-8 divide-y divide-line border-y border-line">
        {lessons.map((l, i) => {
          const result = progress.units[l.id];
          return (
            <li key={l.id}>
              <button onClick={l.open} className="group flex min-h-[80px] w-full items-center gap-4 py-3.5 text-left">
                <span
                  className={`grid h-11 w-11 shrink-0 place-items-center rounded-full text-base font-bold tabular-nums ${
                    result?.completed ? 'bg-good text-white' : 'bg-canvas text-ink-soft'
                  }`}
                >
                  {result?.completed ? <Check className="h-5 w-5" strokeWidth={3} aria-label="Đã hoàn thành" /> : i + 1}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[17px] font-bold leading-snug">{l.title}</span>
                  <span className="mt-0.5 block truncate font-ko text-sm text-ink-mute">{l.ko}</span>
                </span>
                {result && <span className="text-sm font-semibold tabular-nums text-ink-mute">{result.best_score}%</span>}
                <ArrowRight className="h-5 w-5 shrink-0 text-ink-mute transition-transform group-hover:translate-x-1" />
              </button>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
