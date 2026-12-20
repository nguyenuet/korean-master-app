import { useState } from 'react';
import { Play, Square } from 'lucide-react';
import { AudioService } from '../../services/audio';
import type { Dialogue } from '../../types';
import { SpeakButton, useAudioState } from '../ui/SpeakButton';

export function DialogueTab({ dialogue, unitId }: { dialogue: Dialogue; unitId: string }) {
  const [showVi, setShowVi] = useState(true);
  const audio = useAudioState();

  const ids = dialogue.lines.map((_, i) => `dlg:${unitId}:${i}`);
  const at = audio.playingId ? ids.indexOf(audio.playingId) : -1;
  const playing = at >= 0;

  const playAll = () => {
    if (playing) return AudioService.stop();
    void AudioService.playSequence(dialogue.lines.map((l, i) => ({ text: l.ko, voice: dialogue.speakers[l.speaker].gender, id: ids[i] })));
  };

  return (
    <div>
      <h2 className="text-2xl font-extrabold tracking-tight">{dialogue.title}</h2>
      <p className="mt-1.5 max-w-[68ch] text-base leading-relaxed text-ink-soft">{dialogue.context}</p>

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
        {dialogue.lines.map((line, i) => {
          const isA = line.speaker === 'A';
          const sp = dialogue.speakers[line.speaker];
          const active = audio.playingId === ids[i];
          return (
            <li key={i} className={`flex gap-3 ${isA ? '' : 'flex-row-reverse'}`}>
              <span
                aria-hidden="true"
                className={`mt-7 grid h-11 w-11 shrink-0 place-items-center rounded-full font-ko text-lg font-bold ${
                  isA ? 'bg-ink text-surface' : 'bg-accent-soft text-accent-text'
                }`}
              >
                {sp.nameKo[0]}
              </span>
              <div className={`flex min-w-0 max-w-[85%] flex-col sm:max-w-[75%] ${isA ? 'items-start' : 'items-end'}`}>
                <p className="mb-1 px-1 text-sm text-ink-mute">
                  <span className="font-semibold text-ink-soft">{sp.name}</span> <span className="font-ko">{sp.nameKo}</span>
                </p>
                <div
                  className={`flex items-start gap-1 rounded-3xl py-3 pl-5 pr-2 ring-2 transition-shadow ${
                    isA ? 'rounded-tl-lg bg-canvas' : 'rounded-tr-lg bg-accent-soft'
                  } ${active ? 'ring-accent' : 'ring-transparent'}`}
                >
                  <div className="min-w-0 py-1">
                    <p className="font-ko text-lg font-medium leading-snug">{line.ko}</p>
                    {showVi && <p className="mt-1 text-[15px] leading-relaxed text-ink-mute">{line.vi}</p>}
                  </div>
                  <SpeakButton text={line.ko} id={ids[i]} voice={sp.gender} size="sm" />
                </div>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
