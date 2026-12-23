import type { ReactNode } from 'react';
import { Play, Square } from 'lucide-react';
import { plainText } from '../../lib/marks';
import { AudioService } from '../../services/audio';
import { castDialogue } from '../../shared/voices';
import type { Dialogue } from '../../types';
import { useAudioState } from '../ui/SpeakButton';

interface Props {
  dialogue: Pick<Dialogue, 'speakers' | 'lines'>;
  /** Sound ids of the single lines */
  ids: string[];
  children?: ReactNode;
}

/** Plays a whole conversation */
export function DialoguePlayer({ dialogue, ids, children }: Props) {
  const audio = useAudioState();
  const at = audio.playingId ? ids.indexOf(audio.playingId) : -1;
  const playing = at >= 0;

  const cast = castDialogue(dialogue.speakers);

  const toggle = () => {
    if (playing) return AudioService.stop();
    void AudioService.playSequence(dialogue.lines.map((l, i) => ({ text: plainText(l.ko), voice: cast[l.speaker], id: ids[i] })));
  };

  return (
    <div className="flex items-center gap-3 rounded-full border border-line bg-surface p-1.5 pr-5 shadow-lift sm:gap-5">
      <button onClick={toggle} className="btn-primary">
        {playing ? <Square className="h-4 w-4 fill-current" /> : <Play className="h-4 w-4 fill-current" />}
        {playing ? 'Dừng' : 'Nghe cả bài'}
      </button>
      <div className="flex h-1.5 min-w-0 flex-1 gap-1" aria-hidden="true">
        {ids.map((id, i) => (
          <span key={id} className={`flex-1 rounded-full transition-colors ${playing && i <= at ? 'bg-accent' : 'bg-ink/10'}`} />
        ))}
      </div>
      {children}
    </div>
  );
}
