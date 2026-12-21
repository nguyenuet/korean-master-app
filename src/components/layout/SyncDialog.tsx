import { useCallback, useState } from 'react';
import { LogOut, RefreshCw } from 'lucide-react';
import { accountName, progressStore, useProgress } from '../../services/progress';
import { Dialog } from '../ui/Dialog';
import { forgetGoogleChoice, GoogleButton } from './GoogleButton';

type Feedback = { ok: boolean; text: string } | null;

export function SyncDialog({ onClose }: { onClose: () => void }) {
  const store = useProgress();
  const { progress, sync, session } = store;
  const name = accountName(store);
  // The server may have ended the session: say why the learner is signed out
  const [feedback, setFeedback] = useState<Feedback>(!name && sync.status === 'error' ? { ok: false, text: sync.message } : null);
  const [busy, setBusy] = useState(false);

  const signInWithGoogle = useCallback(async (credential: string) => {
    setBusy(true);
    setFeedback(null);
    const res = await progressStore.loginGoogle(credential);
    setBusy(false);
    setFeedback({ ok: res.ok, text: res.message });
  }, []);

  const signOut = () => {
    progressStore.logout();
    forgetGoogleChoice();
    setFeedback(null);
  };

  return (
    <Dialog title="Đồng bộ tiến độ" onClose={onClose}>
      <div className="space-y-5 overflow-y-auto px-6 pb-6">
        {name ? (
          <>
            <div className="flex items-center justify-between gap-3 rounded-2xl bg-canvas py-3 pl-4 pr-2">
              <div className="min-w-0 text-sm">
                <div className="truncate font-semibold">{name}</div>
                <div className="text-ink-mute">
                  {sync.message ||
                    (progress.lastSyncedAt ? `Đồng bộ lúc ${new Date(progress.lastSyncedAt).toLocaleTimeString('vi-VN')}` : 'Đã liên kết')}
                </div>
              </div>
              <div className="flex shrink-0">
                <button
                  type="button"
                  onClick={() => void progressStore.syncNow()}
                  title="Đồng bộ ngay"
                  aria-label="Đồng bộ ngay"
                  className="icon-btn"
                >
                  <RefreshCw className={`h-5 w-5 ${sync.status === 'syncing' ? 'animate-spin' : ''}`} />
                </button>
                <button
                  type="button"
                  onClick={signOut}
                  title="Thoát tài khoản trên máy này"
                  aria-label="Thoát tài khoản trên máy này"
                  className="icon-btn hover:text-bad"
                >
                  <LogOut className="h-5 w-5" />
                </button>
              </div>
            </div>
            {!session && (
              <div className="space-y-2">
                <div className="text-sm font-medium">Liên kết Google</div>
                <GoogleButton onCredential={signInWithGoogle} />
              </div>
            )}
          </>
        ) : (
          <SignIn onGoogle={signInWithGoogle} onResult={setFeedback} />
        )}

        {busy && <RefreshCw className="mx-auto h-5 w-5 animate-spin text-ink-mute" />}
        {feedback && !busy && (
          <p role="status" className={`text-sm font-medium ${feedback.ok ? 'text-good' : 'text-bad'}`}>
            {feedback.text}
          </p>
        )}
      </div>
    </Dialog>
  );
}

/** Google first; a username and PIN still lead into the older accounts */
function SignIn({ onGoogle, onResult }: { onGoogle: (credential: string) => void; onResult: (f: Feedback) => void }) {
  const [withPin, setWithPin] = useState(false);
  const [noGoogle, setNoGoogle] = useState(false);
  const showForm = withPin || noGoogle;

  return (
    <>
      <GoogleButton onCredential={onGoogle} onOff={useCallback(() => setNoGoogle(true), [])} />
      {!noGoogle && !withPin && (
        <button type="button" onClick={() => setWithPin(true)} className="btn-quiet w-full">
          Dùng tên và mã PIN
        </button>
      )}
      {showForm && <PinForm onResult={onResult} />}
    </>
  );
}

function PinForm({ onResult }: { onResult: (f: Feedback) => void }) {
  const [username, setUsername] = useState('');
  const [pin, setPin] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    onResult(null);
    const res = await progressStore.login(username, pin);
    setBusy(false);
    onResult({ ok: res.ok, text: res.message });
    if (res.ok) setPin('');
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      <label className="block text-sm font-medium">
        Tên của bạn
        <input
          required
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          placeholder="minh_anh"
          autoComplete="username"
          minLength={2}
          maxLength={30}
          className="field mt-1.5 w-full"
        />
      </label>
      <label className="block text-sm font-medium">
        Mã PIN 4 số
        <input
          required
          type="password"
          inputMode="numeric"
          pattern="\d{4}"
          maxLength={4}
          value={pin}
          onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
          placeholder="••••"
          className="field mt-1.5 w-full tracking-[0.4em]"
        />
      </label>
      <button type="submit" disabled={busy || pin.length !== 4 || username.trim().length < 2} className="btn-primary min-h-[52px] w-full text-base">
        {busy ? <RefreshCw className="h-4 w-4 animate-spin" /> : 'Lưu và đồng bộ'}
      </button>
    </form>
  );
}
