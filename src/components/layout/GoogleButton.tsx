import { useEffect, useRef, useState } from 'react';
import { useColorMode } from '../../services/colorMode';

/** The little of Google Identity Services this app uses (https://developers.google.com/identity/gsi/web) */
interface Gsi {
  initialize(options: { client_id: string; callback: (r: { credential: string }) => void; context?: string; itp_support?: boolean }): void;
  renderButton(parent: HTMLElement, options: Record<string, string | number>): void;
  disableAutoSelect(): void;
}
declare global {
  interface Window {
    google?: { accounts: { id: Gsi } };
  }
}

/** Every button sends its token to the handler of the one shown last */
let onToken: (credential: string) => void = () => {};
let ready: Promise<Gsi | null> | null = null;

/** Loads Google's script once and sets it up; null when sign-in is off (no client id) */
function loadGsi(): Promise<Gsi | null> {
  ready ??= (async () => {
    const res = await fetch('/api/auth');
    const clientId = res.ok ? ((await res.json()) as { clientId?: string | null }).clientId : null;
    if (!clientId) return null;
    if (!window.google?.accounts) {
      await new Promise<void>((resolve, reject) => {
        const s = document.createElement('script');
        s.src = 'https://accounts.google.com/gsi/client';
        s.async = true;
        s.onload = () => resolve();
        s.onerror = () => reject(new Error('gsi'));
        document.head.appendChild(s);
      });
    }
    const gsi = window.google!.accounts.id;
    gsi.initialize({ client_id: clientId, callback: (r) => onToken(r.credential), context: 'signin', itp_support: true });
    return gsi;
  })().catch(() => {
    ready = null; // try again next time the dialog opens
    throw new Error('gsi');
  });
  return ready;
}

/** Forget the automatic choice of account after signing out */
export const forgetGoogleChoice = () => window.google?.accounts.id.disableAutoSelect();

/** Google's own sign-in button; renders nothing while Google sign-in is not set up (then `onOff` is called) */
export function GoogleButton({ onCredential, onOff }: { onCredential: (credential: string) => void; onOff?: () => void }) {
  const box = useRef<HTMLDivElement>(null);
  const dark = useColorMode() === 'dark';
  const [state, setState] = useState<'loading' | 'shown' | 'off' | 'failed'>('loading');

  useEffect(() => {
    onToken = onCredential;
  }, [onCredential]);

  useEffect(() => {
    let alive = true;
    loadGsi().then(
      (gsi) => {
        if (!alive || !box.current) return;
        if (!gsi) return setState('off');
        box.current.replaceChildren();
        gsi.renderButton(box.current, {
          type: 'standard',
          theme: dark ? 'filled_black' : 'outline',
          size: 'large',
          shape: 'pill',
          text: 'continue_with',
          logo_alignment: 'center',
          locale: 'vi',
          width: Math.min(400, Math.max(200, box.current.offsetWidth)),
        });
        setState('shown');
      },
      () => alive && setState('failed'),
    );
    return () => {
      alive = false;
    };
  }, [dark]);

  useEffect(() => {
    if (state === 'off' || state === 'failed') onOff?.();
  }, [state, onOff]);

  if (state === 'off') return null;
  // Google's frame is a light page: in a dark colour scheme the browser would paint white behind it
  return (
    <div>
      <div
        ref={box}
        className={`flex min-h-[44px] w-full justify-center [color-scheme:light] ${state === 'loading' ? 'animate-pulse rounded-full bg-canvas' : ''}`}
      />
      {state === 'failed' && <p className="mt-2 text-center text-sm text-bad">Không tải được nút đăng nhập Google.</p>}
    </div>
  );
}
