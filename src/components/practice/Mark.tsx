import { Check, X } from 'lucide-react';

export function Mark({ ok }: { ok: boolean }) {
  const Icon = ok ? Check : X;
  return (
    <span className={`grid h-6 w-6 shrink-0 place-items-center rounded-full text-white ${ok ? 'bg-good' : 'bg-bad'}`}>
      <Icon className="h-3.5 w-3.5" strokeWidth={3.5} aria-label={ok ? 'Đúng' : 'Sai'} />
    </span>
  );
}
