import { useCallback, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { progressStore } from '../../services/progress';
import { Dialog } from '../ui/Dialog';
import { GoogleButton } from './GoogleButton';
import { PasswordField } from './PasswordField';

const titleOf = (create: boolean) => (create ? 'Tạo tài khoản' : 'Đăng nhập');

export function SignInDialog({ onClose, onDone }: { onClose: () => void; onDone: () => void }) {
  const [create, setCreate] = useState(false);
  return (
    <Dialog title={titleOf(create)} onClose={onClose}>
      <div className="overflow-y-auto px-6 pb-6">
        <SignIn create={create} onCreate={setCreate} onDone={onDone} />
      </div>
    </Dialog>
  );
}

function SignIn({ create, onCreate, onDone }: { create: boolean; onCreate: (create: boolean) => void; onDone: () => void }) {
  const [id, setId] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  // The server may have ended the session: say why the learner is signed out
  const [error, setError] = useState(() => {
    const { status, message } = progressStore.get().sync;
    return status === 'error' ? message : '';
  });

  const finish = useCallback(
    async (attempt: Promise<{ ok: boolean; message: string }>) => {
      setBusy(true);
      setError('');
      const res = await attempt;
      setBusy(false);
      if (res.ok) onDone();
      else setError(res.message);
    },
    [onDone],
  );
  const withGoogle = useCallback((credential: string) => void finish(progressStore.signInWithGoogle(credential)), [finish]);

  return (
    <div className="space-y-5">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void finish(progressStore.signIn(id, password, create));
        }}
        className="space-y-4"
      >
        <label className="block text-sm font-medium">
          ID
          <input
            required
            value={id}
            onChange={(e) => setId(e.target.value)}
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            maxLength={30}
            className="field mt-1.5 w-full"
          />
        </label>
        <PasswordField isNew={create} value={password} onChange={setPassword} />
        {error && (
          <p role="alert" className="text-sm font-medium text-bad">
            {error}
          </p>
        )}
        <button type="submit" disabled={busy} className="btn-primary min-h-[52px] w-full text-base">
          {busy ? <RefreshCw className="h-4 w-4 animate-spin" /> : titleOf(create)}
        </button>
      </form>
      <GoogleButton onCredential={withGoogle} />
      <button
        type="button"
        onClick={() => {
          onCreate(!create);
          setPassword('');
          setError('');
        }}
        className="min-h-[44px] w-full text-[15px] font-semibold underline underline-offset-4"
      >
        {create ? 'Đã có tài khoản' : 'Tạo tài khoản'}
      </button>
    </div>
  );
}
