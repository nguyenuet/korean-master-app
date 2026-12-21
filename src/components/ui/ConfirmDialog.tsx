import { useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { Dialog } from './Dialog';

/** Asks before something that cannot be undone; with `typed`, the learner has to type that word first */
export function ConfirmDialog(props: {
  title: string;
  text: string;
  action: string;
  typed?: string;
  onConfirm: () => Promise<{ ok: boolean; message: string }>;
  onClose: () => void;
}) {
  const { title, text, action, typed, onConfirm, onClose } = props;
  const [word, setWord] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    const res = await onConfirm();
    setBusy(false);
    if (res.ok) onClose();
    else setError(res.message);
  };

  return (
    <Dialog title={title} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4 overflow-y-auto px-6 pb-6">
        <p className="text-base text-ink-soft">{text}</p>
        {typed && (
          <label className="block text-sm font-medium">
            Gõ <b className="break-all">{typed}</b> để xác nhận
            <input
              value={word}
              onChange={(e) => setWord(e.target.value)}
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              className="field mt-1.5 w-full"
            />
          </label>
        )}
        {error && (
          <p role="alert" className="text-sm font-medium text-bad">
            {error}
          </p>
        )}
        <div className="flex gap-2">
          <button type="button" onClick={onClose} className="btn-quiet flex-1">
            Hủy
          </button>
          <button
            type="submit"
            disabled={busy || (!!typed && word.trim().toLowerCase() !== typed.toLowerCase())}
            className="btn flex-1 bg-bad text-surface hover:opacity-85"
          >
            {busy ? <RefreshCw className="h-4 w-4 animate-spin" /> : action}
          </button>
        </div>
      </form>
    </Dialog>
  );
}
