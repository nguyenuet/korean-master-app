import { useSyncExternalStore } from 'react';
import { Volume2 } from 'lucide-react';
import { AudioService, type Speed } from '../../services/audio';
import type { VoiceId } from '../../shared/voices';

export function useAudioState() {
  return useSyncExternalStore(
    (cb) => AudioService.subscribe(cb),
    () => AudioService.getState(),
  );
}

/** Animated waveform shown while audio is playing */
function SoundWave() {
  return (
    <span className="inline-flex h-4 w-4 items-center justify-center gap-0.5" aria-hidden="true">
      {[0, 180, 360].map((d) => (
        <span key={d} className="h-full w-[3px] animate-wave rounded-full bg-current" style={{ animationDelay: `${d}ms` }} />
      ))}
    </span>
  );
}

interface Props {
  text: string;
  id?: string;
  voice?: VoiceId;
  label?: string;
  size?: 'sm' | 'md' | 'lg';
}

export function SpeakButton({ text, id, voice, label, size = 'md' }: Props) {
  const state = useAudioState();
  const playId = id ?? `${voice ?? ''}:${text}`;
  const active = state.playingId === playId;
  const box = label ? 'h-14 gap-2.5 px-8 text-base font-semibold' : { sm: 'h-9 w-9', md: 'h-11 w-11', lg: 'h-14 w-14' }[size];

  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        if (active) AudioService.stop();
        else void AudioService.play(text, { id: playId, voice });
      }}
      // The text itself is not announced: in listening questions it is the answer
      aria-label={label ? undefined : active ? 'Dừng' : 'Nghe'}
      className={`inline-flex shrink-0 select-none items-center justify-center rounded-full transition-colors ${box} ${
        label
          ? 'bg-ink text-surface hover:bg-ink/85'
          : active
            ? 'bg-accent text-white'
            : size === 'sm'
              ? 'text-ink-mute hover:bg-ink/5 hover:text-ink'
              : 'bg-accent-soft text-accent-text hover:brightness-95'
      }`}
    >
      {active ? <SoundWave /> : <Volume2 className={size === 'lg' ? 'h-6 w-6' : 'h-5 w-5'} />}
      {label && <span>{label}</span>}
    </button>
  );
}

/** Reading speed for every sound in the lesson */
export function AudioSpeed() {
  const state = useAudioState();
  return (
    <div className="seg" role="group" aria-label="Tốc độ đọc">
      {([1, 0.75] as Speed[]).map((s) => (
        <button key={s} type="button" aria-pressed={state.speed === s} onClick={() => AudioService.setSpeed(s)}>
          {s === 1 ? '1.0x' : '0.75x'}
        </button>
      ))}
    </div>
  );
}
