import { useCallback, useState, type ReactNode } from 'react';
import { Download, LogOut, Monitor, Moon, RefreshCw, Sun } from 'lucide-react';
import { GoogleButton } from '../components/account/GoogleButton';
import { PasswordField } from '../components/account/PasswordField';
import { SignOutDialog } from '../components/account/SignOutDialog';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { setColorChoice, useColorChoice, type ColorChoice } from '../services/colorMode';
import { accountName, downloadProgress, eraseDevice, hasId, progressStore, useProgress } from '../services/progress';

const COLORS: { id: ColorChoice; label: string; Icon: typeof Sun }[] = [
  { id: 'light', label: 'Sáng', Icon: Sun },
  { id: 'dark', label: 'Tối', Icon: Moon },
  { id: 'system', label: 'Theo máy', Icon: Monitor },
];

export function SettingsPage({ onSignIn }: { onSignIn: () => void }) {
  const name = accountName(useProgress());
  const color = useColorChoice();
  const [erasing, setErasing] = useState(false);

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl">Cài đặt</h1>

      <Section title="Tài khoản">
        {name ? (
          <Account name={name} />
        ) : (
          <Row label="Chưa đăng nhập">
            <button type="button" onClick={onSignIn} className="btn-primary">
              Đăng nhập
            </button>
          </Row>
        )}
      </Section>

      <Section title="Giao diện">
        <Row label="Màu">
          <div className="seg">
            {COLORS.map(({ id, label, Icon }) => (
              <button key={id} type="button" aria-pressed={color === id} onClick={() => setColorChoice(id)}>
                <Icon className="h-4 w-4" /> {label}
              </button>
            ))}
          </div>
        </Row>
        <Row label="Giọng đọc">
          <Value>Máy tạo</Value>
        </Row>
      </Section>

      <Section title="Dữ liệu">
        <Row label="Tiến độ và bộ sưu tập">
          <button type="button" onClick={downloadProgress} className="btn-quiet">
            <Download className="h-4 w-4" /> Tải về
          </button>
        </Row>
        {!name && (
          <Row label="Tiến độ trên máy này">
            <DangerButton onClick={() => setErasing(true)}>Xóa</DangerButton>
          </Row>
        )}
      </Section>

      {erasing && (
        <ConfirmDialog
          title="Xóa tiến độ?"
          text="Tiến độ, lịch ôn từ và bộ sưu tập trên máy này sẽ mất hẳn."
          action="Xóa"
          onConfirm={async () => {
            eraseDevice();
            return { ok: true, message: '' };
          }}
          onClose={() => setErasing(false)}
        />
      )}
    </div>
  );
}

type Asking = 'here' | 'others' | 'unlink' | 'delete' | null;

function Account({ name }: { name: string }) {
  const store = useProgress();
  const { progress, sync, session } = store;
  const own = hasId(store);
  const [asking, setAsking] = useState<Asking>(null);
  const [linkError, setLinkError] = useState('');
  const [note, setNote] = useState('');
  const link = useCallback(async (credential: string) => {
    setLinkError('');
    const res = await progressStore.signInWithGoogle(credential);
    if (!res.ok) setLinkError(res.message);
  }, []);
  const close = () => setAsking(null);
  const stopped = sync.status === 'error' || sync.status === 'offline';

  return (
    <>
      {own && (
        <Row label="ID">
          <Value>{progress.username}</Value>
        </Row>
      )}
      {own && session && <PasswordRow key={String(session.weak)} id={name} unset={session.weak} />}
      {session &&
        (session.email || !own ? (
          <Row label="Google" value={session.email || 'Đã liên kết'}>
            {own && (
              <button type="button" onClick={() => setAsking('unlink')} className="btn-quiet">
                Bỏ liên kết
              </button>
            )}
          </Row>
        ) : (
          <div className="space-y-3 py-4">
            <div className="text-base font-semibold">Google</div>
            <GoogleButton onCredential={link} />
            {linkError && <Problem>{linkError}</Problem>}
          </div>
        ))}
      <Row
        label="Đồng bộ"
        bad={stopped}
        value={
          stopped
            ? sync.message
            : progress.lastSyncedAt
              ? new Date(progress.lastSyncedAt).toLocaleString('vi-VN', {
                  hour: '2-digit',
                  minute: '2-digit',
                  day: '2-digit',
                  month: '2-digit',
                  year: 'numeric',
                })
              : 'Chưa đồng bộ'
        }
      >
        <button type="button" onClick={() => void progressStore.syncNow()} title="Đồng bộ ngay" aria-label="Đồng bộ ngay" className="icon-btn">
          <RefreshCw className={`h-5 w-5 ${sync.status === 'syncing' ? 'animate-spin' : ''}`} />
        </button>
      </Row>
      {session && (
        <Row label="Các máy khác" value={note}>
          <button type="button" onClick={() => setAsking('others')} className="btn-quiet">
            Đăng xuất
          </button>
        </Row>
      )}
      <Row label="Máy này">
        <button type="button" onClick={() => setAsking('here')} className="btn-quiet">
          <LogOut className="h-4 w-4" /> Đăng xuất
        </button>
      </Row>
      {session && (
        <Row label="Xóa tài khoản">
          <DangerButton onClick={() => setAsking('delete')}>Xóa</DangerButton>
        </Row>
      )}

      {asking === 'here' && <SignOutDialog onClose={close} />}
      {asking === 'others' && (
        <ConfirmDialog
          title="Đăng xuất các máy khác?"
          text="Mọi máy khác phải đăng nhập lại để đồng bộ."
          action="Đăng xuất"
          onConfirm={async () => {
            const res = await progressStore.signOutOthers();
            if (res.ok) setNote('Đã đăng xuất');
            return res;
          }}
          onClose={close}
        />
      )}
      {asking === 'unlink' && (
        <ConfirmDialog
          title="Bỏ liên kết Google?"
          text="Từ nay chỉ đăng nhập được bằng ID và mật khẩu."
          action="Bỏ liên kết"
          onConfirm={progressStore.unlinkGoogle}
          onClose={close}
        />
      )}
      {asking === 'delete' && (
        <ConfirmDialog
          title="Xóa tài khoản?"
          text="Tài khoản cùng toàn bộ tiến độ, lịch ôn từ và bộ sưu tập sẽ mất hẳn, không lấy lại được."
          action="Xóa tài khoản"
          typed={name}
          onConfirm={progressStore.deleteAccount}
          onClose={close}
        />
      )}
    </>
  );
}

/** `unset`: an account from before passwords, still opened by its 4-digit PIN */
function PasswordRow({ id, unset }: { id: string; unset: boolean }) {
  const [open, setOpen] = useState(unset);
  const [done, setDone] = useState(false);
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    const res = await progressStore.setPassword(password);
    setBusy(false);
    if (!res.ok) return setError(res.message);
    setPassword('');
    setDone(true);
    setOpen(false);
  };

  if (!open) {
    return (
      <Row label="Mật khẩu" value={done ? 'Đã đổi' : ''}>
        <button type="button" onClick={() => setOpen(true)} className="btn-quiet">
          Đổi mật khẩu
        </button>
      </Row>
    );
  }
  return (
    <form onSubmit={submit} className="space-y-4 py-4">
      <div className="text-base font-semibold">{unset ? 'Đặt mật khẩu' : 'Đổi mật khẩu'}</div>
      {/* Tells password managers which account the new password belongs to */}
      <input type="text" name="username" autoComplete="username" value={id} readOnly hidden />
      <PasswordField isNew value={password} onChange={setPassword} />
      {error && <Problem>{error}</Problem>}
      <div className="flex gap-2">
        <button type="submit" disabled={busy} className="btn-primary">
          {busy ? <RefreshCw className="h-4 w-4 animate-spin" /> : 'Lưu mật khẩu'}
        </button>
        {!unset && (
          <button type="button" onClick={() => setOpen(false)} className="btn-quiet">
            Hủy
          </button>
        )}
      </div>
    </form>
  );
}

const Section = ({ title, children }: { title: string; children: ReactNode }) => (
  <section className="mt-10">
    <h2 className="text-xl font-extrabold tracking-tight">{title}</h2>
    <div className="mt-3 divide-y divide-line border-y border-line">{children}</div>
  </section>
);

function Row({ label, value, bad, children }: { label: string; value?: string; bad?: boolean; children: ReactNode }) {
  return (
    <div className="flex min-h-[68px] flex-wrap items-center justify-between gap-x-4 gap-y-2 py-3">
      <div className="min-w-0 flex-1">
        <div className="text-base font-semibold">{label}</div>
        {value && <div className={`break-words text-sm ${bad ? 'text-bad' : 'text-ink-mute'}`}>{value}</div>}
      </div>
      {children}
    </div>
  );
}

const Value = ({ children }: { children: ReactNode }) => <span className="min-w-0 break-all text-base text-ink-soft">{children}</span>;

const Problem = ({ children }: { children: ReactNode }) => (
  <p role="alert" className="text-sm font-medium text-bad">
    {children}
  </p>
);

const DangerButton = ({ onClick, children }: { onClick: () => void; children: ReactNode }) => (
  <button type="button" onClick={onClick} className="btn-quiet text-bad">
    {children}
  </button>
);
