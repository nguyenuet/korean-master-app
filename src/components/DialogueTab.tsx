import { useState } from 'react';
import { Play, Square } from 'lucide-react';
import type { Dialogue } from '../types';
import { AudioService } from '../services/audio';
import { SpeakButton, useAudioState } from './SpeakButton';

export function DialogueTab({ dialogue, unitId }: { dialogue: Dialogue; unitId: string }) {
  const [showVi, setShowVi] = useState(true);
  const audio = useAudioState();

  const seqIds = dialogue.lines.map((_, i) => `dlg:${unitId}:${i}`);
  const isPlayingAll = audio.playingId !== null && seqIds.includes(audio.playingId);

  const playAll = () => {
    if (isPlayingAll) {
      AudioService.stop();
      return;
    }
    void AudioService.playSequence(
      dialogue.lines.map((l, i) => ({
        text: l.ko,
        voice: dialogue.speakers[l.speaker].gender,
        id: `dlg:${unitId}:${i}`,
      })),
    );
  };

  return (
    <div>
      <h2 className="text-xl font-bold tracking-tight">{dialogue.title}</h2>
      <p className="mt-1 text-base text-ink-soft">{dialogue.context}</p>

      <div className="mt-4 flex flex-wrap items-center gap-2.5">
        <button onClick={playAll} className="btn-primary">
          {isPlayingAll ? <Square className="h-4 w-4 fill-current" /> : <Play className="h-4 w-4 fill-current" />}
          {isPlayingAll ? 'Dừng' : 'Nghe cả bài'}
        </button>
        <button onClick={() => setShowVi((s) => !s)} className="btn-quiet">
          {showVi ? 'Ẩn tiếng Việt' : 'Hiện tiếng Việt'}
        </button>
      </div>

      <ol className="mt-7 space-y-5">
        {dialogue.lines.map((line, i) => {
          const isA = line.speaker === 'A';
          const sp = dialogue.speakers[line.speaker];
          const lineId = `dlg:${unitId}:${i}`;
          const active = audio.playingId === lineId;
          const sameAsPrev = i > 0 && dialogue.lines[i - 1].speaker === line.speaker;

          return (
            <li key={i} className={`flex flex-col ${isA ? 'items-start' : 'items-end'}`}>
              {!sameAsPrev && (
                <div className="mb-1.5 px-1 text-sm text-ink-mute">
                  <span className="font-medium text-ink-soft">{sp.name}</span> <span className="font-ko">{sp.nameKo}</span>
                </div>
              )}
              <div
                className={`flex max-w-[92%] items-start gap-2 rounded-2xl border py-3 pl-4 pr-2 transition-colors sm:max-w-[80%] ${
                  isA ? 'rounded-tl-md bg-white' : 'rounded-tr-md bg-brand-100/70'
                } ${active ? 'border-brand-500' : isA ? 'border-line' : 'border-brand-100'}`}
              >
                <div className="min-w-0 py-0.5">
                  <p className="font-ko text-lg font-medium leading-snug">{line.ko}</p>
                  {showVi && <p className="mt-1 text-sm text-ink-soft">{line.vi}</p>}
                </div>
                <SpeakButton text={line.ko} id={lineId} voice={sp.gender} size="sm" />
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
