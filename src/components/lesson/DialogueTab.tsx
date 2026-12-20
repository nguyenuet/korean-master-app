import { useState } from 'react';
import { Play, Square } from 'lucide-react';
import { AudioService } from '../../services/audio';
import type { Dialogue } from '../../types';
import { SpeakButton, useAudioState } from '../ui/SpeakButton';
import { DialogueBubble } from './DialogueBubble';
import { RolePlay } from './RolePlay';

export function DialogueTab({ dialogue, unitId }: { dialogue: Dialogue; unitId: string }) {
  const [showVi, setShowVi] = useState(true);
  const [role, setRole] = useState<'A' | 'B' | null>(null);
  const audio = useAudioState();

  const ids = dialogue.lines.map((_, i) => `dlg:${unitId}:${i}`);
  const at = audio.playingId ? ids.indexOf(audio.playingId) : -1;
  const playing = at >= 0;

  const playAll = () => {
    if (playing) return AudioService.stop();
    void AudioService.playSequence(dialogue.lines.map((l, i) => ({ text: l.ko, voice: dialogue.speakers[l.speaker].gender, id: ids[i] })));
  };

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
            <div className="flex items-center gap-3 rounded-full border border-line bg-surface p-1.5 pr-5 shadow-lift sm:gap-5">
              <button onClick={playAll} className="btn-primary">
                {playing ? <Square className="h-4 w-4 fill-current" /> : <Play className="h-4 w-4 fill-current" />}
                {playing ? 'Dừng' : 'Nghe cả bài'}
              </button>
              <div className="flex h-1.5 min-w-0 flex-1 gap-1" aria-hidden="true">
                {ids.map((id, i) => (
                  <span key={id} className={`flex-1 rounded-full transition-colors ${playing && i <= at ? 'bg-accent' : 'bg-ink/10'}`} />
                ))}
              </div>
              <button
                onClick={() => setShowVi((s) => !s)}
                className="min-h-[44px] whitespace-nowrap text-[15px] font-semibold text-ink-soft hover:text-ink"
              >
                {showVi ? 'Ẩn dịch' : 'Hiện dịch'}
              </button>
            </div>
          </div>

          <ol className="mt-8 space-y-6">
            {dialogue.lines.map((line, i) => (
              <DialogueBubble key={i} dialogue={dialogue} line={line} active={audio.playingId === ids[i]}>
                <div className="min-w-0 py-1">
                  <p className="font-ko text-lg font-medium leading-snug">{line.ko}</p>
                  {showVi && <p className="mt-1 text-[15px] leading-relaxed text-ink-mute">{line.vi}</p>}
                </div>
                <SpeakButton text={line.ko} id={ids[i]} voice={dialogue.speakers[line.speaker].gender} size="sm" />
              </DialogueBubble>
            ))}
          </ol>
        </>
      )}
    </div>
  );
}
