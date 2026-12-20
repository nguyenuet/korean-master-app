import { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { paths } from '../routes';
import { collectionCount, collections, useCollections } from '../services/collections';
import { MAX_NAME } from '../shared/collections';

export function CollectionsPage({ onGo }: { onGo: (to: string) => void }) {
  const list = useCollections();
  const [name, setName] = useState('');

  return (
    <div className="mx-auto max-w-4xl">
      <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl">Bộ sưu tập</h1>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (name.trim()) onGo(paths.collection(collections.create(name)));
        }}
        className="mt-6 flex max-w-lg gap-2"
      >
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={MAX_NAME}
          placeholder="Tên bộ mới, ví dụ: Từ hay quên"
          aria-label="Tên bộ sưu tập mới"
          className="field min-w-0 flex-1"
        />
        <button type="submit" disabled={!name.trim()} className="btn-primary h-12">
          Tạo bộ
        </button>
      </form>

      {list.length > 0 && (
        <ul className="mt-8 divide-y divide-line border-y border-line">
          {list.map((c) => (
            <li key={c.id}>
              <button onClick={() => onGo(paths.collection(c.id))} className="group flex min-h-[76px] w-full items-center gap-4 py-3 text-left">
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-lg font-bold group-hover:text-accent-text">{c.name}</span>
                  <span className="block text-sm text-ink-mute">{collectionCount(c)}</span>
                </span>
                <ArrowRight className="h-5 w-5 shrink-0 text-ink-mute transition-transform group-hover:translate-x-1" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
