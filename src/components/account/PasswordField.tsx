import { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';

export function PasswordField({ isNew, value, onChange }: { isNew: boolean; value: string; onChange: (v: string) => void }) {
  const [shown, setShown] = useState(false);
  return (
    <label className="block text-sm font-medium">
      {isNew ? 'Mật khẩu (ít nhất 8 ký tự)' : 'Mật khẩu'}
      <span className="relative mt-1.5 block">
        <input
          required
          type={shown ? 'text' : 'password'}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          autoComplete={isNew ? 'new-password' : 'current-password'}
          autoCapitalize="none"
          spellCheck={false}
          maxLength={200}
          className="field w-full pr-12"
        />
        <button
          type="button"
          onClick={() => setShown(!shown)}
          aria-label={shown ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
          className="icon-btn absolute right-0.5 top-0.5"
        >
          {shown ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
        </button>
      </span>
    </label>
  );
}
