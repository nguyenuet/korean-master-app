import { useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { Dialog } from '../ui/Dialog';
import { progressStore } from '../../services/progress';
import { forgetGoogleChoice } from './GoogleButton';

/** Signs out of this device, keeping or erasing the progress on it */
export function SignOutDialog({ onClose }: { onClose: () => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  // Closing would look like cancelling, which is no longer possible once erasing has begun
  const close = () => !busy && onClose();

  const keep = () => {
    forgetGoogleChoice();
    progressStore.logout();
  };

  const erase = async () => {
    setBusy(true);
    setError('');
    const res = await progressStore.logoutAndErase();
    // When it worked the page is already reloading
    if (res.ok) return forgetGoogleChoice();
    setBusy(false);
    setError(res.message);
  };

  return (
    <Dialog title="Đăng xuất?" onClose={close}>
      <div className="space-y-4 overflow-y-auto px-6 pb-6">
        <p className="text-base text-ink-soft">Xóa luôn tiến độ trên máy này? Trong tài khoản vẫn còn đủ.</p>
        {error && (
          <p role="alert" className="text-sm font-medium text-bad">
            {error}
          </p>
        )}
        <div className="flex gap-2">
          <button type="button" onClick={keep} disabled={busy} className="btn-quiet flex-1">
            Giữ lại
          </button>
          <button type="button" onClick={() => void erase()} disabled={busy} className="btn flex-1 bg-bad text-surface hover:opacity-85">
            {busy ? <RefreshCw className="h-4 w-4 animate-spin" /> : 'Xóa'}
          </button>
        </div>
      </div>
    </Dialog>
  );
}
