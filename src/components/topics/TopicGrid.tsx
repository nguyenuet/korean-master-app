import { Check } from 'lucide-react';
import { STAGES, TOPIC_GROUPS } from '../../data/topics';
import { useProgress } from '../../services/progress';
import { TopicIcon } from './TopicIcon';

interface Props {
  title: string;
  stage: number;
  /** Every lesson of the stage; `id` is its key in the learner's progress */
  lessons: { id: string; topic: string }[];
  onStage: (stage: number) => void;
  onTopic: (topic: string) => void;
}

/** First step of dictation and vocabulary: pick a stage, then a topic */
export function TopicGrid({ title, stage, lessons, onStage, onTopic }: Props) {
  const { progress } = useProgress();
  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-5">
        <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl">{title}</h1>
        <div className="seg" role="group" aria-label="Cấp độ">
          {STAGES.map((s) => (
            <button key={s.id} aria-pressed={s.id === stage} onClick={() => onStage(s.id)}>
              {s.name}
            </button>
          ))}
        </div>
      </div>

      {TOPIC_GROUPS.map((group) => (
        <section key={group.title} className="mt-10">
          <h2 className="text-2xl font-extrabold tracking-tight">{group.title}</h2>
          <ul className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
            {group.topics.map((t) => {
              const all = lessons.filter((l) => l.topic === t.id);
              const done = all.filter((l) => progress.units[l.id]?.completed).length;
              return (
                <li key={t.id}>
                  <button
                    onClick={() => onTopic(t.id)}
                    className="flex h-full w-full flex-col items-start gap-4 rounded-3xl border border-line bg-raised p-4 text-left transition hover:-translate-y-0.5 hover:shadow-lift"
                  >
                    <span className="flex w-full items-start justify-between">
                      <TopicIcon topic={t.id} />
                      {done > 0 && done === all.length && (
                        <span className="grid h-7 w-7 place-items-center rounded-full bg-good text-white">
                          <Check className="h-4 w-4" strokeWidth={3.5} aria-label="Đã hoàn thành" />
                        </span>
                      )}
                    </span>
                    <span>
                      <span className="block text-balance text-[17px] font-bold leading-snug">{t.name}</span>
                      <span className="mt-0.5 block text-[15px] tabular-nums text-ink-mute">{done ? `${done}/${all.length}` : all.length} bài</span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}
