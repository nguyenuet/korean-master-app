import { useEffect, useRef, useState } from 'react';
import { ArrowRight, Eye, RotateCcw } from 'lucide-react';
import { AudioService } from '../../services/audio';
import { castDialogue } from '../../shared/voices';
import type { Dialogue } from '../../types';
import { SpeakButton, useAudioState } from '../ui/SpeakButton';
import { DialogueBubble } from './DialogueBubble';

/** The app reads the other person's lines aloud; the learner says their own from the Vietnamese, then checks */
export function RolePlay({ dialogue, unitId, role, onSwitch }: { dialogue: Dialogue; unitId: string; role: 'A' | 'B'; onSwitch: () => void }) {
  const { lines, speakers } = dialogue;
  const cast = castDialogue(speakers);
  const [at, setAt] = useState(0);
  const [seen, setSeen] = useState(false);
  const end = useRef<HTMLDivElement>(null);
  const audio = useAudioState();
  const idOf = (i: number) => `role:${unitId}:${i}`;
  const done = at >= lines.length;
  const mine = !done && lines[at].speaker === role;

  useEffect(() => {
    if (!done && !mine) void AudioService.play(lines[at].ko, { id: idOf(at), voice: cast[lines[at].speaker] });
    if (at > 0) end.current?.scrollIntoView({ block: 'end', behavior: 'smooth' });
  }, [at]);

  const go = (to: number) => {
    AudioService.stop();
    setSeen(false);
    setAt(to);
  };

  return (
    <div>
      <ol className="mt-6 space-y-6">
        {lines.slice(0, at + 1).map((line, i) => {
          const hidden = i === at && mine && !seen;
          return (
            <DialogueBubble key={i} dialogue={dialogue} line={line} active={audio.playingId === idOf(i)}>
              <div className="min-w-0 py-1 pr-3">
                {!hidden && <p className="font-ko text-lg font-medium leading-snug">{line.ko}</p>}
                <p className={hidden ? 'text-lg font-semibold leading-snug' : 'mt-1 text-[15px] leading-relaxed text-ink-mute'}>{line.vi}</p>
                {hidden && (
                  <button
                    onClick={() => setSeen(true)}
                    className="mt-2 inline-flex min-h-[44px] items-center gap-2 text-[15px] font-semibold text-accent-text"
                  >
                    <Eye className="h-[18px] w-[18px]" /> Xem tiếng Hàn
                  </button>
                )}
              </div>
              {!hidden && <SpeakButton text={line.ko} id={idOf(i)} voice={cast[line.speaker]} size="sm" />}
            </DialogueBubble>
          );
        })}
      </ol>

      <div className="sticky bottom-[var(--nav,0px)] mt-6 flex justify-center gap-2.5 bg-surface pb-[calc(0.75rem+var(--safe,0px))] pt-3">
        {done ? (
          <>
            <button onClick={() => go(0)} className="btn-quiet min-h-[52px] px-6 text-base">
              <RotateCcw className="h-4 w-4" /> Làm lại
            </button>
            <button onClick={onSwitch} className="btn-primary min-h-[52px] px-6 text-base">
              Đổi vai
            </button>
          </>
        ) : (
          <button onClick={() => go(at + 1)} className="btn-primary min-h-[52px] w-full px-8 text-base sm:w-auto">
            {mine ? 'Nói xong' : 'Tiếp'} <ArrowRight className="h-5 w-5" />
          </button>
        )}
      </div>
      <div ref={end} />
    </div>
  );
}
