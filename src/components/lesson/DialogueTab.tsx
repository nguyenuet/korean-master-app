import { useState } from 'react';
import { AudioService } from '../../services/audio';
import { castDialogue } from '../../shared/voices';
import type { Dialogue } from '../../types';
import { SpeakButton, useAudioState } from '../ui/SpeakButton';
import { DialogueBubble } from './DialogueBubble';
import { DialoguePlayer } from './DialoguePlayer';
import { RolePlay } from './RolePlay';

export function DialogueTab({ dialogue, unitId }: { dialogue: Dialogue; unitId: string }) {
  const [showVi, setShowVi] = useState(true);
  const [role, setRole] = useState<'A' | 'B' | null>(null);
  const audio = useAudioState();

  const cast = castDialogue(dialogue.speakers);
  const ids = dialogue.lines.map((_, i) => `dlg:${unitId}:${i}`);

  const choose = (next: 'A' | 'B' | null) => {
    AudioService.stop();
    setRole(next);
  };

  return (
    <div>
      <h2 className="text-2xl font-extrabold tracking-tight">{dialogue.title}</h2>
      <p className="mt-1.5 max-w-[68ch] text-base leading-relaxed text-ink-soft">{dialogue.context}</p>

      <div className="-mx-4 mt-5 overflow-x-auto px-4 sm:mx-0 sm:px-0">
        <div className="seg" role="group" aria-label="Cách luyện hội thoại">
          <button aria-pressed={!role} onClick={() => choose(null)}>
            Nghe
          </button>
          {(['A', 'B'] as const).map((who) => (
            <button key={who} aria-pressed={role === who} onClick={() => choose(who)}>
              Đóng vai {dialogue.speakers[who].name}
            </button>
          ))}
        </div>
      </div>

      {role ? (
        <RolePlay key={role} dialogue={dialogue} unitId={unitId} role={role} onSwitch={() => choose(role === 'A' ? 'B' : 'A')} />
      ) : (
        <>
          {/* Player: stays in reach while the conversation scrolls */}
          <div className="sticky top-[7.5rem] z-[5] -mx-4 mt-4 bg-surface px-4 py-2 sm:mx-0 sm:px-0">
            <DialoguePlayer dialogue={dialogue} ids={ids}>
              <button
                onClick={() => setShowVi((s) => !s)}
                className="min-h-[44px] whitespace-nowrap text-[15px] font-semibold text-ink-soft hover:text-ink"
              >
                {showVi ? 'Ẩn dịch' : 'Hiện dịch'}
              </button>
            </DialoguePlayer>
          </div>

          <ol className="mt-8 space-y-6">
            {dialogue.lines.map((line, i) => (
              <DialogueBubble key={i} dialogue={dialogue} line={line} active={audio.playingId === ids[i]}>
                <div className="min-w-0 py-1">
                  <p className="font-ko text-lg font-medium leading-snug">{line.ko}</p>
                  {showVi && <p className="mt-1 text-[15px] leading-relaxed text-ink-mute">{line.vi}</p>}
                </div>
                <SpeakButton text={line.ko} id={ids[i]} voice={cast[line.speaker]} size="sm" />
              </DialogueBubble>
            ))}
          </ol>
        </>
      )}
    </div>
  );
}
