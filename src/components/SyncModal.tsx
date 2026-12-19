import { useEffect, useState } from 'react';
import { LogOut, RefreshCw, X } from 'lucide-react';
import { progressStore, useProgress } from '../services/progress';

const FIELD =
  'mt-1.5 h-12 w-full rounded-xl border border-line bg-white px-4 text-base outline-none transition-colors focus:border-brand-500 focus:ring-2 focus:ring-brand-100';

export function SyncModal({ onClose }: { onClose: () => void }) {
  const { progress, sync } = useProgress();
  const [username, setUsername] = useState(progress.username || '');
  const [pin, setPin] = useState('');
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setFeedback(null);
    const res = await progressStore.login(username, pin);
    setBusy(false);
    setFeedback({ ok: res.ok, text: res.message });
    if (res.ok) setPin('');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/40 sm:items-center sm:p-4" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="sync-title"
        className="max-h-full w-full animate-pop overflow-y-auto rounded-t-3xl bg-white p-6 sm:max-w-md sm:rounded-3xl sm:p-8"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <h2 id="sync-title" className="text-xl font-bold tracking-tight">
            Đồng bộ tiến độ
          </h2>
          <button
            onClick={onClose}
            aria-label="Đóng"
            className="-mr-2 -mt-2 grid h-11 w-11 place-items-center rounded-full text-ink-mute hover:bg-brand-50"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {progress.username ? (
          <div className="mt-3 flex items-center justify-between gap-3 rounded-xl bg-brand-50 py-3 pl-4 pr-2">
            <div className="min-w-0 text-sm">
              <div className="truncate font-semibold">{progress.username}</div>
              <div className="text-ink-mute">
                {sync.message ||
                  (progress.lastSyncedAt
                    ? `Đồng bộ lúc ${new Date(progress.lastSyncedAt).toLocaleTimeString('vi-VN')}`
                    : 'Đã liên kết')}
              </div>
            </div>
            <div className="flex shrink-0">
              <button
                type="button"
                onClick={() => void progressStore.syncNow()}
                title="Đồng bộ ngay"
                aria-label="Đồng bộ ngay"
                className="grid h-11 w-11 place-items-center rounded-full text-brand-700 hover:bg-white"
              >
                <RefreshCw className={`h-5 w-5 ${sync.status === 'syncing' ? 'animate-spin' : ''}`} />
              </button>
              <button
                type="button"
                onClick={() => progressStore.logout()}
                title="Thoát tài khoản trên máy này"
                aria-label="Thoát tài khoản trên máy này"
                className="grid h-11 w-11 place-items-center rounded-full text-ink-mute hover:bg-white hover:text-rose-700"
              >
                <LogOut className="h-5 w-5" />
              </button>
            </div>
          </div>
        ) : (
          <p className="mt-2 text-base leading-relaxed text-ink-soft">
            Nhập cùng tên và mã PIN trên máy nào thì máy đó có đủ tiến độ. Tên chưa có sẽ được tạo mới.
          </p>
        )}

        <form onSubmit={submit} className="mt-5 space-y-4">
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
              className={FIELD}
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
              className={`${FIELD} tracking-[0.4em]`}
            />
          </label>

          {feedback && (
            <p role="status" className={`text-sm font-medium ${feedback.ok ? 'text-brand-700' : 'text-rose-700'}`}>
              {feedback.text}
            </p>
          )}

          <button type="submit" disabled={busy || pin.length !== 4 || username.trim().length < 2} className="btn-primary w-full">
            {busy ? (
              <RefreshCw className="h-4 w-4 animate-spin" />
            ) : progress.username ? (
              'Đồng bộ hoặc đổi tài khoản'
            ) : (
              'Lưu và đồng bộ'
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
