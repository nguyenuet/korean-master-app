import { useState } from 'react';
import { LogOut, RefreshCw } from 'lucide-react';
import { progressStore, useProgress } from '../../services/progress';
import { Dialog } from '../ui/Dialog';

export function SyncDialog({ onClose }: { onClose: () => void }) {
  const { progress, sync } = useProgress();
  const [username, setUsername] = useState(progress.username || '');
  const [pin, setPin] = useState('');
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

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
    <Dialog title="Đồng bộ tiến độ" onClose={onClose}>
      <div className="overflow-y-auto px-6 pb-6">
        {progress.username ? (
          <div className="flex items-center justify-between gap-3 rounded-2xl bg-canvas py-3 pl-4 pr-2">
            <div className="min-w-0 text-sm">
              <div className="truncate font-semibold">{progress.username}</div>
              <div className="text-ink-mute">
                {sync.message ||
                  (progress.lastSyncedAt ? `Đồng bộ lúc ${new Date(progress.lastSyncedAt).toLocaleTimeString('vi-VN')}` : 'Đã liên kết')}
              </div>
            </div>
            <div className="flex shrink-0">
              <button type="button" onClick={() => void progressStore.syncNow()} title="Đồng bộ ngay" aria-label="Đồng bộ ngay" className="icon-btn">
                <RefreshCw className={`h-5 w-5 ${sync.status === 'syncing' ? 'animate-spin' : ''}`} />
              </button>
              <button
                type="button"
                onClick={() => progressStore.logout()}
                title="Thoát tài khoản trên máy này"
                aria-label="Thoát tài khoản trên máy này"
                className="icon-btn hover:text-bad"
              >
                <LogOut className="h-5 w-5" />
              </button>
            </div>
          </div>
        ) : (
          <p className="text-base leading-relaxed text-ink-soft">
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

          {feedback && (
            <p role="status" className={`text-sm font-medium ${feedback.ok ? 'text-good' : 'text-bad'}`}>
              {feedback.text}
            </p>
          )}

          <button
            type="submit"
            disabled={busy || pin.length !== 4 || username.trim().length < 2}
            className="btn-primary min-h-[52px] w-full text-base"
          >
            {busy ? <RefreshCw className="h-4 w-4 animate-spin" /> : progress.username ? 'Đồng bộ hoặc đổi tài khoản' : 'Lưu và đồng bộ'}
          </button>
        </form>
      </div>
    </Dialog>
  );
}
