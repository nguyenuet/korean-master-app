import { useState } from 'react';
import { ArrowRight, Check } from 'lucide-react';
import { Practice } from '../components/practice/Practice';
import { Cover } from '../components/ui/Cover';
import { Loading } from '../components/ui/Loading';
import { AudioSpeed } from '../components/ui/SpeakButton';
import { LEVELS } from '../data/curriculum';
import { examPassed, type Answer } from '../lib/grading';
import { paths } from '../routes';
import { EXAM_SIZE, buildExam, clearDraft, examId, loadDraft, saveDraft } from '../services/exam';
import { progressStore, useProgress } from '../services/progress';
import { useUnits } from '../services/useUnits';
import type { Exercise, Level } from '../types';

export function ExamPage({ level, onGo }: { level: Level; onGo: (to: string) => void }) {
  const { progress } = useProgress();
  const { units, failed } = useUnits(level.units.map((u) => u.id));
  const [paper, setPaper] = useState<{ no: number; exercises: Exercise[]; answers: Record<number, Answer> } | null>(null);

  if (!units) return <Loading failed={failed} what="bài kiểm tra" />;

  const start = () => {
    const exercises = buildExam(units);
    saveDraft(level.id, { ids: exercises.map((e) => e.id), answers: {} });
    setPaper((p) => ({ no: (p?.no ?? 0) + 1, exercises, answers: {} }));
    window.scrollTo({ top: 0 });
  };

  if (paper) {
    const next = LEVELS[level.id];
    return (
      <div className="mx-auto max-w-4xl">
        <div className="mb-5 flex items-center justify-between gap-4">
          <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">Kiểm tra {level.name}</h1>
          <AudioSpeed />
        </div>
        <Practice
          key={paper.no}
          exercises={paper.exercises}
          initialAnswers={paper.answers}
          onAnswers={(answers) => saveDraft(level.id, { ids: paper.exercises.map((e) => e.id), answers })}
          onSubmit={(score, passed) => {
            clearDraft(level.id);
            progressStore.completeUnit(examId(level.id), score, passed);
          }}
          texts={{ pass: `Đạt ${level.name}`, fail: 'Chưa đạt', need: 'Cần đúng trên 80%.' }}
          isPass={examPassed}
          showSource
          restart={{ label: 'Làm đề mới', run: start }}
          back={{ label: `Về ${level.name}`, run: () => onGo(paths.level(level.id)) }}
          next={next && { label: `Lên ${next.name}`, run: () => onGo(paths.level(next.id)) }}
        />
      </div>
    );
  }

  const draft = loadDraft(level.id);
  const byId = new Map(units.flatMap((u) => u.exercises.map((e) => [e.id, e] as const)));
  const saved = draft?.ids.flatMap((id) => byId.get(id) ?? []) ?? [];
  const canResume = saved.length === EXAM_SIZE && Object.keys(draft!.answers).length > 0;
  const passed = examPassed(progress.units[examId(level.id)]?.best_score);

  return (
    <div className="mx-auto grid max-w-4xl items-center gap-8 md:grid-cols-2 md:pt-10">
      <Cover text="종합시험" level={level.id} cols={4} rows={2} className="aspect-[2/1] w-full rounded-[28px]" />
      <div>
        {passed && (
          <p className="mb-3 inline-flex items-center gap-1 rounded-full bg-good-soft px-2.5 py-0.5 text-[13px] font-semibold text-good">
            <Check className="h-3.5 w-3.5" strokeWidth={3.5} /> Đã đạt
          </p>
        )}
        <h1 className="text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl">Kiểm tra {level.name}</h1>
        <div className="mt-8 flex flex-wrap gap-2.5">
          {canResume && (
            <button
              onClick={() => setPaper({ no: 1, exercises: saved, answers: draft!.answers })}
              className="btn-primary min-h-[52px] px-7 text-base"
            >
              Làm tiếp <ArrowRight className="h-5 w-5" />
            </button>
          )}
          <button onClick={start} className={`${canResume ? 'btn-quiet' : 'btn-primary'} min-h-[52px] px-7 text-base`}>
            {canResume ? 'Làm đề mới' : 'Bắt đầu'} {!canResume && <ArrowRight className="h-5 w-5" />}
          </button>
        </div>
      </div>
    </div>
  );
}
